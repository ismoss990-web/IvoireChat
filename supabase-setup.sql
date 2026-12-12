-- ===== SCRIPT SQL SUPABASE POUR IVOIRECHAT =====
-- Copie-colle tout ce script dans : Supabase Dashboard -> SQL Editor -> New Query -> Run

-- 1. Paramètres globaux de l'application (limite à 600 utilisateurs)
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz default now()
);

insert into public.app_settings (key, value)
values ('max_users', '600'::jsonb)
on conflict (key) do update set value = excluded.value;

-- 2. Profils utilisateurs
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Utilisateur',
  pseudo text default '',
  email text default '',
  phone text default '',
  bio text default '',
  photo_url text default '',
  status text default 'enligne',
  invite_code text unique,
  privacy_settings jsonb default '{"privacyProfil":"tous","privacyTel":"tous","privacyEmail":"tous","privacyDernierePresence":"contacts","privacyEnLigne":true,"privacyLecture":true,"privacyAppels":"tous","appelsSilencieuxInconnus":false,"privacyGroupes":"contacts"}'::jsonb,
  last_seen timestamptz default now(),
  created_at timestamptz default now()
);

-- Fonction de vérification du plafond (600 utilisateurs) avant inscription
create or replace function public.check_signup_allowed()
returns jsonb
language plpgsql
security definer
as $$
declare
  total_users integer;
  max_allowed integer;
begin
  select count(*) into total_users from public.profiles;
  select coalesce((value)::integer, 600) into max_allowed
  from public.app_settings where key = 'max_users';

  return jsonb_build_object(
    'allowed', total_users < coalesce(max_allowed, 600),
    'current_users', total_users,
    'max_users', coalesce(max_allowed, 600)
  );
end;
$$;

-- Trigger serveur strict : empêche de dépasser 600 profils même si quelqu'un contourne le client
create or replace function public.enforce_max_users_limit()
returns trigger
language plpgsql
security definer
as $$
declare
  total_users integer;
  max_allowed integer;
begin
  select count(*) into total_users from public.profiles;
  select coalesce((value)::integer, 600) into max_allowed
  from public.app_settings where key = 'max_users';

  if total_users >= coalesce(max_allowed, 600) then
    raise exception 'Limite de % utilisateurs atteinte pour le lancement.', coalesce(max_allowed, 600);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_max_users on public.profiles;
create trigger trg_enforce_max_users
before insert on public.profiles
for each row execute function public.enforce_max_users_limit();

-- 3. Contacts
create table if not exists public.contacts (
  owner_id uuid references public.profiles(id) on delete cascade,
  contact_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (owner_id, contact_id)
);

-- 4. Discussions privées et groupes
create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('private', 'group')),
  title text default '',
  description text default '',
  owner_id uuid references public.profiles(id) on delete set null,
  members uuid[] not null default '{}',
  admins uuid[] not null default '{}',
  last_message text default '',
  last_message_type text default 'text',
  updated_at timestamptz default now(),
  created_at timestamptz default now()
);

create index if not exists idx_chats_members on public.chats using gin(members);

-- 5. Messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  type text not null default 'text',
  text text default '' check (char_length(text) <= 2000),
  location jsonb,
  media_url text default '',
  media_type text default '',
  media_name text default '',
  duration_seconds integer default 0,
  read_by uuid[] not null default '{}',
  favorited_by uuid[] not null default '{}',
  edited boolean not null default false,
  created_at timestamptz default now()
);

create index if not exists idx_messages_chat_created on public.messages(chat_id, created_at desc);

-- 6. Localisation en temps réel
create table if not exists public.live_locations (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  latitude double precision not null,
  longitude double precision not null,
  accuracy integer,
  expires_at timestamptz not null,
  updated_at timestamptz default now(),
  unique (chat_id, user_id)
);

