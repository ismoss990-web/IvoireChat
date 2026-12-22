-- =====================================================================
-- DjeliBox — Séquestre (Escrow), Code PIN 6 chiffres, Litiges & Auto-Libération
-- Commission Boutiques Pro : 4 % DjeliBox / 96 % Vendeur
-- Migration idempotente & SÉCURISÉE à exécuter dans Supabase SQL Editor.
-- Aucune table existante n'est supprimée.
-- =====================================================================

ALTER TABLE public.shop_orders
  ADD COLUMN IF NOT EXISTS escrow_status TEXT NOT NULL DEFAULT 'held',
  ADD COLUMN IF NOT EXISTS tx_ref TEXT,
  ADD COLUMN IF NOT EXISTS delivery_pin TEXT,
  ADD COLUMN IF NOT EXISTS dispute_reason TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS escrow_release_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS funds_released_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS commission_fcfa INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS seller_net_fcfa INTEGER NOT NULL DEFAULT 0;

-- Autoriser 'shop_sale', 'shop_refund' et 'referral_bonus' dans wallet_transactions.tx_type
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT conname
      FROM pg_constraint
     WHERE conrelid = 'public.wallet_transactions'::regclass
       AND contype = 'c'
       AND pg_get_constraintdef(oid) ILIKE '%tx_type%'
  LOOP
    EXECUTE format('ALTER TABLE public.wallet_transactions DROP CONSTRAINT %I', r.conname);
  END LOOP;
END;
$$;

ALTER TABLE public.wallet_transactions
  ADD CONSTRAINT wallet_transactions_tx_type_check
  CHECK (tx_type IN (
    'recharge',
    'gift_sent',
    'gift_received',
    'vip_pass',
    'vip_earning',
    'ad_payment',
    'payout',
    'referral_bonus',
    'shop_sale',
    'shop_refund'
  ));

-- Remplir un tx_ref, un code PIN à 6 chiffres et une date d'auto-libération (48 h)
CREATE OR REPLACE FUNCTION public.djelibox_init_order_escrow()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.tx_ref IS NULL OR length(trim(NEW.tx_ref)) = 0 THEN
    NEW.tx_ref := 'DJB-' || upper(substr(replace(NEW.id::text, '-', ''), 1, 10));
  END IF;
  IF NEW.delivery_pin IS NULL OR length(trim(NEW.delivery_pin)) = 0 THEN
    NEW.delivery_pin := lpad((floor(random() * 900000) + 100000)::int::text, 6, '0');
  END IF;
  IF NEW.escrow_release_at IS NULL THEN
    NEW.escrow_release_at := now() + interval '48 hours';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_djelibox_order_escrow ON public.shop_orders;
CREATE TRIGGER trg_djelibox_order_escrow
BEFORE INSERT ON public.shop_orders
FOR EACH ROW EXECUTE FUNCTION public.djelibox_init_order_escrow();

