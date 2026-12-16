-- ===== IVOIRECHAT : COMPTE PRO, BOUTIQUE, PANIER & COMMANDES =====
-- À exécuter dans Supabase -> SQL Editor -> New query -> Run

-- 1. Colonnes Compte Pro sur public.profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_pro BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS pro_shop_name TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS pro_category TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS pro_location TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS pro_hours TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS pro_description TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS pro_currency TEXT DEFAULT 'XOF',
  ADD COLUMN IF NOT EXISTS pro_payment_methods JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS pro_payment_link TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS pro_sales_terms TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS pro_shop_id UUID DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS pro_shop_avatar TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS pro_shop_phone TEXT DEFAULT '';

UPDATE public.profiles
  SET pro_shop_id = gen_random_uuid()
  WHERE is_pro = true AND pro_shop_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_pro_shop_id
  ON public.profiles (pro_shop_id)
  WHERE pro_shop_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_is_pro
  ON public.profiles (is_pro)
  WHERE is_pro = true;

-- 2. Table des produits / services des Boutiques Pro
CREATE TABLE IF NOT EXISTS public.shop_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  price INTEGER NOT NULL DEFAULT 0,
  description TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  in_stock BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shop_products_owner
  ON public.shop_products (owner_id, created_at DESC);

ALTER TABLE public.shop_products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lecture produits boutique authentifies" ON public.shop_products;
CREATE POLICY "Lecture produits boutique authentifies"
  ON public.shop_products FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Ajout produits propre boutique" ON public.shop_products;
CREATE POLICY "Ajout produits propre boutique"
  ON public.shop_products FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Modification produits propre boutique" ON public.shop_products;
CREATE POLICY "Modification produits propre boutique"
  ON public.shop_products FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Suppression produits propre boutique" ON public.shop_products;
CREATE POLICY "Suppression produits propre boutique"
  ON public.shop_products FOR DELETE
  TO authenticated
  USING (auth.uid() = owner_id);

-- 3. Table des commandes Boutique Pro (Panier client & suivi commerçant)
CREATE TABLE IF NOT EXISTS public.shop_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  buyer_name TEXT NOT NULL DEFAULT '',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_amount INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'XOF',
  payment_method TEXT DEFAULT '',
  buyer_note TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  seller_note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shop_orders_owner
  ON public.shop_orders (shop_owner_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_shop_orders_buyer
  ON public.shop_orders (buyer_id, created_at DESC);

ALTER TABLE public.shop_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lecture commandes vendeur ou client" ON public.shop_orders;
CREATE POLICY "Lecture commandes vendeur ou client"
  ON public.shop_orders FOR SELECT
  TO authenticated
  USING (auth.uid() = shop_owner_id OR auth.uid() = buyer_id);

DROP POLICY IF EXISTS "Creation commande client" ON public.shop_orders;
CREATE POLICY "Creation commande client"
  ON public.shop_orders FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = buyer_id);

DROP POLICY IF EXISTS "Mise a jour commande vendeur ou client" ON public.shop_orders;
CREATE POLICY "Mise a jour commande vendeur ou client"
  ON public.shop_orders FOR UPDATE
  TO authenticated
  USING (auth.uid() = shop_owner_id OR auth.uid() = buyer_id)
  WITH CHECK (auth.uid() = shop_owner_id OR auth.uid() = buyer_id);

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.shop_orders;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;


-- 4. Table dédiée aux discussions Boutiques Pro (100 % séparée des chats privés)
CREATE TABLE IF NOT EXISTS public.shop_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  shop_id TEXT NOT NULL DEFAULT '',
  buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL DEFAULT 'buyer',
  buyer_name TEXT DEFAULT '',
  shop_name TEXT DEFAULT '',
  text TEXT NOT NULL DEFAULT '',
  is_order BOOLEAN NOT NULL DEFAULT false,
  read_by_buyer BOOLEAN NOT NULL DEFAULT false,
  read_by_shop BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shop_messages_thread
  ON public.shop_messages (shop_owner_id, buyer_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_shop_messages_buyer
  ON public.shop_messages (buyer_id, created_at DESC);

ALTER TABLE public.shop_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lecture messages boutique vendeur ou client" ON public.shop_messages;
CREATE POLICY "Lecture messages boutique vendeur ou client"
  ON public.shop_messages FOR SELECT
  TO authenticated
  USING (auth.uid() = shop_owner_id OR auth.uid() = buyer_id);

DROP POLICY IF EXISTS "Envoi message boutique vendeur ou client" ON public.shop_messages;
CREATE POLICY "Envoi message boutique vendeur ou client"
  ON public.shop_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND (auth.uid() = shop_owner_id OR auth.uid() = buyer_id)
  );

DROP POLICY IF EXISTS "Mise a jour lecture message boutique" ON public.shop_messages;
CREATE POLICY "Mise a jour lecture message boutique"
  ON public.shop_messages FOR UPDATE
  TO authenticated
  USING (auth.uid() = shop_owner_id OR auth.uid() = buyer_id)
  WITH CHECK (auth.uid() = shop_owner_id OR auth.uid() = buyer_id);

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.shop_messages;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;


-- 5. Variantes (tailles / couleurs) sur les produits Boutique Pro
ALTER TABLE public.shop_products
  ADD COLUMN IF NOT EXISTS variants TEXT DEFAULT '';

