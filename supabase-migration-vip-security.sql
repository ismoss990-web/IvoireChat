-- IvoireChat - Sécurisation des adhésions et accès Canaux VIP
-- À exécuter APRÈS supabase-canaux-setup.sql, supabase-monetisation-setup.sql
-- et supabase-migration-wallet-security.sql.
-- Migration additive et relançable : aucune donnée métier n'est supprimée.

begin;

-- 1) Les utilisateurs ne peuvent plus s'attribuer un statut, un rôle ou une expiration.
alter table public.channel_members enable row level security;
drop policy if exists "channel_members_select" on public.channel_members;
drop policy if exists "channel_members_insert" on public.channel_members;
drop policy if exists "channel_members_update" on public.channel_members;
drop policy if exists "channel_members_delete" on public.channel_members;

create policy "channel_members_select_secure"
  on public.channel_members for select to authenticated
  using (
    auth.uid() = user_id
    or exists (select 1 from public.channels c where c.id = channel_id and c.owner_id = auth.uid())
  );

create policy "channel_members_insert_secure"
  on public.channel_members for insert to authenticated
  with check (
    auth.uid() = user_id
    and role = 'subscriber'
    and expires_at is null
    and exists (
      select 1 from public.channels c
      where c.id = channel_id
        and ((c.access_type = 'public' and status = 'active')
          or (c.access_type = 'vip' and status = 'pending'))
    )
    or (
      auth.uid() = user_id and role = 'owner' and status = 'active'
      and exists (select 1 from public.channels c where c.id = channel_id and c.owner_id = auth.uid())
    )
  );

create policy "channel_members_update_mute_secure"
  on public.channel_members for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "channel_members_delete_secure"
  on public.channel_members for delete to authenticated
  using (
    auth.uid() = user_id
    or exists (select 1 from public.channels c where c.id = channel_id and c.owner_id = auth.uid())
  );

revoke insert, update, delete on public.channel_members from anon, authenticated;
grant select, insert, delete on public.channel_members to authenticated;
grant update (muted) on public.channel_members to authenticated;

-- 2) Seul le propriétaire du canal peut valider/refuser une demande.
create or replace function public.set_channel_member_status(
  p_channel_id uuid,
  p_user_id uuid,
  p_status text
)
returns public.channel_members
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_channel public.channels%rowtype;
  v_member public.channel_members%rowtype;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_status not in ('active', 'rejected') then raise exception 'INVALID_MEMBER_STATUS'; end if;
  select * into v_channel from public.channels where id = p_channel_id for update;
  if not found or v_channel.owner_id <> v_uid then raise exception 'CHANNEL_OWNER_ONLY'; end if;
  update public.channel_members
    set status = p_status,
        expires_at = case when p_status = 'active' and v_channel.access_type = 'vip'
          then now() + greatest(1, least(3650, coalesce(v_channel.vip_duration_days, 30))) * interval '1 day'
          else null end
    where channel_id = p_channel_id and user_id = p_user_id and role <> 'owner'
    returning * into v_member;
  if not found then raise exception 'MEMBERSHIP_NOT_FOUND'; end if;
  return v_member;
end;
$$;
revoke all on function public.set_channel_member_status(uuid, uuid, text) from public, anon;
grant execute on function public.set_channel_member_status(uuid, uuid, text) to authenticated;

