/* =========================================================================
   API de escenarios para la demo de Webex Contact Center
   Plataforma objetivo: Cloudflare Workers (plan gratuito: 100k req/día)
   También funciona en Vercel/Render con cambios mínimos (ver guía).

   Endpoints (todos aceptan y devuelven JSON):
     GET  /health                      -> {ok:true}
     POST /appointments                -> agendar / cancelar / consultar cita
     POST /cases                        -> abrir caso de soporte
     POST /cases/status                 -> consultar estado de un caso
     POST /orders                       -> agregar item / cotizar pedido / link de pago
     POST /catalog                      -> consultar catálogo y stock

   Persistencia: usa Workers KV si está enlazado (binding DEMO_KV);
   si no, usa memoria del isolate (suficiente para una demo en vivo).

   Seguridad de demo: opcional, define la variable de entorno API_TOKEN y
   envía el header  Authorization: Bearer <token>  desde Webex Connect.
   ========================================================================= */

const MEM = new Map(); // fallback en memoria

async function store(env, key, val) {
  if (env.DEMO_KV) await env.DEMO_KV.put(key, JSON.stringify(val), { expirationTtl: 86400 });
  else MEM.set(key, val);
}
async function load(env, key) {
  if (env.DEMO_KV) { const v = await env.DEMO_KV.get(key); return v ? JSON.parse(v) : null; }
  return MEM.get(key) || null;
}

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    },
  });

const id = (p) => p + "-" + Math.random().toString(36).slice(2, 7).toUpperCase();

// Catálogo de ejemplo (compartido por alimentos y ventas)
const CATALOG = {
  "Combo Burger Doble": { price: 28900, stock: 50, vertical: "alimentos" },
  "Bandeja Paisa": { price: 32000, stock: 40, vertical: "alimentos" },
  "Bowl Saludable": { price: 24500, stock: 35, vertical: "alimentos" },
  "Limonada de coco": { price: 9000, stock: 99, vertical: "alimentos" },
  "Audífonos Pro ANC": { price: 349000, stock: 12, vertical: "ventas" },
  "Smartwatch Fit 2": { price: 279000, stock: 8, vertical: "ventas" },
  "Teclado Mecánico RGB": { price: 189000, stock: 20, vertical: "ventas" },
  "Cargador GaN 65W": { price: 89000, stock: 30, vertical: "ventas" },
};
const cop = (n) => "COP $" + n.toLocaleString("es-CO");

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return json({});
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/$/, "");

    // Auth opcional
    if (env.API_TOKEN) {
      const auth = req.headers.get("Authorization") || "";
      if (auth !== `Bearer ${env.API_TOKEN}`) return json({ error: "unauthorized" }, 401);
    }

    if (path === "/health") return json({ ok: true, time: new Date().toISOString() });

    let body = {};
    if (req.method === "POST") { try { body = await req.json(); } catch (_) {} }

    /* ---------------- AGENDAMIENTO ---------------- */
    if (path === "/appointments") {
      const action = body.action || "create";
      if (action === "create") {
        const appt = {
          id: id("AGD"),
          vertical: body.vertical || "",
          nombre: body.nombre || "",
          date: body.fecha || "",
          time: body.hora || "",
          detalle: body.especialidad || body.tipo || body.programa || "",
          status: "confirmada",
        };
        await store(env, "appt:" + appt.id, appt);
        return json({ ...appt, message: `Cita ${appt.detalle} confirmada para ${appt.nombre}.` });
      }
      if (action === "cancel") {
        const appt = await load(env, "appt:" + body.id);
        if (!appt) return json({ error: "not_found", message: "No encontré esa reserva." }, 404);
        appt.status = "cancelada";
        await store(env, "appt:" + appt.id, appt);
        return json({ ...appt, message: `Reserva ${appt.id} cancelada.` });
      }
      if (action === "lookup") {
        const appt = await load(env, "appt:" + body.id);
        return appt ? json(appt) : json({ error: "not_found" }, 404);
      }
    }

    /* ---------------- SOPORTE / CASOS ---------------- */
    if (path === "/cases") {
      const c = {
        id: id("SOP"),
        cliente: body.cliente || "",
        detalle: body.detalle || "",
        status: "abierto",
        lastNote: "Caso recibido. Un técnico lo revisará en menos de 4 horas.",
        created: new Date().toISOString(),
      };
      await store(env, "case:" + c.id, c);
      return json({ ...c, message: `Caso ${c.id} creado correctamente.` });
    }
    if (path === "/cases/status") {
      const c = await load(env, "case:" + (body.id || ""));
      if (!c) {
        // respuesta simulada determinista para demos
        return json({ id: body.id || "SOP-XXXXX", status: "en progreso",
          lastNote: "Técnico asignado. Visita programada para mañana 9:00 a.m." });
      }
      return json(c);
    }

    /* ---------------- COMPRA / PEDIDO ---------------- */
    if (path === "/catalog") {
      const v = body.vertical;
      const items = Object.entries(CATALOG)
        .filter(([_, x]) => !v || x.vertical === v)
        .map(([name, x]) => ({ name, price: cop(x.price), stock: x.stock }));
      return json({ items });
    }
    if (path === "/orders") {
      const action = body.action || "add";
      const cartKey = "cart:" + (body.session || "demo");
      let cart = (await load(env, cartKey)) || { items: [], total: 0 };

      if (action === "add") {
        const it = CATALOG[body.item];
        if (!it) return json({ error: "not_found", message: "Producto no encontrado." }, 404);
        cart.items.push({ name: body.item, price: it.price });
        cart.total = cart.items.reduce((s, i) => s + i.price, 0);
        await store(env, cartKey, cart);
        return json({ message: `"${body.item}" agregado.`, total: cop(cart.total), count: cart.items.length });
      }
      if (action === "checkout") {
        // PCI: NO se procesan tarjetas aquí. Se devuelve un enlace de pago externo.
        const orderId = id("ORD");
        const payLink = `https://pay.demo/checkout/${orderId}`; // reemplaza por tu pasarela
        await store(env, "order:" + orderId, { ...cart, id: orderId, status: "pendiente_pago" });
        return json({ id: orderId, total: cop(cart.total), payLink,
          message: `Pedido ${orderId} listo. Paga de forma segura aquí: ${payLink}` });
      }
    }

    return json({ error: "not_found", path }, 404);
  },
};
