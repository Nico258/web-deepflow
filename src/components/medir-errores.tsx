"use client";

import { useEffect } from "react";
import { contextoNovena, medir } from "@/lib/metricas";

/** Como mucho tantos errores por visita, para no gastar el cupo de Umami si algo falla en bucle. */
const MAX_ERRORES = 5;
const MAX_LARGO = 200;

// Envía a Umami los errores de JavaScript que nadie atrapó, con la página y, en la novena, el
// capítulo y el paso. Así nos enteramos de fallos que la gente no reporta.
export function MedirErrores() {
  useEffect(() => {
    let enviados = 0;
    const vistos = new Set<string>();
    const enviar = (motivo: unknown) => {
      const mensaje = (motivo instanceof Error ? motivo.message : String(motivo ?? "")).slice(0, MAX_LARGO) || "(sin mensaje)";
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
