# Suite Demo · Webex Contact Center

Seis sitios web ficticios (hotelería, salud, alimentos, ventas, educación, servicios) listos para demostrar **Webex Contact Center** con **Web Chat**, **WhatsApp** y **AI Agent**. Incluye la API de los escenarios (agendamiento, soporte, compra) y las guías de publicación e integración.

## Contenido del paquete
```
sitio-demo-wxcc/
├── index.html              Hub que enlaza las 6 verticales
├── hotel.html              Hotel Miramar Boutique     → agendamiento (reservar/cancelar)
├── salud.html              Clínica Vida Sana          → agendamiento de citas
├── alimentos.html          Sazón Express              → compra/pedido
├── ventas.html             TecnoMarket                → catálogo y compra
├── educacion.html          Instituto Aprende+         → asesoría/inscripción
├── servicios.html          ConectaTel                 → soporte/casos (abrir/seguimiento)
├── assets/
│   ├── styles.css          Sistema de diseño (tema por vertical)
│   ├── config.js           ⚙️ ÚNICO archivo que editas: WhatsApp, API, snippet de chat
│   └── app.js              Lógica de canales y widgets de escenario
├── api/
│   ├── worker.js           API de escenarios (Cloudflare Workers, gratis)
│   └── wrangler.toml       Configuración de despliegue
└── docs/
    ├── 01-bases-de-conocimiento-IA.md   Info de cada negocio + Goals/Instructions para el AI Agent
    └── 02-guia-implementacion-integracion.md   Guía paso a paso (hosting + Webex CC + API/webhooks)
```

## Inicio rápido (3 pasos)
1. **Edita `assets/config.js`**: tu número de WhatsApp, la URL de la API y (luego) el snippet del Web Chat.
2. **Publica el sitio** en Cloudflare Pages / Netlify / GitHub Pages con tu dominio → ver `docs/02`, Parte 1.
3. **Despliega la API** con Wrangler y conecta Webex (canales + AI Agent + fulfillment) → `docs/02`, Partes 2–4.

## Para presentar un demo
- Abre la página del sector en tu dominio.
- El cliente conversa por el **botón de chat** o por **WhatsApp** (mismo número siempre).
- Para cambiar de sector, cambia el **AI Agent activo** o sus **Goal/Instructions** (texto listo en `docs/01`).

> Todos los negocios, datos, precios y contactos son **ficticios**, creados solo para demostración.
