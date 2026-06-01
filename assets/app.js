/* =========================================================================
   app.js — lógica compartida del sitio demo
   - Construye los enlaces de WhatsApp (wa.me) por vertical
   - Inyecta el snippet de Webex Web Chat (o muestra placeholder)
   - Conecta los widgets de escenario (agendamiento / soporte / compra)
     con la API de fulfillment, con fallback a datos simulados.
   ========================================================================= */
(function () {
  const cfg = window.DEMO_CONFIG || {};
  const vertical = document.body.getAttribute("data-vertical") || "hub";

  /* ---------- WhatsApp ---------- */
  function waLink() {
    const num = (cfg.whatsappNumber || "").replace(/\D/g, "");
    const msg = encodeURIComponent((cfg.waMessages && cfg.waMessages[vertical]) || "Hola");
    return `https://wa.me/${num}?text=${msg}`;
  }
  document.querySelectorAll("[data-wa]").forEach(a => { a.href = waLink(); a.target = "_blank"; });

  /* ---------- Webex Web Chat ---------- */
  // Si pegaste el snippet en config.js, lo inyectamos al final del body.
  if (cfg.webexChatSnippet && cfg.webexChatSnippet.trim()) {
    const tmp = document.createElement("div");
    tmp.innerHTML = cfg.webexChatSnippet;
    Array.from(tmp.childNodes).forEach(node => {
      if (node.tagName === "SCRIPT") {
        const s = document.createElement("script");
        for (const att of node.attributes) s.setAttribute(att.name, att.value);
        s.text = node.text;
        document.body.appendChild(s);
      } else {
        document.body.appendChild(node);
      }
    });
    // Si Webex ya pinta su propio botón, ocultamos el simulado.
    const fab = document.querySelector(".chat-fab");
    if (fab) fab.style.display = "none";
  } else {
    // Placeholder: botón de chat simulado para guiones de demo sin Webex aún.
    const fab = document.querySelector(".chat-fab");
    if (fab) fab.addEventListener("click", () => {
      alert("🔵 Aquí abriría el Web Chat de Webex Contact Center.\n\n" +
            "Pega el snippet del asset de Live Chat en assets/config.js " +
            "(campo webexChatSnippet) para activarlo.");
    });
  }

  /* ---------- Helper API ---------- */
  async function apiCall(path, payload) {
    if (!cfg.apiBaseUrl) return null; // sin backend -> usar simulación
    try {
      const r = await fetch(cfg.apiBaseUrl.replace(/\/$/, "") + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      return await r.json();
    } catch (e) { return { error: true, message: String(e) }; }
  }

  function out(el, text) { if (el) el.textContent = text; }

  /* ---------- Escenario: AGENDAMIENTO (hotel, salud, educacion) ---------- */
  const bookForm = document.querySelector("[data-scenario='book']");
  if (bookForm) {
    bookForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const o = bookForm.querySelector(".demo-out");
      const data = Object.fromEntries(new FormData(bookForm).entries());
      out(o, "Procesando solicitud…");
      const res = await apiCall("/appointments", { action: "create", vertical, ...data });
      if (res && !res.error) {
        out(o, `✅ ${res.message}\nID de reserva: ${res.id}\nFecha: ${res.date} ${res.time}`);
      } else {
        const id = "AGD-" + Math.random().toString(36).slice(2, 7).toUpperCase();
        out(o, `✅ (simulado) Reserva confirmada.\nID: ${id}\n${data.fecha || ""} ${data.hora || ""}\n` +
                `→ Conecta apiBaseUrl para usar el backend real.`);
      }
    });
  }

  /* ---------- Escenario: SOPORTE / CASOS (servicios) ---------- */
  const caseForm = document.querySelector("[data-scenario='case']");
  if (caseForm) {
    caseForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const o = caseForm.querySelector(".demo-out");
      const data = Object.fromEntries(new FormData(caseForm).entries());
      const mode = data.modo || "open";
      out(o, "Procesando…");
      if (mode === "status") {
        const res = await apiCall("/cases/status", { id: data.caso });
        if (res && !res.error) out(o, `📋 Caso ${res.id}\nEstado: ${res.status}\nÚltima nota: ${res.lastNote}`);
        else out(o, `📋 (simulado) Caso ${data.caso || "—"}\nEstado: En progreso\nTécnico asignado, visita programada.`);
      } else {
        const res = await apiCall("/cases", { action: "open", ...data });
        if (res && !res.error) out(o, `✅ ${res.message}\nTicket: ${res.id}`);
        else {
          const id = "SOP-" + Math.random().toString(36).slice(2, 7).toUpperCase();
          out(o, `✅ (simulado) Caso creado.\nTicket: ${id}\nGuárdalo para hacer seguimiento.`);
        }
      }
    });
  }

  /* ---------- Escenario: COMPRA (alimentos, ventas) ---------- */
  document.querySelectorAll("[data-buy]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const name = btn.getAttribute("data-name");
      const price = btn.getAttribute("data-price");
      const o = document.querySelector(".demo-out[data-cart]");
      out(o, "Agregando al carrito…");
      const res = await apiCall("/orders", { action: "add", item: name, price });
      if (res && !res.error) out(o, `🛒 ${res.message}\nTotal: ${res.total}`);
      else out(o, `🛒 (simulado) "${name}" agregado — ${price}\n` +
                  `El pago real se gestiona por enlace externo (PCI). Ver guía.`);
    });
  });

})();
