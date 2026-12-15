-- ============================================================================
-- IvoireChat — Étape B : Canaux Publics & VIP + Publicités Sponsorisées
-- Exécuter dans Supabase > SQL Editor (idempotent)
-- ============================================================================

create table if not exists public.channels (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text default '',
  category text default 'Général',
  access_type text not null default 'public' check (access_type in ('public', 'vip')),
  avatar_url text default '',
  pinned_message text default '',
  allow_comments boolean not null default false,
  is_live boolean not null default false,
  live_started_at timestamptz,
  members_count integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.channels enable row level security;

drop policy if exists "channels_select_all" on public.channels;
create policy "channels_select_all"
  on public.channels for select
  to authenticated
  using (true);

drop policy if exists "channels_insert_own" on public.channels;
create policy "channels_insert_own"
  on public.channels for insert
  to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "channels_update_own" on public.channels;
create policy "channels_update_own"
  on public.channels for update
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "channels_delete_own" on public.channels;
create policy "channels_delete_own"
  on public.channels for delete
  to authenticated
  using (auth.uid() = owner_id);

create table if not exists public.channel_members (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.channels(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  user_name text default '',
  status text not null default 'active' check (status in ('pending', 'active', 'rejected')),
  muted boolean not null default false,
  role text not null default 'subscriber' check (role in ('owner', 'admin', 'subscriber')),
  created_at timestamptz not null default now(),
  unique (channel_id, user_id)
);

alter table public.channel_members enable row level security;

drop policy if exists "channel_members_select" on public.channel_members;
create policy "channel_members_select"
  on public.channel_members for select
  to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.channels c
      where c.id = channel_id and c.owner_id = auth.uid()
    )
  );

drop policy if exists "channel_members_insert" on public.channel_members;
create policy "channel_members_insert"
  on public.channel_members for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "channel_members_update" on public.channel_members;
create policy "channel_members_update"
  on public.channel_members for update
  to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.channels c
      where c.id = channel_id and c.owner_id = auth.uid()
    )
  );

drop policy if exists "channel_members_delete" on public.channel_members;
create policy "channel_members_delete"
  on public.channel_members for delete
  to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.channels c
      where c.id = channel_id and c.owner_id = auth.uid()
    )
  );

create table if not exists public.channel_posts (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.channels(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  author_name text default '',
  post_type text not null default 'post' check (post_type in ('post', 'comment', 'gift', 'live_event')),
  text text default '',
  media_url text default '',
  media_type text default '',
  reactions jsonb not null default '{}'::jsonb,
  views_count integer not null default 1,
  gift_type text default '',
  created_at timestamptz not null default now()
);

alter table public.channel_posts enable row level security;

drop policy if exists "channel_posts_select" on public.channel_posts;
create policy "channel_posts_select"
  on public.channel_posts for select
  to authenticated
  using (
    exists (
      select 1 from public.channels c
      where c.id = channel_id
        and (
          c.access_type = 'public'
          or c.owner_id = auth.uid()
          or exists (
            select 1 from public.channel_members m
            where m.channel_id = c.id and m.user_id = auth.uid() and m.status = 'active'
          )
        )
    )
  );

drop policy if exists "channel_posts_insert" on public.channel_posts;
create policy "channel_posts_insert"
  on public.channel_posts for insert
  to authenticated
  with check (
    auth.uid() = author_id
    and exists (
      select 1 from public.channels c
      where c.id = channel_id
        and (
          c.owner_id = auth.uid()
          or (
            (c.allow_comments = true or post_type = 'gift')
            and (
              c.access_type = 'public'
              or exists (
                select 1 from public.channel_members m
                where m.channel_id = c.id and m.user_id = auth.uid() and m.status = 'active'
              )
            )
          )
        )
    )
  );

drop policy if exists "channel_posts_update_reactions" on public.channel_posts;
create policy "channel_posts_update_reactions"
  on public.channel_posts for update
  to authenticated
  using (
    exists (
      select 1 from public.channels c
      where c.id = channel_id
        and (
          c.access_type = 'public'
          or c.owner_id = auth.uid()
          or exists (
            select 1 from public.channel_members m
            where m.channel_id = c.id and m.user_id = auth.uid() and m.status = 'active'
          )
        )
    )
  );

drop policy if exists "channel_posts_delete_owner" on public.channel_posts;
create policy "channel_posts_delete_owner"
  on public.channel_posts for delete
  to authenticated
  using (
    auth.uid() = author_id
    or exists (
      select 1 from public.channels c
      where c.id = channel_id and c.owner_id = auth.uid()
    )
  );

create table if not exists public.sponsored_ads (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  subtitle text default '',
  cta_label text default 'Voir',
  target_url text default '',
  shop_owner_id text default '',
  image_url text default '',
  placement text not null default 'both' check (placement in ('channels_list', 'channel_feed', 'both')),
  active boolean not null default true,
  views_count integer not null default 0,
  clicks_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.sponsored_ads enable row level security;

drop policy if exists "sponsored_ads_select_all" on public.sponsored_ads;
create policy "sponsored_ads_select_all"
  on public.sponsored_ads for select
  to authenticated
  using (active = true or auth.uid() = owner_id);

drop policy if exists "sponsored_ads_insert_own" on public.sponsored_ads;
create policy "sponsored_ads_insert_own"
  on public.sponsored_ads for insert
  to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "sponsored_ads_update_own" on public.sponsored_ads;
create policy "sponsored_ads_update_own"
  on public.sponsored_ads for update
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "sponsored_ads_delete_own" on public.sponsored_ads;
create policy "sponsored_ads_delete_own"
  on public.sponsored_ads for delete
  to authenticated
  using (auth.uid() = owner_id);

create or replace function public.increment_ad_view(ad_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  update public.sponsored_ads
  set views_count = coalesce(views_count, 0) + 1
  where id = ad_id;
end;
$$;

create or replace function public.increment_ad_click(ad_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  update public.sponsored_ads
  set clicks_count = coalesce(clicks_count, 0) + 1
  where id = ad_id;
end;
$$;

create or replace function public.increment_post_view(p_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  update public.channel_posts
  set views_count = coalesce(views_count, 0) + 1
  where id = p_id;
end;
$$;

grant execute on function public.increment_ad_view(uuid) to authenticated;
grant execute on function public.increment_ad_click(uuid) to authenticated;
grant execute on function public.increment_post_view(uuid) to authenticated;

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'channels') then
    alter publication supabase_realtime add table public.channels;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'channel_members') then
    alter publication supabase_realtime add table public.channel_members;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'channel_posts') then
    alter publication supabase_realtime add table public.channel_posts;
  end if;
end $$;
