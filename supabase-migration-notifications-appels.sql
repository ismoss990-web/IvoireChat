-- MIGRATION IVOIRECHAT V3 : notifications d'ajout à un groupe et appels manqués
-- À exécuter UNE SEULE FOIS dans Supabase > SQL Editor > New query.
-- Migration additive et idempotente : ne supprime aucune donnée et ne recrée pas les tables.

ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS chat_id TEXT DEFAULT '';
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS reply_to uuid REFERENCES public.messages(id) ON DELETE SET NULL;

-- 13 bis. Notifications sécurisées d'ajout à un groupe et d'appel manqué
-- Ces événements sont créés côté base pour fonctionner même si le destinataire est hors ligne.

CREATE OR REPLACE FUNCTION public.ivoirechat_notify_group_members()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  member_uid uuid;
  should_notify boolean;
  group_label text;
BEGIN
  IF NEW.type <> 'group' THEN
    RETURN NEW;
  END IF;
  group_label := COALESCE(NULLIF(BTRIM(NEW.title), ''), 'Groupe');

  FOREACH member_uid IN ARRAY COALESCE(NEW.members, ARRAY[]::uuid[]) LOOP
    IF TG_OP = 'INSERT' THEN
      should_notify := TRUE;
    ELSE
      should_notify := NOT (member_uid = ANY(COALESCE(OLD.members, ARRAY[]::uuid[])));
    END IF;
    IF member_uid IS NOT NULL
       AND member_uid IS DISTINCT FROM NEW.owner_id
       AND should_notify THEN
      INSERT INTO public.notifications (user_id, type, title, body, chat_id, read)
      VALUES (
        member_uid,
        'groupe',
        'Ajouté à un groupe',
        'Tu as été ajouté au groupe « ' || LEFT(group_label, 100) || ' ».',
        NEW.id::text,
        FALSE
      );
    END IF;
  END LOOP;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ivoirechat_notify_group_insert ON public.chats;
CREATE TRIGGER trg_ivoirechat_notify_group_insert
AFTER INSERT ON public.chats
FOR EACH ROW EXECUTE FUNCTION public.ivoirechat_notify_group_members();

DROP TRIGGER IF EXISTS trg_ivoirechat_notify_group_members_update ON public.chats;
CREATE TRIGGER trg_ivoirechat_notify_group_members_update
AFTER UPDATE OF members ON public.chats
FOR EACH ROW EXECUTE FUNCTION public.ivoirechat_notify_group_members();

CREATE OR REPLACE FUNCTION public.ivoirechat_log_terminal_call()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_label text;
  call_label text;
  log_status text;
BEGIN
  IF OLD.status IN ('ended', 'rejected') OR NEW.status NOT IN ('ended', 'rejected') THEN
    RETURN NEW;
  END IF;

  log_status := CASE
    WHEN NEW.status = 'rejected' THEN 'rejected'
    WHEN COALESCE(NEW.duration_seconds, 0) > 0 THEN 'completed'
    ELSE 'cancelled'
  END;

  INSERT INTO public.call_logs (
    caller_id, callee_id, chat_id, call_type, status, duration_seconds, created_at
  ) VALUES (
    NEW.caller_id,
    NEW.callee_id,
    COALESCE(NEW.chat_id::text, ''),
    CASE WHEN NEW.call_type = 'video' THEN 'video' ELSE 'audio' END,
    log_status,
    GREATEST(COALESCE(NEW.duration_seconds, 0), 0),
    COALESCE(NEW.updated_at, NOW())
  );

  -- Notification uniquement pour le destinataire d'un appel entrant manqué ou refusé.
  -- 'rejected' est posé par le destinataire qui refuse l'appel.
  -- 'ended' sans réponse et sans durée correspond à un appel resté sans réponse.
  IF NEW.status = 'rejected'
     OR (NEW.status = 'ended'
         AND COALESCE(NEW.duration_seconds, 0) = 0
         AND NEW.answer IS NULL) THEN
    SELECT COALESCE(NULLIF(BTRIM(display_name), ''), 'Un contact')
      INTO caller_label
      FROM public.profiles
      WHERE id = NEW.caller_id;
    caller_label := COALESCE(caller_label, 'Un contact');
    call_label := CASE WHEN NEW.call_type = 'video' THEN 'Appel vidéo manqué' ELSE 'Appel vocal manqué' END;

    INSERT INTO public.notifications (user_id, type, title, body, chat_id, read)
    VALUES (
      NEW.callee_id,
      'appel',
      'Appel manqué',
      caller_label || ' — ' || call_label,
      COALESCE(NEW.chat_id::text, ''),
      FALSE
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ivoirechat_log_terminal_call ON public.call_signals;
CREATE TRIGGER trg_ivoirechat_log_terminal_call
AFTER UPDATE OF status ON public.call_signals
FOR EACH ROW EXECUTE FUNCTION public.ivoirechat_log_terminal_call();

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;


-- Durcissement RLS Storage : chaque utilisateur ne peut déposer des fichiers que dans son propre dossier (uid/...)
drop policy if exists "Upload medias authentifies" on storage.objects;
create policy "Upload medias authentifies" on storage.objects for insert to authenticated
  with check (bucket_id = 'ivoirechat-media' and auth.uid()::text = (storage.foldername(name))[1]);
