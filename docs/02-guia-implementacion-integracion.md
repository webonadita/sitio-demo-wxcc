# Guía de implementación e integración con Webex Contact Center
### Suite Demo · publicación del sitio, API de escenarios y configuración de Webex CC

Esta guía te lleva de cero a un demo funcional con **Web Chat**, **WhatsApp** y **AI Agent** sobre los seis sitios ficticios. Está dividida en cinco partes:

1. Publicar el **sitio web** (Netlify conectado a GitHub + tu dominio)
2. Publicar la **API de escenarios** (Netlify Functions, en el mismo sitio)
3. Configurar **Webex Contact Center**: canales (Web Chat + WhatsApp)
4. Configurar el **AI Agent** y el **fulfillment vía API/webhooks**
5. Operación del demo, costos, checklist y solución de problemas

> **Setup de referencia de esta guía:** sitio publicado en **Netlify** conectado a un repositorio de **GitHub**, con dominio **`demowebex.toyigo.vip`**. Si usas otro dominio, sustitúyelo en todos los ejemplos.

> Requisitos previos: un tenant de **Webex Contact Center** con acceso de administrador a **Control Hub**, acceso a **Webex AI Agent Studio** y **Webex Connect/Engage** (se aprovisionan automáticamente al habilitar canales digitales), tu **número de pruebas de WhatsApp**, una cuenta de **Netlify** y una de **GitHub** (ambas gratuitas) y tu **dominio**.

---

## PARTE 1 — Publicar el sitio web (Netlify + GitHub)

El sitio es **estático** (HTML/CSS/JS). Ya lo tienes publicado en Netlify tomando el repositorio de GitHub; esta parte documenta esa configuración y cómo mantenerla.

### 1.1 Estructura del repositorio
Sube al repositorio el **contenido** de `sitio-demo-wxcc` de modo que `index.html` quede en la **raíz** del repo (no dentro de una subcarpeta). El repo debe verse así:
```
index.html  hotel.html  salud.html  ...  netlify.toml
assets/     netlify/functions/api.js   docs/   api/ (Cloudflare, ya no se usa)
```
> Incluye el archivo **`netlify.toml`** (viene en el paquete): le dice a Netlify que NO compile, qué carpeta publicar y cómo exponer la API en `/api/*`.

### 1.2 Conexión Netlify ↔ GitHub
En Netlify, tu sitio → **Site configuration → Build & deploy**:
- **Build command:** vacío (el sitio no se compila).
- **Publish directory:** `.` si `index.html` está en la raíz del repo. Si quedó dentro de una subcarpeta (p. ej. `sitio-demo-wxcc`), pon esa carpeta aquí.
- **Functions directory:** `netlify/functions` (el `netlify.toml` ya lo define).

Con el repo conectado, **cada vez que hagas un cambio en GitHub el sitio se actualiza solo** (no más arrastrar carpetas). Para editar desde el navegador: abre el archivo en GitHub → ícono del lápiz ✏️ → **Commit changes**.

### 1.3 Dominio propio (`demowebex.toyigo.vip`)
En Netlify → **Domain management → Add a domain** → escribe `demowebex.toyigo.vip`. Como es un **subdominio**, en tu DNS (GoDaddy) creas un registro:
- **Tipo:** CNAME · **Host/Nombre:** `demowebex` · **Apunta a:** tu URL de Netlify (`tu-sitio.netlify.app`, sin `https://`).

Netlify activa el **HTTPS** automáticamente al propagar el DNS (minutos a un par de horas).

> Si Netlify te pide primero un registro **TXT de verificación de propiedad**, créalo en GoDaddy con el Host y Value exactos que te muestre, verifica, y luego deja el CNAME. La "@" en GoDaddy significa "dominio raíz"; para un subdominio NO se usa "@", se usa el nombre del subdominio (`demowebex`).

