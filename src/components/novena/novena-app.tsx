"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Play, ArrowCounterClockwise } from "@phosphor-icons/react";
import { GameView } from "@/components/novena/game-view";
import { chapterLabel, chapters } from "@/data/novena/chapters";
import { prefetchChapter } from "@/game/novena/preload";
import type { ChapterInfo } from "@/game/novena/types";
import { useNovenaProgress } from "@/hooks/use-novena-progress";

const main = chapters.filter((c) => !c.bonus);

type Playing = { info: ChapterInfo; startAt?: string };

/** Si se pasa de un capítulo a otro en el mapa, se espera este rato antes de precargar el elegido. */
const PREFETCH_DELAY_MS = 150;

/**
 * «Atrás» mientras se juega (el botón del navegador o el gesto de volver del celular) no sale de la
 * página: al jugar se agregan entradas al historial, con la misma dirección, y cada «atrás» vuelve a una
 * de ellas. El juego decide qué hacer (ver `backRef` en GameView): la primera abre la pausa y la segunda
 * la cierra.
 *
 * Chrome no deja que «atrás» vuelva a una entrada que la página agregó sin que la persona tocara nada
 * (la salta, para que una página no pueda atrapar a nadie). Por eso las entradas se agregan al tocar
 * «Jugar» y se reponen con el próximo toque o tecla, nunca justo al volver. Si alguien aprieta «atrás»
 * tres veces seguidas sin tocar nada más, sale de la página: eso no se puede evitar.
 *
 * Cada entrada guarda su altura (`novenaJuego`: 1, 2…) sobre la del mapa (0).
 */
const GAME_ENTRY = "novenaJuego";
const GAME_DEPTH = 2;
const gameDepth = () => Number((window.history.state as Record<string, unknown> | null)?.[GAME_ENTRY] ?? 0);
/** Agrega las entradas que falten hasta GAME_DEPTH. */
const fillGameEntries = () => {
  for (let d = gameDepth() + 1; d <= GAME_DEPTH; d++) window.history.pushState({ [GAME_ENTRY]: d }, "");
};

/** Solo en desarrollo: /novena?cap=plantilla juega `_plantilla.ts`, sin guardarla como completada. */
const PLANTILLA: ChapterInfo | undefined =
  process.env.NODE_ENV === "production"
    ? undefined
    : {
        number: 0,
        slug: "plantilla",
        title: "Plantilla",
        place: "Prueba",
        playAs: "Personaje",
        passage: "—",
        summary: "La plantilla de capítulos, para probar el motor.",
        setting: "Un mapa de prueba",
        mapAt: { x: 0, y: 0 },
        load: () => import("@/data/novena/capitulos/_plantilla").then((m) => m.default),
      };

