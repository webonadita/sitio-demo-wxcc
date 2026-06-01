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
│   ├── worker.js           API alternativa (Cloudflare Workers) — opcional
│   └── wrangler.toml       Config de la alternativa Cloudflare
├── netlify/
│   └── functions/
│       └── api.js          ✅ API de escenarios para Netlify (la que se usa)
├── netlify.toml            Config de Netlify (publish + ruta /api/*)
└── docs/
    ├── 01-bases-de-conocimiento-IA.md   Info de cada negocio + Goals/Instructions para el AI Agent
    └── 02-guia-implementacion-integracion.md   Guía paso a paso (Netlify+GitHub + Webex CC + API)
```

## Inicio rápido (setup real: Netlify + GitHub)
1. **Sube el contenido** de esta carpeta a un repositorio de GitHub con `index.html` en la **raíz** (incluye `netlify.toml`).
2. En **Netlify** conecta ese repositorio: Build command **vacío**, Publish directory `.`.
3. **Edita `assets/config.js`** (commit en GitHub y Netlify redespliega solo): número de WhatsApp; pon `apiBaseUrl:"/api"` si vas a usar la API.
4. Apunta tu dominio `demowebex.toyigo.vip` por CNAME → ver `docs/02`, Parte 1.
5. Verifica la API en `https://demowebex.toyigo.vip/api/health` → ver `docs/02`, Parte 2.
6. Conecta Webex (canales + AI Agent + fulfillment) → `docs/02`, Partes 3–4.

> La API es **opcional** para un primer demo: sin ella, los formularios responden simulados y el AI Agent contesta desde su base de conocimiento.

## Para presentar un demo
- Abre la página del sector en tu dominio.
- El cliente conversa por el **botón de chat** o por **WhatsApp** (mismo número siempre).
- Para cambiar de sector, cambia el **AI Agent activo** o sus **Goal/Instructions** (texto listo en `docs/01`).

> Todos los negocios, datos, precios y contactos son **ficticios**, creados solo para demostración.