-- 6. Avis clients vérifiés (uniquement après commande livrée)
CREATE TABLE IF NOT EXISTS public.shop_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.shop_orders(id) ON DELETE SET NULL,
  buyer_name TEXT NOT NULL DEFAULT '',
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (order_id)
);

CREATE INDEX IF NOT EXISTS idx_shop_reviews_owner
  ON public.shop_reviews (shop_owner_id, created_at DESC);

ALTER TABLE public.shop_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lecture avis boutiques authentifies" ON public.shop_reviews;
CREATE POLICY "Lecture avis boutiques authentifies"
  ON public.shop_reviews FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Creation avis apres commande livree" ON public.shop_reviews;
CREATE POLICY "Creation avis apres commande livree"
  ON public.shop_reviews FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = buyer_id
    AND EXISTS (
      SELECT 1 FROM public.shop_orders o
      WHERE o.id = order_id
        AND o.buyer_id = auth.uid()
        AND o.shop_owner_id = shop_owner_id
        AND o.status = 'delivered'
    )
  );

-- 7. Signalements & Modération (Boutiques, Canaux, Utilisateurs)
CREATE TABLE IF NOT EXISTS public.moderation_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reporter_name TEXT DEFAULT '',
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  target_name TEXT DEFAULT '',
  reason TEXT NOT NULL,
  details TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_moderation_reports_status
  ON public.moderation_reports (status, created_at DESC);

ALTER TABLE public.moderation_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Creation signalement authentifie" ON public.moderation_reports;
CREATE POLICY "Creation signalement authentifie"
  ON public.moderation_reports FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "Lecture signalements auteur ou admin" ON public.moderation_reports;
CREATE POLICY "Lecture signalements auteur ou admin"
  ON public.moderation_reports FOR SELECT TO authenticated
  USING (
    auth.uid() = reporter_id
    OR lower(coalesce(auth.jwt() ->> 'email', '')) = 'ismoss990@gmail.com'
  );

DROP POLICY IF EXISTS "Mise a jour signalements admin" ON public.moderation_reports;
CREATE POLICY "Mise a jour signalements admin"
  ON public.moderation_reports FOR UPDATE TO authenticated
  USING (lower(coalesce(auth.jwt() ->> 'email', '')) = 'ismoss990@gmail.com')
  WITH CHECK (lower(coalesce(auth.jwt() ->> 'email', '')) = 'ismoss990@gmail.com');

-- 8. Médias (images / reçus / photos produits) dans la messagerie Boutique
ALTER TABLE public.shop_messages
  ADD COLUMN IF NOT EXISTS media_url TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS media_type TEXT DEFAULT '';

-- 9. Bonus parrainage (?invite=) sécurisé (+100 pièces parrain & filleul, 1 seule fois)
CREATE OR REPLACE FUNCTION public.claim_referral_bonus(referrer_uid UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_already INTEGER;
BEGIN
  IF v_uid IS NULL OR referrer_uid IS NULL OR v_uid = referrer_uid THEN
    RETURN FALSE;
  END IF;

  SELECT COUNT(*) INTO v_already
  FROM public.wallet_transactions
  WHERE user_id = v_uid AND tx_type = 'referral_bonus';

  IF v_already > 0 THEN
    RETURN FALSE;
  END IF;

  INSERT INTO public.wallets (user_id, coins_balance)
  VALUES (v_uid, 100)
  ON CONFLICT (user_id) DO UPDATE
    SET coins_balance = public.wallets.coins_balance + 100,
        updated_at = now();

  INSERT INTO public.wallets (user_id, coins_balance)
  VALUES (referrer_uid, 100)
  ON CONFLICT (user_id) DO UPDATE
    SET coins_balance = public.wallets.coins_balance + 100,
        updated_at = now();

  INSERT INTO public.wallet_transactions (user_id, tx_type, amount_fcfa, commission_fcfa, net_fcfa, coins_delta, reference, provider, status, meta)
  VALUES
    (v_uid, 'referral_bonus', 100, 0, 100, 100, 'REF-' || substr(v_uid::text, 1, 8), 'referral', 'completed', jsonb_build_object('referrer_id', referrer_uid)),
    (referrer_uid, 'referral_bonus', 100, 0, 100, 100, 'REF-' || substr(v_uid::text, 1, 8), 'referral', 'completed', jsonb_build_object('invited_id', v_uid));

  RETURN TRUE;
END;
$$;

-- 10. Fonction sécurisée d'envoi de notifications inter-utilisateurs (Boutiques, Canaux, Appels)
CREATE OR REPLACE FUNCTION public.send_user_notification(
  p_user_id UUID,
  p_type TEXT DEFAULT 'message',
  p_title TEXT DEFAULT 'Activité',
  p_body TEXT DEFAULT '',
  p_chat_id TEXT DEFAULT ''
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR p_user_id IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO public.notifications (user_id, type, title, body, chat_id, read)
  VALUES (
    p_user_id,
    COALESCE(NULLIF(BTRIM(p_type), ''), 'message'),
    LEFT(COALESCE(p_title, 'Activité'), 90),
    LEFT(COALESCE(p_body, ''), 180),
    COALESCE(p_chat_id, ''),
    FALSE
  );
END;
$$;
