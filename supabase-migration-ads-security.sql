-- IvoireChat - Sécurisation des campagnes publicitaires et modération
-- À exécuter après supabase-migration-admin-security.sql et supabase-monetisation-setup.sql.
-- L'approbation publicitaire constitue une confirmation manuelle du paiement par l'administrateur.
begin;

alter table public.sponsored_ads
  add column if not exists payment_verified boolean not null default false,
  add column if not exists paid_at timestamptz,
  add column if not exists spent_fcfa integer not null default 0;
alter table public.sponsored_ads add column if not exists client_request_id uuid;
create unique index if not exists idx_sponsored_ads_owner_request
  on public.sponsored_ads (owner_id, client_request_id) where client_request_id is not null;

-- Les campagnes actives historiques sont mises en attente de vérification manuelle.
-- Elles ne sont pas diffusées tant que l'administrateur n'a pas confirmé le paiement.
update public.sponsored_ads
  set status = 'pending', active = false, payment_verified = false
  where status = 'active' and active = true and payment_verified = false;

alter table public.sponsored_ads drop constraint if exists sponsored_ads_budget_nonnegative;
alter table public.sponsored_ads add constraint sponsored_ads_budget_nonnegative
  check (budget_fcfa >= 0 and spent_fcfa >= 0 and spent_fcfa <= budget_fcfa);

drop policy if exists "sponsored_ads_select_all" on public.sponsored_ads;
create policy "sponsored_ads_select_secure"
  on public.sponsored_ads for select to authenticated
  using (
    (status = 'active' and active = true and payment_verified = true)
    or owner_id = auth.uid()
    or public.is_ivoirechat_admin()
  );

drop policy if exists "sponsored_ads_insert_own" on public.sponsored_ads;
create policy "sponsored_ads_insert_secure"
  on public.sponsored_ads for insert to authenticated
  with check (
    public.is_ivoirechat_admin()
    or (auth.uid() = owner_id and status = 'pending' and active = false
      and payment_verified = false and budget_fcfa > 0 and length(btrim(coalesce(payment_ref, ''))) > 0)
  );

drop policy if exists "sponsored_ads_update_own" on public.sponsored_ads;
revoke update on public.sponsored_ads from anon, authenticated;

drop policy if exists "sponsored_ads_delete_own" on public.sponsored_ads;
create policy "sponsored_ads_delete_secure"
  on public.sponsored_ads for delete to authenticated
  using (public.is_ivoirechat_admin() or (auth.uid() = owner_id and status = 'pending' and payment_verified = false));

create or replace function public.moderate_sponsored_ad(
  p_ad_id uuid,
  p_status text,
  p_admin_note text default ''
)
returns public.sponsored_ads
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_ad public.sponsored_ads%rowtype;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  if not public.is_ivoirechat_admin() then raise exception 'ADMIN_ONLY'; end if;
  if p_status not in ('active', 'paused', 'rejected') then raise exception 'INVALID_AD_STATUS'; end if;
  select * into v_ad from public.sponsored_ads where id = p_ad_id for update;
  if not found then raise exception 'AD_NOT_FOUND'; end if;
  if p_status = 'active' and (v_ad.budget_fcfa <= 0 or length(btrim(coalesce(v_ad.payment_ref, ''))) = 0) then
    raise exception 'PAYMENT_REFERENCE_REQUIRED';
  end if;
  update public.sponsored_ads
    set status = p_status,
        active = (p_status = 'active'),
        payment_verified = (p_status = 'active'),
        paid_at = case when p_status = 'active' then coalesce(paid_at, now()) else paid_at end,
        admin_note = left(coalesce(p_admin_note, ''), 200)
    where id = p_ad_id returning * into v_ad;
  return v_ad;
end;
$$;
revoke all on function public.moderate_sponsored_ad(uuid, text, text) from public, anon;
grant execute on function public.moderate_sponsored_ad(uuid, text, text) to authenticated;

-- Journal anti-répétition : un compte ne compte qu'une vue et un clic
-- par campagne et par jour UTC. Les événements bruts ne sont pas lisibles côté client.
create table if not exists public.sponsored_ad_events (
  ad_id uuid not null references public.sponsored_ads(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in ('view', 'click')),
  event_date date not null default ((now() at time zone 'utc')::date),
  created_at timestamptz not null default now(),
  primary key (ad_id, user_id, event_type, event_date)
);
alter table public.sponsored_ad_events enable row level security;
revoke all on public.sponsored_ad_events from anon, authenticated;

create or replace function public.record_sponsored_ad_event(p_ad_id uuid, p_event_type text)
returns void language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_inserted integer := 0;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_event_type not in ('view', 'click') then raise exception 'INVALID_AD_EVENT'; end if;
  if not exists (select 1 from public.sponsored_ads a
    where a.id = p_ad_id and a.status = 'active' and a.active = true
      and a.payment_verified = true and a.owner_id <> v_uid) then
    return;
  end if;
  insert into public.sponsored_ad_events(ad_id, user_id, event_type)
  values (p_ad_id, v_uid, p_event_type)
  on conflict do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 1 then
    if p_event_type = 'view' then
      update public.sponsored_ads set views_count = coalesce(views_count, 0) + 1 where id = p_ad_id;
    else
      update public.sponsored_ads set clicks_count = coalesce(clicks_count, 0) + 1 where id = p_ad_id;
    end if;
  end if;
end;
$$;
revoke all on function public.record_sponsored_ad_event(uuid, text) from public, anon;
grant execute on function public.record_sponsored_ad_event(uuid, text) to authenticated;

create or replace function public.increment_ad_view(ad_id uuid)
returns void language sql security definer
set search_path = public, pg_temp
as $$ select public.record_sponsored_ad_event(ad_id, 'view'); $$;

create or replace function public.increment_ad_click(ad_id uuid)
returns void language sql security definer
set search_path = public, pg_temp
as $$ select public.record_sponsored_ad_event(ad_id, 'click'); $$;

revoke all on function public.increment_ad_view(uuid) from public, anon;
revoke all on function public.increment_ad_click(uuid) from public, anon;
grant execute on function public.increment_ad_view(uuid) to authenticated;
grant execute on function public.increment_ad_click(uuid) to authenticated;

commit;

-- Autoriser tous les emplacements publicitaires ('channels_list', 'channel_feed', 'stories', 'both', 'all_placements')
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT conname
      FROM pg_constraint
     WHERE conrelid = 'public.sponsored_ads'::regclass
       AND contype = 'c'
       AND pg_get_constraintdef(oid) ILIKE '%placement%'
  LOOP
    EXECUTE format('ALTER TABLE public.sponsored_ads DROP CONSTRAINT %I', r.conname);
  END LOOP;
END;
$$;

ALTER TABLE public.sponsored_ads
  ADD CONSTRAINT sponsored_ads_placement_check
  CHECK (placement IN ('channels_list', 'channel_feed', 'stories', 'both', 'all_placements'));
