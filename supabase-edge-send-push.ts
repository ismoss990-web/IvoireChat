// Supabase Edge Function : send-push
// À déployer dans Supabase -> Edge Functions -> "send-push"
// Appelable soit par un Database Webhook sur public.notifications (INSERT),
// soit directement depuis IvoireChat via supabase.functions.invoke("send-push", { body: ... }).
// Secrets requis dans Supabase : VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (ex: mailto:ismoss990@gmail.com)

import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const payload = await req.json();
    const record = payload?.record || payload;
    if (!record?.user_id) {
      return jsonResponse({ ok: false, reason: "missing user_id" }, 400);
    }

    const vapidPublic = Deno.env.get("VAPID_PUBLIC_KEY") || "";
    const vapidPrivate = Deno.env.get("VAPID_PRIVATE_KEY") || "";
    const vapidSubject = Deno.env.get("VAPID_SUBJECT") || "mailto:ismoss990@gmail.com";
    if (!vapidPublic || !vapidPrivate) {
      return jsonResponse({ ok: false, reason: "missing VAPID secrets" }, 500);
    }

    webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const sb = createClient(supabaseUrl, serviceKey);

    const { data: subs, error } = await sb
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .eq("user_id", record.user_id);

    if (error) throw error;
    if (!subs || subs.length === 0) {
      return jsonResponse({ ok: true, sent: 0 }, 200);
    }

    const pushBody = JSON.stringify({
      title: record.title || "IvoireChat",
      body: record.body || "Nouvelle notification",
      type: record.type || "message",
      chatId: record.chatId || "",
      tag: record.tag || ("ivoirechat-" + (record.type || "notif")),
      url: record.url || "https://ismoss990-web.github.io/IvoireChat/"
    });

    let sent = 0;
    for (const sub of subs) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          pushBody
        );
        sent++;
      } catch (err) {
        const statusCode = Number((err as { statusCode?: number })?.statusCode || 0);
        if (statusCode === 404 || statusCode === 410) {
          await sb.from("push_subscriptions").delete().eq("id", sub.id);
        }
      }
    }

    return jsonResponse({ ok: true, sent }, 200);
  } catch (err) {
    return jsonResponse({ ok: false, error: String((err as Error)?.message || err) }, 500);
  }
});
