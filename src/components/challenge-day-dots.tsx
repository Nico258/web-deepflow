"use client";

import { useSyncExternalStore } from "react";
import { challengeKey, parseChallenge } from "@/hooks/use-challenge-progress";

// Círculos de los días del reto en la tarjeta del inicio: se llenan con los días que esta
// persona ya completó (en este navegador). Se leen en el navegador; en el servidor salen vacíos.
const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

function useSavedRaw(slug: string) {
  return useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(challengeKey(slug));
      } catch {
        return null;
      }
    },
    () => null,
  );
}

export function ChallengeDayDots({ slug, totalDays }: { slug: string; totalDays: number }) {
  const entries = parseChallenge(useSavedRaw(slug)).entries;

  return (
    <span className="home-activity-days" aria-hidden="true">
      {Array.from({ length: totalDays }, (_, i) => (
        <span key={i} className={i + 1 in entries ? "is-filled" : undefined}>
          {i + 1}
        </span>
      ))}
    </span>
  );
}

// Texto bajo los círculos: cuántos días lleva o, si no ha empezado, que va a su ritmo.
export function ChallengeProgressLabel({ slug, totalDays }: { slug: string; totalDays: number }) {
  const entries = parseChallenge(useSavedRaw(slug)).entries;
  const done = Object.keys(entries).map(Number).filter((n) => n >= 1 && n <= totalDays).length;

  return (
    <span className="home-activity-meta">
      {done === 0 ? "A tu ritmo, cuando quieras" : done === totalDays ? "¡Completaste los 7 días!" : `Vas en ${done} de ${totalDays} días`}
    </span>
  );
}