-- Fonction interne : crédite automatiquement 96 % au vendeur et garde 4 % pour DjeliBox
CREATE OR REPLACE FUNCTION public.djelibox_credit_seller_order(p_order_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.shop_orders%ROWTYPE;
  v_gross INTEGER;
  v_comm INTEGER;
  v_net INTEGER;
BEGIN
  SELECT * INTO v_order FROM public.shop_orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Commande introuvable.');
  END IF;
  IF v_order.escrow_status = 'released' THEN
    RETURN jsonb_build_object('ok', true, 'already_released', true, 'commission_fcfa', v_order.commission_fcfa, 'seller_net_fcfa', v_order.seller_net_fcfa);
  END IF;

  v_gross := greatest(0, round(coalesce(v_order.total_amount, 0))::int);
  v_comm := round(v_gross * 0.04)::int; -- 4 % commission DjeliBox
  v_net := greatest(0, v_gross - v_comm);

  UPDATE public.shop_orders
     SET status = 'delivered',
         escrow_status = 'released',
         commission_fcfa = v_comm,
         seller_net_fcfa = v_net,
         funds_released_at = now(),
         updated_at = now()
   WHERE id = p_order_id;

  -- Créer / créditer le portefeuille vendeur (earnings_fcfa)
  INSERT INTO public.wallets (user_id, coins_balance, earnings_fcfa, total_earned_fcfa, total_withdrawn_fcfa, updated_at)
  VALUES (v_order.shop_owner_id, 0, v_net, v_net, 0, now())
  ON CONFLICT (user_id) DO UPDATE
    SET earnings_fcfa = coalesce(public.wallets.earnings_fcfa, 0) + v_net,
        total_earned_fcfa = coalesce(public.wallets.total_earned_fcfa, 0) + v_net,
        updated_at = now();

  -- Tracer la transaction vendeur dans wallet_transactions
  INSERT INTO public.wallet_transactions (
    user_id, tx_type, amount_fcfa, commission_fcfa, net_fcfa, coins_delta, reference, provider, status, meta
  )
  VALUES (
    v_order.shop_owner_id,
    'shop_sale',
    v_gross,
    v_comm,
    v_net,
    0,
    coalesce(v_order.tx_ref, 'DJB-' || upper(substr(replace(v_order.id::text, '-', ''), 1, 10))),
    'escrow_pin',
    'completed',
    jsonb_build_object('order_id', v_order.id, 'commission_rate', 4)
  );

  RETURN jsonb_build_object('ok', true, 'escrow_status', 'released', 'tx_ref', v_order.tx_ref, 'commission_fcfa', v_comm, 'seller_net_fcfa', v_net);
END;
$$;

-- Vérification serveur du code PIN de livraison (uniquement par le vendeur) -> libère 96 % / 4 %
CREATE OR REPLACE FUNCTION public.verify_shop_order_pin(p_order_id UUID, p_pin TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.shop_orders%ROWTYPE;
BEGIN
  SELECT * INTO v_order FROM public.shop_orders WHERE id = p_order_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Commande introuvable.');
  END IF;
  IF v_order.shop_owner_id <> auth.uid() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Action réservée au vendeur de la boutique.');
  END IF;
  IF v_order.escrow_status = 'disputed' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Commande en litige : fonds gelés jusqu’à décision admin.');
  END IF;
  IF v_order.escrow_status = 'released' THEN
    RETURN jsonb_build_object('ok', true, 'already_released', true, 'tx_ref', v_order.tx_ref);
  END IF;
  IF trim(coalesce(v_order.delivery_pin, '')) <> trim(coalesce(p_pin, '')) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Code PIN incorrect.');
  END IF;

  RETURN public.djelibox_credit_seller_order(p_order_id);
END;
$$;

-- Ouvrir un litige (uniquement par l'acheteur) -> gèle les fonds & bloque l'auto-libération
CREATE OR REPLACE FUNCTION public.open_shop_order_dispute(p_order_id UUID, p_reason TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.shop_orders%ROWTYPE;
BEGIN
  SELECT * INTO v_order FROM public.shop_orders WHERE id = p_order_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Commande introuvable.');
  END IF;
  IF v_order.buyer_id <> auth.uid() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Action réservée à l’acheteur.');
  END IF;
  IF v_order.escrow_status = 'released' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Fonds déjà libérés.');
  END IF;

  UPDATE public.shop_orders
     SET escrow_status = 'disputed',
         dispute_reason = left(trim(coalesce(p_reason, 'Problème signalé')), 500),
         updated_at = now()
   WHERE id = p_order_id;

  RETURN jsonb_build_object('ok', true, 'escrow_status', 'disputed');
END;
$$;

-- Résolution admin d'un litige ('release' ou 'refund') — STRICTEMENT réservée au propriétaire
CREATE OR REPLACE FUNCTION public.admin_resolve_shop_dispute(p_order_id UUID, p_resolution TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT := lower(coalesce(auth.jwt() ->> 'email', ''));
BEGIN
  IF v_email <> 'ismoss990@gmail.com' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Accès refusé : action réservée au propriétaire de la plateforme.');
  END IF;

  IF lower(coalesce(p_resolution, '')) = 'release' THEN
    RETURN public.djelibox_credit_seller_order(p_order_id);
  ELSIF lower(coalesce(p_resolution, '')) = 'refund' THEN
    UPDATE public.shop_orders
       SET escrow_status = 'refunded',
           status = 'cancelled',
           updated_at = now()
     WHERE id = p_order_id
       AND escrow_status <> 'released';
    RETURN jsonb_build_object('ok', true, 'escrow_status', 'refunded');
  ELSE
    RETURN jsonb_build_object('ok', false, 'error', 'Décision invalide (release ou refund).');
  END IF;
END;
$$;

-- Déblocage automatique des commandes expirées (48 h sans litige)
CREATE OR REPLACE FUNCTION public.auto_release_expired_shop_escrow()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rec RECORD;
  v_count INTEGER := 0;
BEGIN
  FOR v_rec IN
    SELECT id
      FROM public.shop_orders
     WHERE escrow_status = 'held'
       AND escrow_release_at IS NOT NULL
       AND escrow_release_at <= now()
     ORDER BY escrow_release_at ASC
     LIMIT 100
  LOOP
    PERFORM public.djelibox_credit_seller_order(v_rec.id);
    v_count := v_count + 1;
  END LOOP;

  RETURN jsonb_build_object('ok', true, 'released_count', v_count);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.djelibox_credit_seller_order(UUID) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.auto_release_expired_shop_escrow() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_shop_order_pin(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.open_shop_order_dispute(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_resolve_shop_dispute(UUID, TEXT) TO authenticated;

-- Optionnel : activer pg_cron dans Supabase (Extensions -> pg_cron) puis décommenter :
-- SELECT cron.schedule(
--   'djelibox-auto-release-escrow',
--   '0 * * * *',
--   $$SELECT public.auto_release_expired_shop_escrow();$$
-- );