### 1.4 Configurar el sitio (un solo archivo)
Edita **`assets/config.js`** en el repo y haz commit:
- `whatsappNumber`: tu número de pruebas en formato internacional sin `+` ni espacios (ej. `573001234567`).
- `apiBaseUrl`: déjalo en `""` por ahora (modo simulado). En la Parte 2 lo pondrás como `"/api"`.
- `webexChatSnippet`: el `<script>` del Web Chat que generarás en la Parte 3.

> **Importante para el Web Chat:** Webex exige incluir tu dominio en una **lista de permitidos (allowlist)** en Webex Engage. Por eso ya conviene tener el sitio en `demowebex.toyigo.vip` antes de la Parte 3.

---

## PARTE 2 — Publicar la API de escenarios (Netlify Functions)

> **¿Necesitas esto ahora?** No para un primer demo. Sin API, los formularios del sitio muestran confirmaciones simuladas y el **AI Agent responde desde su base de conocimiento** (precios, horarios, servicios, FAQs). La API solo se necesita cuando quieras que el agente **ejecute acciones reales** (agendar, consultar un caso, armar un pedido). Puedes saltar a la Parte 3 y volver aquí después.

La gran ventaja de tu setup: como el sitio está **conectado a GitHub**, las **Netlify Functions se activan automáticamente** (esto NO pasa con el método de arrastrar carpetas). El código de la API ya está en el paquete y no requiere instalar nada ni usar la línea de comandos.

### 2.1 Archivos que hacen el trabajo
- **`netlify/functions/api.js`** — la API completa (agendamiento, soporte, compra).
- **`netlify.toml`** — incluye un *redirect* que expone la función como `/api/*`:
  ```
  /api/*  →  /.netlify/functions/api/:splat   (status 200)
  ```
Ambos ya vienen en el paquete. Solo asegúrate de que estén en el repo (paso 1.1) y haz commit.

### 2.2 Desplegar = hacer commit
No hay un paso de "deploy" aparte: al subir/confirmar los archivos en GitHub, Netlify reconstruye e implementa la función. Cuando termine el deploy, prueba en el navegador:
```
https://demowebex.toyigo.vip/api/health
```
Debe responder `{"ok":true, ...}`. (También puedes probar con `curl https://demowebex.toyigo.vip/api/health`.)

### 2.3 Conectar el sitio a la API
En **`assets/config.js`** cambia:
```js
apiBaseUrl: "/api",
```
Haz commit. Con eso, los formularios del sitio empiezan a llamar a la API real (en vez del modo simulado). Como el sitio y la API están en el **mismo dominio**, no hay problemas de CORS.

> Para los flujos de fulfillment del AI Agent (Parte 4), la URL base es `https://demowebex.toyigo.vip/api` y los endpoints son `/appointments`, `/cases`, `/cases/status`, `/orders`, `/catalog`.

### 2.4 Seguridad de la API (opcional)
En Netlify → **Site configuration → Environment variables** crea `API_TOKEN` con un valor secreto. Entonces el nodo HTTP de Webex Connect deberá enviar el header `Authorization: Bearer <ese-valor>`. Si no la defines, la API queda abierta (suficiente para un demo).

### 2.5 Persistencia (opcional)
Netlify Functions no guarda datos de forma permanente: en esta versión los datos viven en memoria mientras la función está activa, lo que **basta para una conversación de demo**. Si necesitas que las citas/casos sobrevivan entre días, las alternativas son **Netlify Blobs**, **Airtable** o una base externa. Para un demo no es necesario.

> **Alternativas si no quieres usar Netlify Functions:** servicios donde pegas el código en el navegador y obtienes una URL pública, como **Val Town** (valtown.com) o **Glitch** (glitch.com); en ese caso pon esa URL completa en `apiBaseUrl`. El paquete también incluye `api/worker.js` (versión para Cloudflare Workers) por si prefirieras esa ruta. Y si prefieres **no programar nada**, puedes dejar el demo respondiendo solo desde la *knowledge base* sin fulfillment real.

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
   - **URL:** `https://demowebex.toyigo.vip/api/appointments` (o `/api/cases`, `/api/orders`, etc.)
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

