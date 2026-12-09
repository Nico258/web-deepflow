"use client";

import { useEffect } from "react";
import { contextoNovena, medir } from "@/lib/metricas";

/** Como mucho tantos errores por visita, para no gastar el cupo de Umami si algo falla en bucle. */
const MAX_ERRORES = 5;
const MAX_LARGO = 200;
/** De la primera comilla doble a la última: ahí algunos mensajes citan datos (el de `JSON.parse` cita el
 * texto que no pudo leer, que a su vez puede traer comillas). */
const CITAS = /"[\s\S]*"/;

// Envía a Umami los errores de JavaScript que nadie atrapó, con la página y, en la novena, el
// capítulo y el paso. Así nos enteramos de fallos que la gente no reporta.
export function MedirErrores() {
  useEffect(() => {
    let enviados = 0;
    const vistos = new Set<string>();
    const enviar = (motivo: unknown) => {
      const texto = motivo instanceof Error ? motivo.message : String(motivo ?? "");
      // Sin lo citado, para no mandar nunca algo que escribió la persona (regla de lib/metricas.ts).
      const mensaje = texto.replace(CITAS, '"…"').slice(0, MAX_LARGO) || "(sin mensaje)";
      if (enviados >= MAX_ERRORES || vistos.has(mensaje)) return;
      vistos.add(mensaje);
      enviados++;
      medir("error_js", { mensaje, ruta: window.location.pathname, ...contextoNovena });
    };
    const onError = (e: ErrorEvent) => enviar(e.error ?? e.message);
    const onRejection = (e: PromiseRejectionEvent) => enviar(e.reason);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
