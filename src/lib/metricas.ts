// Eventos anónimos para Umami (ver el <Script> en app/layout.tsx). Umami no usa cookies ni
// localStorage, así que no hace falta banner de consentimiento. Para que siga siendo así:
// - nunca enviar texto escrito por la persona (nombre, lo que le dijo a Dios, etc.);
// - nunca enviar un identificador propio que una visitas o eventos de una misma persona.
// Solo datos del sitio: qué capítulo, qué paso, qué día.

type Eventos = {
  /** Se quitó la portada y empezó la historia. `reintento`: si ya la había empezado sin salir al mapa («Empezar de nuevo» o «Jugar de nuevo»). */
  novena_capitulo_iniciado: { cap: string; reintento: boolean };
  novena_capitulo_completado: { cap: string };
  /**
   * Se dejó el capítulo sin terminarlo. `paso`: el id del paso del guion donde iba.
   * `como`: volvió al mapa, empezó de nuevo, o salió de la novena sin pasar por el mapa (cerró o
   * recargó la pestaña, o se fue a otra página).
   */
  novena_salida: { cap: string; paso: string; como: "mapa" | "reinicio" | "fuera" };
  /** No se pudo descargar el capítulo (sin conexión, archivo que falta…). */
  novena_error_carga: { cap: string };
  /** `completados`: cuántos días lleva en total con este. */
  reto_dia_completado: { dia: number; completados: number };
  /** Un error de JavaScript que nadie atrapó. */
  error_js: { mensaje: string; ruta: string; cap?: string; paso?: string };
};

declare global {
  interface Window {
    umami?: { track: (name: string, data?: Record<string, unknown>) => void };
  }
}

export function medir<K extends keyof Eventos>(nombre: K, datos: Eventos[K]) {
  try {
    window.umami?.track(nombre, datos);
  } catch {
    // Si Umami no cargó (bloqueador, sin conexión) no pasa nada.
  }
}

/** Dónde va la persona en la novena, para dar contexto a `error_js`. Lo actualiza GameView. */
export const contextoNovena: { cap?: string; paso?: string } = {};