**Mapa acción → endpoint (resumen):** URL base = `https://demowebex.toyigo.vip/api`
| Acción | Método/Endpoint | Body principal |
|---|---|---|
| Agendar (hotel/salud/educación) | `POST /api/appointments` | `{action:"create", vertical, nombre, fecha, hora, ...}` |
| Cancelar cita/reserva | `POST /api/appointments` | `{action:"cancel", id}` |
| Abrir caso (servicios) | `POST /api/cases` | `{action:"open", cliente, detalle}` |
| Estado de caso | `POST /api/cases/status` | `{id}` |
| Ver catálogo | `POST /api/catalog` | `{vertical}` |
| Agregar al carrito | `POST /api/orders` | `{action:"add", item}` |
| Checkout / enlace de pago | `POST /api/orders` | `{action:"checkout"}` |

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
| Sitio web + API | Netlify (Functions incluidas en el plan free) | **Gratis** |
| Repositorio | GitHub | **Gratis** |
| Dominio | `toyigo.vip` (el que ya tienes) | Ya pagado |
| Pasarela de pago (opcional) | Sandbox | Gratis en pruebas |
| Webex Contact Center + AI Agent | Tu suscripción Cisco | Según tu licencia |

> Plan free de Netlify: incluye funciones serverless con un límite mensual amplio de invocaciones, más que suficiente para demos. Si algún día lo superas, el plan de pago escala.

### Checklist de puesta en marcha
- [ ] Repo en GitHub con `index.html` en la raíz y `netlify.toml` incluido (1.1)
- [ ] Netlify conectado al repo; Build command vacío, Publish dir correcto (1.2)
- [ ] Dominio `demowebex.toyigo.vip` apuntando por CNAME y con HTTPS activo (1.3)
- [ ] `config.js` con número de WhatsApp (y `apiBaseUrl:"/api"` si usas la API)
- [ ] `https://demowebex.toyigo.vip/api/health` responde `{"ok":true}` (Parte 2)
- [ ] Canales digitales aprovisionados en Control Hub (3.0)
- [ ] Asset de Live Chat creado y **dominio en allowlist**; snippet pegado en `config.js` (3.1)
- [ ] Asset de WhatsApp registrado y mapeado al Entry Point (3.2)
- [ ] Knowledge base subida por negocio (4.1)
- [ ] AI Agent autónomo con Goal/Instructions/Welcome (4.2–4.3)
- [ ] Fulfillment flows creados y mapeados a las acciones (4.4)
- [ ] Flujo de canal con nodo AI Agent publicado y mapeado (4.5)
- [ ] Prueba de punta a punta por Web Chat y por WhatsApp

### Solución de problemas
- **El sitio muestra "Page not found" tras conectar GitHub:** es la carpeta de publicación. En Netlify → Build & deploy, deja **Build command vacío** y pon **Publish directory** en `.` (si `index.html` está en la raíz del repo) o en el nombre de la subcarpeta donde quedó. Luego **Deploys → Trigger deploy**.
- **`/api/health` da 404:** confirma que `netlify/functions/api.js` y `netlify.toml` están en el repo y que el último deploy fue exitoso (Netlify → Deploys). Revisa que el deploy diga que detectó 1 función.
- **El botón de chat no aparece:** verifica que el dominio esté en la allowlist de Webex Engage (sin `https://`) y que el snippet esté en `config.js`.
- **WhatsApp no responde:** confirma el entry point mapping en el portal de Contact Center y que iniciaste tú la conversación (ventana de 24 h).
- **La acción no ejecuta nada:** revisa el nodo HTTP del fulfillment (URL `https://demowebex.toyigo.vip/api/...`, método POST, body JSON) y el `flow outcome`. Prueba el endpoint con `curl` por separado.
- **CORS al probar el sitio:** no debería ocurrir porque el sitio y la API comparten dominio. La API igualmente envía `Access-Control-Allow-Origin: *`.
- **Las citas "se pierden" entre días:** normal — los datos viven en memoria. Para persistencia usa Netlify Blobs o una base externa (2.5).

### Herramientas útiles
- **Pruebas de API:** navegador (para `/api/health`), Postman, Hoppscotch, `curl`.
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
