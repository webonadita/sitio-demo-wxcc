# Guía de implementación e integración con Webex Contact Center
### Suite Demo · publicación del sitio, API de escenarios y configuración de Webex CC

Esta guía te lleva de cero a un demo funcional con **Web Chat**, **WhatsApp** y **AI Agent** sobre los seis sitios ficticios. Está dividida en cinco partes:

1. Publicar el **sitio web** (hosting gratuito + tu dominio)
2. Publicar la **API de escenarios** (Cloudflare Workers, gratis)
3. Configurar **Webex Contact Center**: canales (Web Chat + WhatsApp)
4. Configurar el **AI Agent** y el **fulfillment vía API/webhooks**
5. Operación del demo, costos, checklist y solución de problemas

> Requisitos previos: un tenant de **Webex Contact Center** con acceso de administrador a **Control Hub**, acceso a **Webex AI Agent Studio** y **Webex Connect/Engage** (se aprovisionan automáticamente al habilitar canales digitales), tu **número de pruebas de WhatsApp**, una cuenta gratuita de **Cloudflare** (o Netlify/Vercel) y tu **dominio**.

---

## PARTE 1 — Publicar el sitio web

El sitio es **estático** (HTML/CSS/JS), así que el hosting es gratis. Tienes tres buenas opciones; elige una.

### Opción A (recomendada) — Cloudflare Pages
1. Crea cuenta en https://dash.cloudflare.com (gratis).
2. **Workers & Pages → Create → Pages → Upload assets**.
3. Arrastra la carpeta `sitio-demo-wxcc` (sin la subcarpeta `api/` ni `docs/`, opcional). Publica.
4. Obtienes una URL `https://tu-proyecto.pages.dev`.
5. **Dominio propio:** en el proyecto → **Custom domains → Set up a domain** → escribe tu dominio o subdominio (ej. `demo.tudominio.com`). Si tu DNS ya está en Cloudflare, se configura solo; si no, agrega el registro CNAME que te indique.

### Opción B — Netlify
1. https://app.netlify.com → **Add new site → Deploy manually** → arrastra la carpeta.
2. **Domain settings → Add a custom domain** y sigue los pasos de DNS (CNAME a `tu-sitio.netlify.app`).

### Opción C — GitHub Pages
1. Sube la carpeta a un repositorio.
2. **Settings → Pages → Source: Deploy from branch** (rama `main`, carpeta `/root`).
3. Para dominio propio: agrega el dominio en **Pages → Custom domain** y crea el CNAME en tu DNS.

> **Importante para el Web Chat:** Webex exige incluir tu dominio en una **lista de permitidos (allowlist)**. Por eso conviene publicar primero el sitio en tu dominio y luego registrar ese dominio en Webex Engage (Parte 3).

### Configurar el sitio (un solo archivo)
Edita **`assets/config.js`** y completa:
- `whatsappNumber`: tu número de pruebas en formato internacional sin `+` ni espacios (ej. `573001234567`).
- `apiBaseUrl`: la URL de tu Worker (Parte 2). Déjalo en `""` si aún no la tienes (los widgets funcionan en modo simulado).
- `webexChatSnippet`: el `<script>` del Web Chat que generarás en la Parte 3.

Vuelve a subir la carpeta tras cada cambio (o conéctala a Git para despliegue automático).

---

## PARTE 2 — Publicar la API de escenarios (gratis)

La API (`api/worker.js`) responde las acciones de **agendamiento, soporte y compra**. La usan tanto los widgets del sitio como el **fulfillment** del AI Agent.

### Despliegue en Cloudflare Workers
```bash
# 1. Instala Wrangler (CLI de Cloudflare)
npm install -g wrangler

# 2. Inicia sesión
wrangler login

# 3. Desde la carpeta api/
cd sitio-demo-wxcc/api
wrangler deploy
```
Obtendrás una URL como `https://demo-wxcc-api.tu-subdominio.workers.dev`. Pruébala:
```bash
curl https://demo-wxcc-api.tu-subdominio.workers.dev/health
# -> {"ok":true,...}
```
Copia esa URL base a `assets/config.js` (`apiBaseUrl`) y a los flujos de fulfillment (Parte 4).

### Persistencia (opcional pero recomendada)
Para que las citas/casos sobrevivan entre peticiones:
```bash
wrangler kv namespace create DEMO_KV
```
Pega el `id` devuelto en `wrangler.toml` (sección comentada) y vuelve a `wrangler deploy`.

### Seguridad de la API (opcional)
En `wrangler.toml` define `API_TOKEN`. Entonces Webex Connect debe enviar el header `Authorization: Bearer <token>` en el nodo HTTP.

