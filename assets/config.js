/* =========================================================================
   CONFIG CENTRAL — edita SOLO este archivo para apuntar a tus servicios.
   Lo usan todas las páginas del sitio.
   ========================================================================= */
window.DEMO_CONFIG = {

  /* --- WhatsApp -----------------------------------------------------------
     Tu número de pruebas en formato internacional SIN '+', espacios ni guiones.
     Ej: 57 3001234567  ->  "573001234567"
     El texto se puede personalizar por vertical (ver más abajo).            */
  whatsappNumber: "14082568243",

  /* --- API de escenarios (fulfillment / self-service) ---------------------
     URL base del backend que construimos (Cloudflare Worker / Vercel).
     Mientras no lo publiques, deja "" y los widgets usan datos simulados.    */
  apiBaseUrl: "/api",

  /* --- Webex Web Chat -----------------------------------------------------
     Pega aquí el <script> que te genera Webex Engage al crear el asset de
     Live Chat. El sitio lo inyecta automáticamente al final del <body>.
     Si lo dejas vacío, se muestra un botón de chat simulado (placeholder).   */
  webexChatSnippet: "",  // ej: '<script src="https://...engage.../widget.js" ...></script>'

  /* Mensajes iniciales de WhatsApp por vertical (opcional) */
  waMessages: {
    hotel:     "Hola, quiero información sobre disponibilidad y reservas.",
    salud:     "Hola, deseo agendar una cita médica.",
    alimentos: "Hola, quiero hacer un pedido a domicilio.",
    ventas:    "Hola, tengo una consulta sobre un producto.",
    educacion: "Hola, quiero información sobre los cursos.",
    servicios: "Hola, necesito soporte con mi servicio.",
    hub:       "Hola, quiero conocer la demo de Webex Contact Center."
  }
};
