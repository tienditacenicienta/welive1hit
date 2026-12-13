const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
});

async function validSignature(request, secret, dataId) {
  const signature = request.headers.get("x-signature") || "";
  const requestId = request.headers.get("x-request-id") || "";
  const parts = Object.fromEntries(signature.split(",").map(part => {
    const i = part.indexOf("=");
    return i < 0 ? ["", ""] : [part.slice(0, i).trim(), part.slice(i + 1).trim()];
  }));
  if (!parts.ts || !parts.v1 || !dataId) return false;
  const manifest = `id:${String(dataId).toLowerCase()};request-id:${requestId};ts:${parts.ts};`;
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const digest = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(manifest)));
  const expected = Array.from(digest, b => b.toString(16).padStart(2, "0")).join("");
  if (expected.length !== parts.v1.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ parts.v1.charCodeAt(i);
  return diff === 0;
}

export async function onRequestPost({ request, env }) {
  if (!env.MP_ACCESS_TOKEN || !env.MP_WEBHOOK_SECRET || !env.DB) {
    return json({ error: "Webhook no configurado." }, 503);
  }

  const url = new URL(request.url);
  let body = {};
  try { body = await request.json(); } catch {}

  const type = url.searchParams.get("type") || body.type || "";
  const dataId = url.searchParams.get("data.id") || url.searchParams.get("data_id") || body.data?.id || "";
  if (type !== "order" || !dataId) return json({ received: true, ignored: true });

  if (!await validSignature(request, env.MP_WEBHOOK_SECRET, dataId)) {
    return json({ error: "Firma de notificación inválida." }, 401);
  }

  const response = await fetch(`https://api.mercadopago.com/v1/orders/${encodeURIComponent(dataId)}`, {
    headers: { Authorization: `Bearer ${env.MP_ACCESS_TOKEN}`, Accept: "application/json" }
  });
  if (!response.ok) {
    console.error("Could not retrieve Mercado Pago order", response.status);
    return json({ error: "No se pudo consultar la orden en Mercado Pago." }, 502);
  }

  const order = await response.json();
  const reference = String(order.external_reference || "");
  if (!/^1HIT-[0-9a-f-]{36}$/i.test(reference)) return json({ received: true, ignored: true });

  const status = String(order.status || "").toLowerCase();
  const paid = status === "processed" && String(order.status_detail || "").toLowerCase() === "accredited";
  const payment = order.transactions?.payments?.[0] || {};
  if (paid) {
    await env.DB.prepare(
      "UPDATE orders SET status='paid', payment_id=?, updated_at=CURRENT_TIMESTAMP WHERE id=? AND status IN ('pending','error')"
    ).bind(payment.id ? String(payment.id) : null, reference).run();
  } else if (["canceled", "cancelled", "failed"].includes(status)) {
    await env.DB.prepare(
      "UPDATE orders SET status='cancelled', updated_at=CURRENT_TIMESTAMP WHERE id=? AND status IN ('pending','error')"
    ).bind(reference).run();
  }

  return json({ received: true });
}

export async function onRequestGet() {
  return json({ service: "ONE HIT Mercado Pago webhook", status: "ready" });
}