> **Alternativas gratuitas/económicas:** el mismo código corre en **Vercel** (función Edge), **Render**, **Deno Deploy** o **Glitch**. Si prefieres **no programar**, puedes simular el backend con **Google Sheets + Apps Script** (publicas un Web App que recibe POST y escribe en la hoja) o con **Airtable/Make/Zapier** (webhooks). Para el demo, incluso puedes dejar el AI Agent respondiendo solo desde la *knowledge base* sin fulfillment real.

---

## PARTE 3 — Configurar canales en Webex Contact Center

### 3.0 Aprovisionar canales digitales
En **Control Hub**, habilita los canales digitales de tu tenant de Contact Center. Webex aprovisiona automáticamente **Webex Engage** y **Webex Connect**, donde configurarás los *assets* de canal. (Referencia: "Set up digital channels in Webex Contact Center".)

### 3.1 Web Chat (Live Chat)
1. Entra a **Webex Connect → Assets → Apps → Configure New App → Mobile/Web**.
2. Dale un nombre (ej. `LiveChat-Demo`) y **activa la sección Live Chat**.
3. Marca **"Use Secured Port"** (obligatorio para la integración con Webex Contact Center). **No** marques "Enable payload encryption".
4. **Guarda**. Se habilita el botón **"Register to Webex Contact Center"**; haz clic para registrar el asset.
5. El diseño del widget se hace en **Webex Engage** (apariencia, logo, textos, color). 
6. **Allowlist del dominio:** en Webex Engage agrega la URL de tu sitio a la lista de permitidos. Al escribirla, **quita el `https://`** (pega solo `demo.tudominio.com`).
7. Webex Engage te entrega el **bloque `<script>`** del widget. Cópialo.
8. Pega ese snippet en **`assets/config.js`** (`webexChatSnippet`). El sitio lo inyecta automáticamente al final del `<body>`, que es donde Webex recomienda colocarlo para que aparezca el botón de chat.

> Resultado: el botón de chat de Webex aparece en todas las páginas; el botón simulado se oculta solo.

### 3.2 WhatsApp (un solo número de pruebas)
1. En **Webex Connect**, configura el asset de **WhatsApp** mediante **Embedded Sign-Up** (método recomendado; el onboarding manual está en retiro).
2. Asocia el número a la **service** de Webex Connect que usarás para los flujos de Contact Center y haz **Register** del asset.
3. En el **portal de Webex Contact Center** realiza el **entry point mapping** del número (igual que en Web Chat).
4. **Enlace de difusión del demo:** el botón de WhatsApp del sitio usa `https://wa.me/<numero>?text=...`. Como solo cambiarás las **instrucciones del AI Agent** por demo, el número y el enlace permanecen iguales; lo único que cambia es el agente que atiende del otro lado.

> **Límites relevantes para el demo:** con un número de pruebas funcionan bien las conversaciones **iniciadas por el cliente** (ventana de 24 h). Las **plantillas de WhatsApp** no están soportadas en los tenants de Connect integrados con Webex Contact Center, aunque la opción aparezca en el compositor. Para el demo, inicia tú la conversación desde el teléfono escaneando el enlace `wa.me`.

### 3.3 Punto de entrada y cola
En el portal de Webex Contact Center crea (o reutiliza) un **Entry Point** por canal y una **Queue** para el handover a humano. El flujo de Connect (Parte 4) enruta al AI Agent y, si hace falta, a la cola.

---

## PARTE 4 — AI Agent + fulfillment vía API/webhooks

Aquí está el corazón del demo. El flujo es: **canal (Web Chat/WhatsApp) → flujo de Webex Connect → nodo AI Agent → (cuando ejecuta una acción) → flujo de fulfillment → nodo HTTP → tu API**.

### 4.1 Crear la base de conocimiento
1. **Webex AI Agent Studio → Knowledge**.
2. Crea una *Knowledge base* por negocio y sube su **ficha** (del documento `01-bases-de-conocimiento-IA.md`) como documento/FAQ. No subas datos sensibles.

### 4.2 Crear el AI Agent autónomo
1. **AI Agent Studio → Create agent → Autonomous**. (También puedes **importar una plantilla**: existe la plantilla **"Doctor's Appointment"** para agendamiento y **"Track Package"** para seguimiento, ideales como punto de partida.)
2. Elige el **AI engine** (ej. *Webex AI Pro 1.0*, con soporte multilenguaje) y el idioma **Español**.
3. Pega el **Goal**, las **Instructions** y el **Welcome message** del negocio (del documento de bases de conocimiento).
4. **Vincula la Knowledge base** del paso 4.1.

### 4.3 Definir Actions y Slots
Por cada acción del negocio (ver el documento de bases):
1. **Actions → Add action** (ej. `crearReserva`, `abrirCaso`, `agregarItem`).
2. Define los **slots** (datos que el agente debe pedir antes de ejecutar), p. ej. `nombre`, `fecha`, `hora`.
3. Asocia la acción a un **fulfillment flow** (paso 4.4).