-- 7. Stories (24h) & Commentaires
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  type text not null default 'texte',
  text text default '' check (char_length(text) <= 500),
  style jsonb,
  question text default '',
  options jsonb,
  votes jsonb default '{}'::jsonb,
  media_url text default '',
  caption text default '',
  audience text not null default 'contacts',
  excluded_uids uuid[] not null default '{}',
  allowed_uids uuid[] not null default '{}',
  views uuid[] not null default '{}',
  reactions jsonb default '{}'::jsonb,
  expires_at timestamptz not null default (now() + interval '24 hours'),
  created_at timestamptz default now()
);

create table if not exists public.story_comments (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  author_name text not null default 'Utilisateur',
  text text not null check (char_length(text) <= 500),
  created_at timestamptz default now()
);

-- 8. Signalisation des appels audio / vidéo WebRTC
create table if not exists public.call_signals (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid references public.chats(id) on delete cascade,
  caller_id uuid not null references public.profiles(id) on delete cascade,
  callee_id uuid not null references public.profiles(id) on delete cascade,
  call_type text not null default 'vocal',
  status text not null default 'ringing',
  offer jsonb,
  answer jsonb,
  caller_candidates jsonb not null default '[]'::jsonb,
  callee_candidates jsonb not null default '[]'::jsonb,
  duration_seconds integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 9. Sécurité Row Level Security (RLS)
alter table public.app_settings enable row level security;
alter table public.profiles enable row level security;
alter table public.contacts enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;
alter table public.live_locations enable row level security;
alter table public.stories enable row level security;
alter table public.story_comments enable row level security;
alter table public.call_signals enable row level security;

-- Politiques RLS
drop policy if exists "Lecture parametres publics" on public.app_settings;
create policy "Lecture parametres publics" on public.app_settings for select using (true);

drop policy if exists "Lecture profils authentifies" on public.profiles;
create policy "Lecture profils authentifies" on public.profiles for select to authenticated using (true);
drop policy if exists "Insertion propre profil" on public.profiles;
create policy "Insertion propre profil" on public.profiles for insert to authenticated with check (auth.uid() = id);
drop policy if exists "Mise a jour propre profil" on public.profiles;
create policy "Mise a jour propre profil" on public.profiles for update to authenticated using (auth.uid() = id);

drop policy if exists "Gestion propres contacts" on public.contacts;
create policy "Gestion propres contacts" on public.contacts for all to authenticated
  using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Acces chats membres" on public.chats;
create policy "Acces chats membres" on public.chats for select to authenticated using (auth.uid() = any(members));
drop policy if exists "Creation chats authentifies" on public.chats;
create policy "Creation chats authentifies" on public.chats for insert to authenticated with check (auth.uid() = any(members));
drop policy if exists "Modification chats membres" on public.chats;
create policy "Modification chats membres" on public.chats for update to authenticated using (auth.uid() = any(members));

drop policy if exists "Lecture messages du chat" on public.messages;
create policy "Lecture messages du chat" on public.messages for select to authenticated
  using (exists (select 1 from public.chats c where c.id = chat_id and auth.uid() = any(c.members)));
drop policy if exists "Envoi messages du chat" on public.messages;
create policy "Envoi messages du chat" on public.messages for insert to authenticated
  with check (auth.uid() = author_id and exists (select 1 from public.chats c where c.id = chat_id and auth.uid() = any(c.members)));
drop policy if exists "Mise a jour messages" on public.messages;
create policy "Mise a jour messages" on public.messages for update to authenticated
  using (exists (select 1 from public.chats c where c.id = chat_id and auth.uid() = any(c.members)));
drop policy if exists "Suppression propre message" on public.messages;
create policy "Suppression propre message" on public.messages for delete to authenticated
  using (auth.uid() = author_id);

drop policy if exists "Acces localisation temps reel membres" on public.live_locations;
create policy "Acces localisation temps reel membres" on public.live_locations for all to authenticated
  using (exists (select 1 from public.chats c where c.id = chat_id and auth.uid() = any(c.members)))
  with check (auth.uid() = user_id);

drop policy if exists "Lecture stories actives" on public.stories;
create policy "Lecture stories actives" on public.stories for select to authenticated
  using (expires_at > now() or author_id = auth.uid());
drop policy if exists "Creation propre story" on public.stories;
create policy "Creation propre story" on public.stories for insert to authenticated with check (auth.uid() = author_id);
drop policy if exists "Mise a jour stories" on public.stories;
create policy "Mise a jour stories" on public.stories for update to authenticated using (expires_at > now() or author_id = auth.uid());
drop policy if exists "Suppression propre story" on public.stories;
create policy "Suppression propre story" on public.stories for delete to authenticated using (auth.uid() = author_id);

drop policy if exists "Lecture commentaires story" on public.story_comments;
create policy "Lecture commentaires story" on public.story_comments for select to authenticated using (true);
drop policy if exists "Ajout commentaire story" on public.story_comments;
create policy "Ajout commentaire story" on public.story_comments for insert to authenticated with check (auth.uid() = author_id);
drop policy if exists "Suppression commentaire story" on public.story_comments;
create policy "Suppression commentaire story" on public.story_comments for delete to authenticated using (auth.uid() = author_id);

drop policy if exists "Acces appels participants" on public.call_signals;
create policy "Acces appels participants" on public.call_signals for all to authenticated
  using (auth.uid() = caller_id or auth.uid() = callee_id)
  with check (auth.uid() = caller_id or auth.uid() = callee_id);


-- 10. Notes personnelles synchronisees
CREATE TABLE IF NOT EXISTS public.user_notes (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  favori BOOLEAN NOT NULL DEFAULT FALSE,
  supprime BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.user_notes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "user_notes_own" ON public.user_notes;
CREATE POLICY "user_notes_own" ON public.user_notes
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 11. Historique des appels audio/video
CREATE TABLE IF NOT EXISTS public.call_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  caller_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  callee_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  chat_id TEXT DEFAULT '',
  call_type TEXT NOT NULL DEFAULT 'audio' CHECK (call_type IN ('audio', 'video')),
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'missed', 'rejected', 'cancelled')),
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_call_logs_users ON public.call_logs (caller_id, callee_id, created_at DESC);
ALTER TABLE public.call_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "call_logs_select" ON public.call_logs;
CREATE POLICY "call_logs_select" ON public.call_logs
  FOR SELECT USING (auth.uid() = caller_id OR auth.uid() = callee_id);
