const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store, no-cache, must-revalidate",
    "X-Content-Type-Options": "nosniff"
  }
});

function normalizePhone(value) {
  return String(value || "").replace(/[^0-9]/g, "");
}

function summarize(order) {
  let stored = [];
  try { stored = JSON.parse(order.items || "[]"); } catch {}
  const meta = stored.find(item => item && item._meta)?._meta || {};
  const shippingItem = stored.find(item => item && item.is_shipping);
  const products = stored
    .filter(item => item && !item._meta && !item.is_shipping)
    .map(item => ({
      name: String(item.name || item.title || "Producto ONE HIT").slice(0, 100),
      color: String(item.color || "—").slice(0, 30),
      size: String(item.size || "—").slice(0, 10),
      quantity: Math.max(1, Number(item.quantity) || 1),
      unit_price: Number(item.unit_price) || 0
    }));

  return {
    code: "1HIT-" + String(order.id).replace(/^1HIT-/i, "").slice(0, 8).toUpperCase(),
    status: order.status,
    total: Number(order.amount) || 0,
    products,
    shipping: {
      method: String(meta.shipping_label || shippingItem?.name || "Método no registrado").slice(0, 80),
      cost: Number(meta.shipping_cost ?? shippingItem?.unit_price ?? 0) || 0
    },
    date: order.created_at
  };
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: "El servicio de consulta no está disponible temporalmente." }, 503);

  let body;
  try { body = await request.json(); } catch { return json({ error: "Ingresa un número de celular válido." }, 400); }

  const phone = normalizePhone(body.phone);
  if (!/^9[0-9]{8}$/.test(phone)) {
    return json({ error: "Ingresa los 9 dígitos de tu celular." }, 400);
  }

  try {
    const result = await env.DB.prepare(`
      SELECT o.id, o.status, o.amount, o.items, o.created_at
      FROM orders AS o
      WHERE LOWER(o.status) IN ('paid', 'preparing', 'shipped', 'delivered')
        AND EXISTS (
          SELECT 1
          FROM json_each(o.items) AS entry
          WHERE json_type(entry.value, '$._meta') = 'object'
            AND json_extract(entry.value, '$._meta.phone') = ?
        )
      ORDER BY o.created_at DESC
      LIMIT 20
    `).bind(phone).all();

    const orders = (result.results || []).map(summarize);
    if (!orders.length) {
      return json({
        orders: [],
        message: "No encontramos compras pagadas asociadas a este número."
      });
    }

    return json({ orders });
  } catch (error) {
    console.error("ONE HIT order lookup failed", String(error));
    return json({ error: "No pudimos consultar tus pedidos. Inténtalo nuevamente." }, 503);
  }
}