// Mapa de capítulos y, al elegir uno, el juego a pantalla completa.
// Nada se bloquea: la estrella solo marca el primer capítulo sin completar.
// Al elegir un capítulo en el mapa (o al pasar sobre «Jugar») se empieza a descargar en segundo plano,
// para que al jugar ya esté listo (preload.ts). La carga en sí la muestra la portada del juego.
export function NovenaApp() {
  const { ready, completed, complete } = useNovenaProgress();
  const [selected, setSelected] = useState<ChapterInfo | null>(null);
  const [playing, setPlaying] = useState<Playing | null>(null);
  const panelRef = useRef<HTMLElement>(null);
  const prefetchTimer = useRef<number | undefined>(undefined);
  /** Lo que hace el juego con «atrás»: lo pone GameView mientras se juega. */
  const backRef = useRef<(() => void) | null>(null);
  const playingRef = useRef(false);
  /** El próximo `popstate` lo causa la página al sacar sus entradas: no es un «atrás» de la persona. */
  const ownPop = useRef(false);
  const reloadChecked = useRef(false);
  /** En qué entrada propia estaba el historial, para saber si un `popstate` fue hacia atrás. */
  const depth = useRef(0);

  const doneCount = main.filter((c) => completed[c.slug]).length;
  // La estrella va al primer capítulo jugable sin completar (los «Próximamente» se saltan).
  const nextUp = [...main, ...chapters.filter((c) => c.bonus)].find((c) => c.load && !completed[c.slug]) ?? null;

  const play = useCallback((info: ChapterInfo, startAt?: string) => {
    if (!info.load) return;
    setSelected(info);
    setPlaying({ info, startAt });
    // Las entradas del historial para «atrás» (al pasar al capítulo siguiente ya están).
    playingRef.current = true;
    fillGameEntries();
    depth.current = gameDepth();
  }, []);

  /** Sale del capítulo al mapa y saca las entradas del historial que se agregaron al jugar. */
  const exit = useCallback(() => {
    setPlaying(null);
    playingRef.current = false;
    const d = gameDepth();
    if (d > 0) {
      ownPop.current = true;
      window.history.go(-d);
    }
  }, []);

  // «Atrás» mientras se juega: GameView decide (abrir o cerrar la pausa, o volver al mapa desde la
  // portada o el cierre). En el mapa, «atrás» sale de la página.
  useEffect(() => {
    // Si se recargó la página dentro de un capítulo, sus entradas quedaron en el historial: se descartan,
    // para que «atrás» desde el mapa no se quede en la misma página. Una sola vez (StrictMode corre esto dos veces).
    if (!reloadChecked.current) {
      reloadChecked.current = true;
      const d = gameDepth();
      if (d > 0 && !playingRef.current) {
        ownPop.current = true;
        window.history.go(-d);
      }
    }
    const onPop = () => {
      const d = gameDepth();
      const wentBack = d < depth.current;
      depth.current = d;
      if (ownPop.current) {
        ownPop.current = false;
        return;
      }
      if (!playingRef.current || !wentBack) return;
      if (backRef.current) backRef.current();
      else exit();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [exit]);

  // Con el próximo toque o tecla se reponen las entradas que se usaron (ver GAME_ENTRY).
  const isPlaying = !!playing;
  useEffect(() => {
    if (!isPlaying) return;
    const refill = () => {
      if (!playingRef.current || gameDepth() >= GAME_DEPTH) return;
      fillGameEntries();
      depth.current = gameDepth();
    };
    window.addEventListener("pointerdown", refill, true);
    window.addEventListener("keydown", refill, true);
    return () => {
      window.removeEventListener("pointerdown", refill, true);
      window.removeEventListener("keydown", refill, true);
    };
  }, [isPlaying]);

  /** Precarga un capítulo jugable; si se elige otro enseguida, solo el último. */
  const prefetch = (info: ChapterInfo) => {
    window.clearTimeout(prefetchTimer.current);
    if (info.load) prefetchTimer.current = window.setTimeout(() => prefetchChapter(info), PREFETCH_DELAY_MS);
  };
  useEffect(() => () => window.clearTimeout(prefetchTimer.current), []);

  // Atajo de desarrollo (spec 07 §3): /novena?cap=8&paso=volver, o ?cap=plantilla
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const params = new URLSearchParams(window.location.search);
    const cap = params.get("cap");
    const info = cap === "plantilla" ? PLANTILLA : chapters.find((c) => String(c.number) === cap);
    if (!info) return;
    const timer = window.setTimeout(() => play(info, params.get("paso") ?? undefined), 0);
    return () => window.clearTimeout(timer);
  }, [play]);

  const select = (info: ChapterInfo) => {
    setSelected(info);
    prefetch(info);
    requestAnimationFrame(() => panelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  };

  if (playing) {
    const i = chapters.indexOf(playing.info);
    const isTemplate = playing.info === PLANTILLA;
    return (
      <GameView
        key={playing.info.slug}
        info={playing.info}
        startAt={playing.startAt}
        next={isTemplate ? undefined : chapters[i + 1]}
        onExit={exit}
        onComplete={isTemplate ? () => {} : complete}
        onPlay={(info) => play(info)}
        backRef={backRef}
      />
    );
  }

  const current = selected ?? nextUp ?? main[0];

  return (
    <div className="nv-board">
      <div className="nv-map" role="group" aria-label="Mapa de capítulos">
        <div className="nv-map-sea" aria-hidden="true" />
        <div className="nv-map-lake" aria-hidden="true" />
        <div className="nv-map-river" aria-hidden="true" />
        <div className="nv-map-deadsea" aria-hidden="true" />
        <span className="nv-map-region" style={{ left: "26%", top: "4%" }}>
          Galilea
        </span>
        <span className="nv-map-region" style={{ left: "16%", top: "52%" }}>
          Judea
        </span>
        <svg className="nv-map-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points="44,23 54,44 52,64 46,80 38,89" />
        </svg>

        {chapters.map((c) => {
          const done = !!completed[c.slug];
          const isNext = ready && nextUp?.slug === c.slug;
          return (
            <button
              key={c.slug}
              type="button"
              className={`nv-spot${done ? " is-done" : ""}${current.slug === c.slug ? " is-selected" : ""}${c.load ? "" : " is-soon"}${c.bonus ? " is-bonus" : ""}`}
              style={{ left: `${c.mapAt.x}%`, top: `${c.mapAt.y}%` }}
              onClick={() => select(c)}
              aria-label={`${chapterLabel(c)}: ${c.title}${done ? ", completado" : ""}${c.load ? "" : ", próximamente"}`}
              aria-pressed={current.slug === c.slug}
            >
              {isNext && (
                <span className="nv-star" aria-hidden="true">
                  ✦
                </span>
              )}
              <span className="nv-spot-mark" aria-hidden="true">
                {done ? <Check size={14} weight="bold" /> : c.bonus ? "★" : c.number}
              </span>
              <span className="nv-spot-name">{c.place}</span>
            </button>
          );
        })}
      </div>

      <aside className="nv-panel" ref={panelRef} aria-live="polite">
        <p className="nv-progress">
          {doneCount} de {main.length} capítulos
        </p>
        <p className="nv-kicker">
          {chapterLabel(current)}
          {nextUp?.slug === current.slug && " · Sigue aquí ✦"}
        </p>
        <h2>{current.title}</h2>
        <p className="nv-summary">{current.summary}</p>
        <dl className="nv-facts">
          <div>
            <dt>Lugar</dt>
            <dd>{current.place}</dd>
          </div>
          <div>
            <dt>Juegas como</dt>
            <dd>{current.playAs}</dd>
          </div>
          <div>
            <dt>Pasaje</dt>
            <dd>{current.passage}</dd>
          </div>
        </dl>
        {current.load ? (
          <button
            type="button"
            className="nv-btn nv-btn--primary nv-play"
            onClick={() => play(current)}
            onPointerEnter={() => prefetch(current)}
            onFocus={() => prefetch(current)}
          >
            {completed[current.slug] ? (
              <>
                <ArrowCounterClockwise size={18} weight="bold" aria-hidden="true" /> Jugar de nuevo
              </>
            ) : (
              <>
                <Play size={18} weight="fill" aria-hidden="true" /> Jugar
              </>
            )}
          </button>
        ) : (
          <p className="nv-soon">Próximamente</p>
        )}
        <p className="nv-hint">Unos 5 minutos. En el celular, toca para caminar; en el computador, usa las flechas y Espacio.</p>
      </aside>
    </div>
  );
}