DROP POLICY IF EXISTS "call_logs_insert" ON public.call_logs;
CREATE POLICY "call_logs_insert" ON public.call_logs
  FOR INSERT WITH CHECK (auth.uid() = caller_id OR auth.uid() = callee_id);

-- 12. Signalements
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  chat_id TEXT DEFAULT '',
  target_user_id UUID,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "reports_insert" ON public.reports;
CREATE POLICY "reports_insert" ON public.reports
  FOR INSERT WITH CHECK (auth.uid() = reporter_id);

-- 13. Notifications en ligne
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'info',
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  chat_id TEXT DEFAULT '',
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications (user_id, created_at DESC);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "notifications_own" ON public.notifications;
CREATE POLICY "notifications_own" ON public.notifications
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 14. Bucket Storage pour photos, vocaux, documents et courtes vidéos
insert into storage.buckets (id, name, public, file_size_limit)
values ('ivoirechat-media', 'ivoirechat-media', true, 10485760)
on conflict (id) do nothing;

drop policy if exists "Lecture medias authentifies" on storage.objects;
create policy "Lecture medias authentifies" on storage.objects for select to authenticated using (bucket_id = 'ivoirechat-media');
drop policy if exists "Upload medias authentifies" on storage.objects;
create policy "Upload medias authentifies" on storage.objects for insert to authenticated with check (bucket_id = 'ivoirechat-media');
drop policy if exists "Suppression propres medias" on storage.objects;
create policy "Suppression propres medias" on storage.objects for delete to authenticated using (bucket_id = 'ivoirechat-media' and auth.uid()::text = (storage.foldername(name))[1]);

-- 11. Activer le temps réel (Realtime) sur les tables clés
do $$ begin alter publication supabase_realtime add table public.chats; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.messages; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.live_locations; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.call_signals; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.stories; exception when duplicate_object then null; end $$;
