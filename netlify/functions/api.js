/* =========================================================================
   API de escenarios para la demo de Webex Contact Center — versión Netlify
   Ruta pública una vez desplegada:
     https://demowebex.toyigo.vip/.netlify/functions/api/<endpoint>
   o con el redirect incluido (netlify.toml):
     https://demowebex.toyigo.vip/api/<endpoint>

   Endpoints (POST con JSON, salvo /health):
     GET  /api/health
     POST /api/appointments      crear / cancelar / consultar cita
     POST /api/cases             abrir caso de soporte
     POST /api/cases/status      consultar estado de un caso
     POST /api/orders            agregar item / checkout (enlace de pago)
     POST /api/catalog           consultar catálogo

   Nota: Netlify Functions no tiene almacenamiento permanente incluido. Para
   un demo en vivo, los datos viven en memoria mientras la función está
   "caliente" (suficiente para una conversación). Si necesitas persistencia
   real entre días, usa Netlify Blobs o una base externa (ver guía).
   ========================================================================= */

const MEM = new Map();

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
const id = (p) => p + "-" + Math.random().toString(36).slice(2, 7).toUpperCase();

const CORS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};
const reply = (obj, statusCode = 200) => ({ statusCode, headers: CORS, body: JSON.stringify(obj) });

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") return reply({});

  // Token opcional: define API_TOKEN en Netlify → Site settings → Environment variables
  const TOKEN = process.env.API_TOKEN;
  if (TOKEN) {
    const auth = event.headers.authorization || event.headers.Authorization || "";
    if (auth !== `Bearer ${TOKEN}`) return reply({ error: "unauthorized" }, 401);
  }

  // path = lo que viene después de /api  (gracias al redirect del netlify.toml)
  const raw = event.path || "";
  const path = raw.replace(/^.*\/api/, "").replace(/\/$/, "") || "/";

  if (path === "/health" || path === "/") return reply({ ok: true, time: new Date().toISOString() });

  let body = {};
  if (event.body) { try { body = JSON.parse(event.body); } catch (_) {} }

  /* ---------- AGENDAMIENTO ---------- */
  if (path === "/appointments") {
    const action = body.action || "create";
    if (action === "create") {
      const appt = {
        id: id("AGD"), vertical: body.vertical || "", nombre: body.nombre || "",
        date: body.fecha || "", time: body.hora || "",
        detalle: body.especialidad || body.tipo || body.programa || "", status: "confirmada",
      };
      MEM.set("appt:" + appt.id, appt);
      return reply({ ...appt, message: `Cita ${appt.detalle} confirmada para ${appt.nombre}.` });
    }
    if (action === "cancel") {
      const appt = MEM.get("appt:" + body.id);
      if (!appt) return reply({ error: "not_found", message: "No encontré esa reserva." }, 404);
      appt.status = "cancelada"; MEM.set("appt:" + appt.id, appt);
      return reply({ ...appt, message: `Reserva ${appt.id} cancelada.` });
    }
    if (action === "lookup") {
      const appt = MEM.get("appt:" + body.id);
      return appt ? reply(appt) : reply({ error: "not_found" }, 404);
    }
  }

  /* ---------- SOPORTE / CASOS ---------- */
  if (path === "/cases") {
    const c = {
      id: id("SOP"), cliente: body.cliente || "", detalle: body.detalle || "",
      status: "abierto", lastNote: "Caso recibido. Un técnico lo revisará en menos de 4 horas.",
      created: new Date().toISOString(),
    };
    MEM.set("case:" + c.id, c);
    return reply({ ...c, message: `Caso ${c.id} creado correctamente.` });
  }
  if (path === "/cases/status") {
    const c = MEM.get("case:" + (body.id || ""));
    if (!c) return reply({ id: body.id || "SOP-XXXXX", status: "en progreso",
      lastNote: "Técnico asignado. Visita programada para mañana 9:00 a.m." });
    return reply(c);
  }

  /* ---------- COMPRA / PEDIDO ---------- */
  if (path === "/catalog") {
    const v = body.vertical;
    const items = Object.entries(CATALOG).filter(([_, x]) => !v || x.vertical === v)
      .map(([name, x]) => ({ name, price: cop(x.price), stock: x.stock }));
    return reply({ items });
  }
  if (path === "/orders") {
    const action = body.action || "add";
    const cartKey = "cart:" + (body.session || "demo");
    let cart = MEM.get(cartKey) || { items: [], total: 0 };
    if (action === "add") {
      const it = CATALOG[body.item];
      if (!it) return reply({ error: "not_found", message: "Producto no encontrado." }, 404);
      cart.items.push({ name: body.item, price: it.price });
      cart.total = cart.items.reduce((s, i) => s + i.price, 0);
      MEM.set(cartKey, cart);
      return reply({ message: `"${body.item}" agregado.`, total: cop(cart.total), count: cart.items.length });
    }
    if (action === "checkout") {
      const orderId = id("ORD");
      const payLink = `https://pay.demo/checkout/${orderId}`; // reemplaza por tu pasarela sandbox
      MEM.set("order:" + orderId, { ...cart, id: orderId, status: "pendiente_pago" });
      return reply({ id: orderId, total: cop(cart.total), payLink,
        message: `Pedido ${orderId} listo. Paga de forma segura aquí: ${payLink}` });
    }
  }

  return reply({ error: "not_found", path }, 404);
};