> Los tres bloques de un agente autónomo son: **Action** (tarea), **Slot/entity** (dato a recolectar) y **Fulfillment** (conexión con sistemas externos).

### 4.4 Crear los fulfillment flows en Webex Connect
1. **Webex Connect → Services → (tu service) → Create Flow**. Nombre, ej. `ff-crear-reserva`.
2. Como **Start node** selecciona **AI Agent**. El evento se autocompleta: *"Trigger from AI Agent to initiate flow"*.
3. La ventana de configuración muestra un **endpoint URL** que el AI Agent Studio usa para disparar el flujo. Esta URL está **protegida por autenticación Webex CI** (no necesitas exponer nada público para esto).
4. En **Provide sample JSON** pega un ejemplo del payload que enviará la acción (los slots), y pulsa **Parse** para obtener las variables de salida.
5. Agrega un nodo **HTTP** que llame a **tu API** (Parte 2):
   - **Método:** `POST`
   - **URL:** `https://demo-wxcc-api.tu-subdominio.workers.dev/appointments` (o `/cases`, `/orders`, etc.)
   - **Headers:** `Content-Type: application/json` (y `Authorization: Bearer <token>` si activaste `API_TOKEN`).
   - **Body:** arma el JSON con las variables de los slots, p. ej.:
     ```json
     { "action": "create", "vertical": "hotel",
       "nombre": "{{nombre}}", "fecha": "{{fecha}}", "hora": "{{hora}}", "tipo": "{{tipo}}" }
     ```
   - Importa una **respuesta de ejemplo** para parsear `id`, `message`, etc.
6. Usa un nodo **Evaluate** para formar el mensaje de respuesta que devolverá el agente (p. ej. tomar `message` e `id`).
7. Configura el **flow outcome** para devolver ese payload al AI Agent. Al terminar, el agente continúa la conversación con esos datos.
8. En **AI Agent Studio**, en la acción correspondiente, **selecciona este flujo** como fulfillment (eligiendo el *service* y el *flow*).

**Límites a tener en cuenta:** los flujos de fulfillment del AI Agent tienen un tope de ejecución de **5 minutos**; el nodo AI Agent tiene un límite por defecto de **240 transacciones/minuto** por tenant (ampliable con tu account manager).

**Mapa acción → endpoint (resumen):**
| Acción | Método/Endpoint | Body principal |
|---|---|---|
| Agendar (hotel/salud/educación) | `POST /appointments` | `{action:"create", vertical, nombre, fecha, hora, ...}` |
| Cancelar cita/reserva | `POST /appointments` | `{action:"cancel", id}` |
| Abrir caso (servicios) | `POST /cases` | `{action:"open", cliente, detalle}` |
| Estado de caso | `POST /cases/status` | `{id}` |
| Ver catálogo | `POST /catalog` | `{vertical}` |
| Agregar al carrito | `POST /orders` | `{action:"add", item}` |
| Checkout / enlace de pago | `POST /orders` | `{action:"checkout"}` |

### 4.5 Desplegar el agente sobre los canales (flujo de Connect)
1. **Webex Connect → Create Flow** para el canal (o importa la plantilla de Web Chat/WhatsApp del flow builder).
2. Start node = el canal (Live Chat o WhatsApp).
3. Agrega el nodo **AI Agent** (método **Process Message**): elige *Autonomous* y el agente del negocio. Activa multiturno.
4. Agrega un nodo **Queue/Task** para el **handover a humano** cuando el agente lo solicite.
5. Publica el flujo y **mapéalo al Entry Point** del canal en el portal de Contact Center.

### 4.6 Sobre "webhooks"
- **Entrante (canal → Webex):** los mensajes de WhatsApp/Web Chat llegan a Webex Connect a través de la integración del canal; **no necesitas configurar webhooks manuales** para esto.
- **Saliente (Webex → tu sistema):** el mecanismo de integración con tus APIs es el **nodo HTTP dentro del flujo de fulfillment** (lo que configuraste en 4.4). Funciona como un webhook saliente hacia tu Worker.
- Si tu backend necesitara **notificar** a Webex de forma asíncrona (p. ej. "caso resuelto"), usa las **APIs salientes/de mensajería de Webex Connect** dentro de otro flujo. Para este demo no es necesario.