-- 3) Achat VIP atomique : débit, commission, crédit créateur et accès expirant ensemble.
create or replace function public.purchase_vip_channel_access(p_channel_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_channel public.channels%rowtype;
  v_balance integer;
  v_price integer;
  v_commission integer;
  v_net integer;
  v_reference text := 'VIP-' || gen_random_uuid()::text;
  v_expires timestamptz;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_channel from public.channels where id = p_channel_id for update;
  if not found or v_channel.access_type <> 'vip' then raise exception 'VIP_CHANNEL_NOT_FOUND'; end if;
  if v_channel.owner_id = v_uid then raise exception 'OWNER_DOES_NOT_PAY'; end if;
  v_price := coalesce(v_channel.vip_price_fcfa, 0);
  if v_price < 1 or v_price > 1000000 then raise exception 'INVALID_VIP_PRICE'; end if;

  insert into public.wallets(user_id) values (v_uid) on conflict (user_id) do nothing;
  select coins_balance into v_balance from public.wallets where user_id = v_uid for update;
  if coalesce(v_balance, 0) < v_price then raise exception 'INSUFFICIENT_COINS'; end if;

  update public.wallets set coins_balance = coins_balance - v_price, updated_at = now()
    where user_id = v_uid;
  v_commission := round(v_price * 0.15);
  v_net := v_price - v_commission;

  insert into public.wallet_transactions
    (user_id, tx_type, amount_fcfa, commission_fcfa, net_fcfa, coins_delta, reference, provider, status, meta)
  values
    (v_uid, 'vip_pass', v_price, v_commission, v_price, -v_price, v_reference,
     'coins_wallet', 'completed', jsonb_build_object('channel_id', p_channel_id, 'channel_title', v_channel.title));

  insert into public.wallets(user_id, earnings_fcfa, total_earned_fcfa)
  values (v_channel.owner_id, v_net, v_net)
  on conflict (user_id) do update
    set earnings_fcfa = public.wallets.earnings_fcfa + excluded.earnings_fcfa,
        total_earned_fcfa = public.wallets.total_earned_fcfa + excluded.total_earned_fcfa,
        updated_at = now();

  insert into public.wallet_transactions
    (user_id, tx_type, amount_fcfa, commission_fcfa, net_fcfa, coins_delta, reference, provider, status, meta)
  values
    (v_channel.owner_id, 'vip_earning', v_price, v_commission, v_net, 0, v_reference,
     'platform_split', 'completed', jsonb_build_object('buyer_uid', v_uid, 'channel_id', p_channel_id));

  insert into public.channel_members(channel_id, user_id, user_name, status, role, expires_at)
  values (p_channel_id, v_uid, '', 'active', 'subscriber', now() + greatest(1, least(3650, coalesce(v_channel.vip_duration_days, 30))) * interval '1 day')
  on conflict (channel_id, user_id) do update
    set status = 'active', role = 'subscriber',
        expires_at = greatest(coalesce(public.channel_members.expires_at, now()), now())
          + greatest(1, least(3650, coalesce(v_channel.vip_duration_days, 30))) * interval '1 day';

  select expires_at into v_expires from public.channel_members
    where channel_id = p_channel_id and user_id = v_uid;
  return jsonb_build_object('coins_balance', v_balance - v_price, 'expires_at', v_expires,
    'reference', v_reference, 'amount_fcfa', v_price, 'commission_fcfa', v_commission, 'net_fcfa', v_net);
end;
$$;
revoke all on function public.purchase_vip_channel_access(uuid) from public, anon;
grant execute on function public.purchase_vip_channel_access(uuid) to authenticated;

-- 4) Un accès VIP expiré ne permet plus de lire ni commenter le fil.
drop policy if exists "channel_posts_select" on public.channel_posts;
create policy "channel_posts_select_secure"
  on public.channel_posts for select to authenticated
  using (
    exists (
      select 1 from public.channels c
      where c.id = channel_id and (
        c.access_type = 'public' or c.owner_id = auth.uid()
        or exists (
          select 1 from public.channel_members m
          where m.channel_id = c.id and m.user_id = auth.uid() and m.status = 'active'
            and (c.access_type = 'public' or m.expires_at > now())
        )
      )
    )
  );

drop policy if exists "channel_posts_insert" on public.channel_posts;
create policy "channel_posts_insert_secure"
  on public.channel_posts for insert to authenticated
  with check (
    auth.uid() = author_id and exists (
      select 1 from public.channels c where c.id = channel_id and (
        c.owner_id = auth.uid()
        or ((c.allow_comments = true or post_type = 'gift') and (
          c.access_type = 'public'
          or exists (
            select 1 from public.channel_members m
            where m.channel_id = c.id and m.user_id = auth.uid() and m.status = 'active'
              and (c.access_type = 'public' or m.expires_at > now())
          )
        ))
      )
    )
  );

-- 5) Les réactions sont modifiées par RPC, pas par mise à jour libre de toute la publication.
drop policy if exists "channel_posts_update_reactions" on public.channel_posts;
revoke update on public.channel_posts from anon, authenticated;
create or replace function public.toggle_channel_post_reaction(p_post_id uuid, p_emoji text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_post public.channel_posts%rowtype;
  v_rx jsonb;
  v_list jsonb;
  v_idx integer;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_emoji is null or length(p_emoji) < 1 or length(p_emoji) > 16 then raise exception 'INVALID_REACTION'; end if;
  select p.* into v_post from public.channel_posts p
  join public.channels c on c.id = p.channel_id
  where p.id = p_post_id and (
    c.access_type = 'public' or c.owner_id = v_uid
    or exists (select 1 from public.channel_members m where m.channel_id = c.id
      and m.user_id = v_uid and m.status = 'active' and (c.access_type = 'public' or m.expires_at > now()))
  ) for update of p;
  if not found then raise exception 'POST_ACCESS_DENIED'; end if;
  v_rx := coalesce(v_post.reactions, '{}'::jsonb);
  v_list := coalesce(v_rx -> p_emoji, '[]'::jsonb);
  if jsonb_typeof(v_list) <> 'array' then v_list := '[]'::jsonb; end if;
  if v_list ? v_uid::text then
    select coalesce(jsonb_agg(value), '[]'::jsonb) into v_list
      from jsonb_array_elements(v_list) e(value) where value #>> '{}' <> v_uid::text;
  else
    v_list := v_list || to_jsonb(v_uid::text);
  end if;
  if jsonb_array_length(v_list) = 0 then v_rx := v_rx - p_emoji;
  else v_rx := jsonb_set(v_rx, array[p_emoji], v_list, true); end if;
  update public.channel_posts set reactions = v_rx where id = p_post_id;
  return v_rx;
end;
$$;
revoke all on function public.toggle_channel_post_reaction(uuid, text) from public, anon;
grant execute on function public.toggle_channel_post_reaction(uuid, text) to authenticated;

commit;