### 4.7 Pagos y PCI (importante para el escenario de compra)
El AI Agent autónomo **no debe procesar tarjetas**: por cumplimiento PCI, el fulfillment no soporta datos de tarjeta. El patrón correcto (y el que implementa la API) es **generar un enlace de pago externo** (`payLink`) hacia tu pasarela (Wompi, Mercado Pago, Stripe, PayU, etc.) y enviarlo por el chat. Para el demo basta el enlace ficticio que devuelve la API; reemplázalo por el de una pasarela en modo sandbox si quieres mostrar el pago real.

---

## PARTE 5 — Operar el demo, costos, checklist

### Cambiar de demo (lo único que cambias)
Como pediste, **el sitio y el número de WhatsApp no cambian**. Para pasar de un sector a otro:
- **Opción rápida:** ten **un AI Agent por negocio** ya creado y cambia **cuál está mapeado** al Entry Point del canal antes de cada demo.
- **Opción "una sola IA":** mantén un agente y **reemplaza su Goal/Instructions + Knowledge base** por los del negocio que vas a mostrar (cópialos del documento de bases de conocimiento). Tarda 1–2 minutos.
- Abre la página del sector correspondiente del sitio para dar contexto visual mientras conversas por chat/WhatsApp.

### Costos (estimado)
| Componente | Servicio | Costo |
|---|---|---|
| Sitio web | Cloudflare Pages / Netlify / GitHub Pages | **Gratis** |
| API de escenarios | Cloudflare Workers (100k req/día) | **Gratis** |
| Dominio | El que ya tienes | Ya pagado |
| Pasarela de pago (opcional) | Sandbox | Gratis en pruebas |
| Webex Contact Center + AI Agent | Tu suscripción Cisco | Según tu licencia |

### Checklist de puesta en marcha
- [ ] Sitio publicado en tu dominio (Parte 1)
- [ ] `config.js` con número de WhatsApp y `apiBaseUrl`
- [ ] API desplegada y `/health` responde (Parte 2)
- [ ] Canales digitales aprovisionados en Control Hub (3.0)
- [ ] Asset de Live Chat creado y **dominio en allowlist**; snippet pegado en `config.js` (3.1)
- [ ] Asset de WhatsApp registrado y mapeado al Entry Point (3.2)
- [ ] Knowledge base subida por negocio (4.1)
- [ ] AI Agent autónomo con Goal/Instructions/Welcome (4.2–4.3)
- [ ] Fulfillment flows creados y mapeados a las acciones (4.4)
- [ ] Flujo de canal con nodo AI Agent publicado y mapeado (4.5)
- [ ] Prueba de punta a punta por Web Chat y por WhatsApp

### Solución de problemas
- **El botón de chat no aparece:** verifica que el dominio esté en la allowlist de Webex Engage (sin `https://`) y que el snippet esté en `config.js`.
- **WhatsApp no responde:** confirma el entry point mapping en el portal de Contact Center y que iniciaste tú la conversación (ventana de 24 h).
- **La acción no ejecuta nada:** revisa el nodo HTTP del fulfillment (URL, método POST, body JSON) y el `flow outcome`. Prueba el endpoint con `curl` por separado.
- **CORS al probar el sitio:** la API ya envía `Access-Control-Allow-Origin: *`. Si usas otro backend, habilítalo.
- **Las citas "se pierden":** habilita Workers KV (Parte 2) para persistencia.

### Herramientas útiles
- **Pruebas de API:** `curl`, Postman, Hoppscotch.
- **Pasarelas de pago LATAM (sandbox):** Wompi, Mercado Pago, PayU, Stripe.
- **No-code para fulfillment alternativo:** Make, Zapier, Google Apps Script, Airtable.
- **Plantillas de Cisco:** importa "Doctor's Appointment" y "Track Package" en AI Agent Studio como referencia; Cisco también publica *API samples* de Webex Contact Center para los mocks de fulfillment.

---

## Fuentes (documentación oficial)
- Set up digital channels in Webex Contact Center — help.webex.com/en-us/article/n954r0k
- Manage Web Chat Assets — help.webex.com/en-us/article/fgab23
- Live Chat asset (Webex Connect) — help.webexconnect.io/docs/livechat-asset-creation-wxcc
- WhatsApp asset (Webex Connect) — help.webexconnect.io/docs/wxcc-whatsapp-asset-creation
- Webex AI Agent Studio Administration guide — help.webex.com/en-us/article/ncs9r37
- Use AI agent templates — help.webex.com/en-us/article/n8mo4c
- Configure Fulfillment Flows for AI Agent Actions — help.webexconnect.io/docs/configure-fulfilment-flows-for-ai-agent-actions
- AI Agent node — help.webexconnect.io/docs/ai-agent-node
- Use AI agents for customer interactions — help.webex.com/en-us/article/s0qro1

> Las pantallas y nombres exactos de menús pueden variar según la versión de tu tenant. Si algo no coincide, busca el artículo por su título en help.webex.com / help.webexconnect.io.
