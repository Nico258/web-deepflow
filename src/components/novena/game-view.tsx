"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { ArrowLeft, ArrowRight, ArrowCounterClockwise, Lightbulb, List } from "@phosphor-icons/react";
import { Modal } from "@/components/modal";
import { DialogBox } from "@/components/novena/dialog-box";
import { NovenaBus, type CarriedItem, type ResolvedLine } from "@/game/novena/bus";
import { prefersReducedMotion } from "@/game/novena/motion";
import { loadChapter, loadChapterArt, loadEngine } from "@/game/novena/preload";
import type { Chapter, ChapterInfo } from "@/game/novena/types";
import { chapterLabel } from "@/data/novena/chapters";
import { contextoNovena, medir } from "@/lib/metricas";

type Props = {
  info: ChapterInfo;
  /** Solo en desarrollo: id del paso donde empezar. */
  startAt?: string;
  next?: ChapterInfo;
  onExit: () => void;
  onComplete: (slug: string) => void;
  onPlay: (info: ChapterInfo) => void;
  /** Aquí se deja qué hacer con «atrás» del navegador o del celular (NovenaApp lo intercepta). */
  backRef: RefObject<(() => void) | null>;
};

// Pantalla completa del capítulo: el lienzo de Phaser y, encima, la interfaz en React
// (barra superior, objetivo con su pista, lo que lleva el jugador, diálogos, menú de pausa y cierre).
//
// Al entrar se ve la portada del capítulo (número, título y una frase de ambientación) mientras se
// descarga lo que falte: el motor, el guion, los mapas y sus imágenes. Dura lo que tarde la carga, con
// un mínimo para que no parpadee, y la historia empieza cuando se va. Si algo no se puede descargar,
// la portada ofrece reintentar.
// Las ventanas usan <dialog> nativo (components/modal.tsx): atrapan el foco y se cierran con
// Escape o «atrás». Fuera de ellas, «atrás» abre la pausa (ver backRef).

const hex = (color: number) => `#${color.toString(16).padStart(6, "0")}`;
/** Cuánto se ve la pista de un objeto antes de cerrarse sola. */
const TIP_MS = 5000;
/** Lo mínimo que se ve la portada: al entrar al capítulo y al empezarlo de nuevo. */
const COVER_MIN_MS = 1200;
const COVER_AGAIN_MS = 700;
/** Lo que tarda la portada en desvanecerse (igual que en globals.css). */
const COVER_FADE_MS = 350;

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, Math.max(0, ms)));

export function GameView({ info, startAt, next, onExit, onComplete, onPlay, backRef }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [bus] = useState(() => new NovenaBus());
  const [dialog, setDialog] = useState<{ id: number; lines: ResolvedLine[] } | null>(null);
  const [objective, setObjective] = useState<string | null>(null);
  const [items, setItems] = useState<CarriedItem[]>([]);
  /** El objeto cuya pista se está leyendo (por su nombre). */
  const [tip, setTip] = useState<string | null>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  /** Debajo de la barra: el objetivo y, a la derecha, lo que lleva el jugador. */
  const topRef = useRef<HTMLDivElement>(null);
  /** Pista del paso actual; `show`: si se ve debajo del objetivo (sola, tras un rato, o pedida en el menú). */
  const [hint, setHint] = useState<{ text: string | null; show: boolean }>({ text: null, show: false });
  const [finished, setFinished] = useState(false);
  /** Menú de pausa abierto: el juego se detiene. */
  const [menuOpen, setMenuOpen] = useState(false);
  const [round, setRound] = useState(0);
  const [chapter, setChapter] = useState<Chapter | null>(null);
  /** La portada: mientras carga (`loading`), mientras se va (`leaving`) y ya jugando (`playing`). */
  const [phase, setPhase] = useState<"loading" | "leaving" | "playing">("loading");
  /** Cuánto lleva la carga, de 0 a 1. */
  const [progress, setProgress] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);
  /** Por qué se deja la partida, para las métricas: lo ponen «Empezar de nuevo» y volver al mapa. Si al
   * desmontar no hay nada, se salió de la novena sin pasar por el mapa (por ejemplo, con «atrás»). */
  const exitReason = useRef<"mapa" | "reinicio" | null>(null);
  const exit = useCallback(() => {
    exitReason.current = "mapa";
    onExit();
  }, [onExit]);
  /** Si la historia ya empezó alguna vez desde que se entró al capítulo (reintentar una carga fallida no cuenta). */
  const played = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let stop: (() => void) | undefined;
    let dialogs = 0;
    const shownAt = performance.now();
    // Desde ya, para que `error_js` diga el capítulo aunque falle antes de empezar la historia.
    contextoNovena.cap = info.slug;
    // Para las métricas: si empezó la historia, si terminó y en qué paso va.
    let started = false;
    let done = false;
    let step = "";
    let failReported = false;
    const leave = (como: "mapa" | "reinicio" | "fuera") => {
      if (started && !done) medir("novena_salida", { cap: info.slug, paso: step, como });
    };
    // `pagehide` también llega al guardar la página en el caché de atrás/adelante: si la persona vuelve,
    // la partida sigue y su salida posterior también se mide.
    const onPageHide = () => leave("fuera");
    window.addEventListener("pagehide", onPageHide);
    const fail = () => {
      if (cancelled) return;
      setLoadFailed(true);
      if (!failReported) medir("novena_error_carga", { cap: info.slug });
      failReported = true;
    };
    const offs = [
      bus.on("start", () => {
        started = true;
        medir("novena_capitulo_iniciado", { cap: info.slug, reintento: played.current });
        played.current = true;
      }),
      bus.on("step", (id) => {
        step = id;
        contextoNovena.paso = id;
      }),
      // Primero el motor y el guion (hasta la mitad de la barra) y después las imágenes de los mapas.
      bus.on("loadProgress", (p) => setProgress(0.5 + p * 0.45)),
      bus.on("loadError", fail),
      bus.on("ready", async () => {
        setProgress(1);
        // La fuente de los diálogos ya se pidió con la portada (que la usa): se espera a que llegue.
        await Promise.race([document.fonts?.ready, wait(3000)]);
        await wait((round === 0 ? COVER_MIN_MS : COVER_AGAIN_MS) - (performance.now() - shownAt));
        if (cancelled) return;
        setPhase("leaving");
        if (!prefersReducedMotion()) await wait(COVER_FADE_MS);
        if (cancelled) return;
        setPhase("playing");
        bus.emit("start");
      }),
      bus.on("dialog", (lines) => setDialog({ id: ++dialogs, lines })),
      bus.on("objective", setObjective),
      bus.on("items", setItems),
      bus.on("hint", setHint),
      bus.on("complete", () => {
        if (!done) medir("novena_capitulo_completado", { cap: info.slug });
        done = true;
        setFinished(true);
        onCompleteRef.current(info.slug);
      }),
    ];
    // Phaser solo existe en el navegador: se carga aquí y no al importar el componente. Si se
    // precargó al elegir el capítulo en el mapa, ya está.
    void (async () => {
      try {
        const [engine, loaded] = await Promise.all([loadEngine(), loadChapter(info)]);
        if (cancelled) return;
        setProgress(0.3);
        const art = await loadChapterArt(loaded);
        if (cancelled || !hostRef.current) return;
        // En desarrollo, el validador avisa en la consola de errores del guion y del arte (spec 07 §3).
        if (process.env.NODE_ENV !== "production" && round === 0) {
          const { validateChapter, validateArt } = await import("@/game/novena/validate");
          const label = chapterLabel(info);
          for (const { errors, warnings } of [validateChapter(loaded), validateArt(loaded, art)]) {
            errors.forEach((e) => console.error(`[novena] ${label}: ${e}`));
            warnings.forEach((w) => console.warn(`[novena] ${label}: ${w}`));
          }
        }
        if (cancelled || !hostRef.current) return;
        setChapter(loaded);
        setProgress(0.5);
        stop = engine.startChapter(hostRef.current, { chapter: loaded, bus, startAt: round === 0 ? startAt : undefined, art });
      } catch (e) {
        console.warn("[novena] No se pudo cargar el capítulo", e);
        fail();
      }
    })();
    return () => {
      cancelled = true;
      leave(exitReason.current ?? "fuera");
      exitReason.current = null;
      window.removeEventListener("pagehide", onPageHide);
      delete contextoNovena.cap;
      delete contextoNovena.paso;
      offs.forEach((off) => off());
      stop?.();
      // La escena anterior puede tener promesas esperando (un diálogo abierto al «Empezar de nuevo»):
      // sin esto, el primer diálogo de la partida nueva también las despertaría.
      bus.clear();
      setDialog(null);
      setObjective(null);
      setItems([]);
      setTip(null);
      setHint({ text: null, show: false });
      setFinished(false);
      setPhase("loading");
      setProgress(0);
      setLoadFailed(false);
    };
  }, [bus, info, startAt, round]);

  // Le dice al juego cuánto ocupan arriba la barra, el objetivo y lo que lleva el jugador, para que
  // la cámara no deje al jugador (ni el borde del mapa) debajo. Mientras no se ven (en un diálogo),
  // se guarda su lugar con el último alto medido, para que la cámara no salte.
  const topSpace = useRef(48);
  const hintShown = !!hint.text && hint.show;
  const showTop = !dialog && (!!objective || items.length > 0 || hintShown);
  useEffect(() => {
    const hud = hudRef.current;
    const below = topRef.current;
    if (!hud || !below) return;
    const measure = () => {
      const top = hud.parentElement!.getBoundingClientRect().top;
      const hudBottom = hud.getBoundingClientRect().bottom - top;
      if (below.querySelector(".nv-objective, .nv-step-hint, .nv-items")) topSpace.current = below.getBoundingClientRect().bottom - top - hudBottom;
      bus.emit("hudInset", Math.round(hudBottom + topSpace.current + 8));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(hud);
    ro.observe(below);
    return () => ro.disconnect();
  }, [bus, showTop, hintShown, round]);

  // La pista de un objeto se cierra sola, con Escape o al tocar en otro lado.
  useEffect(() => {
    if (!tip) return;
    const timer = window.setTimeout(() => setTip(null), TIP_MS);
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !(e.target as HTMLElement).closest(".nv-items")) setTip(null);
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", close);
    };
  }, [tip]);
  const tipItem = items.find((i) => i.name === tip);

  // Mientras se juega, la página de fondo no se desplaza.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Mientras el menú está abierto, el juego se detiene (ovejas, animaciones, teclado).
  useEffect(() => {
    bus.emit("pause", menuOpen);
  }, [bus, menuOpen]);

  // «Atrás» (el botón del navegador o el gesto de volver del celular) no sale de la página: abre la
  // pausa, y con la pausa abierta la cierra. En la portada o en el cierre del capítulo vuelve al mapa.
  // Donde el navegador cierra las ventanas con «atrás» (Chrome en Android), el <dialog> se cierra solo
  // y esto no llega a pasar.
  useEffect(() => {
    backRef.current = () => {
      if (finished || phase !== "playing") exit();
      else setMenuOpen((open) => !open);
    };
    return () => {
      backRef.current = null;
    };
  }, [backRef, finished, phase, exit]);

  // Escape abre el menú (dentro del menú, Escape lo cierra: eso lo hace el <dialog>).
  useEffect(() => {
    if (menuOpen || finished || phase !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.repeat && !tip) setMenuOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen, finished, tip, phase]);

  const closeDialog = useCallback(
    (choice: number | null) => {
      setDialog(null);
      bus.emit("dialogDone", choice);
    },
    [bus],
  );

  return (
    <div className="nv-game">
      <div className="nv-canvas" ref={hostRef} />

      <div className="nv-hud" ref={hudRef}>
        {finished ? (
          <button type="button" className="nv-btn nv-btn--small" onClick={exit}>
            <ArrowLeft size={16} weight="bold" aria-hidden="true" /> Mapa
          </button>
        ) : (
          <button type="button" className="nv-btn nv-btn--small" onClick={() => setMenuOpen(true)}>
            <List size={16} weight="bold" aria-hidden="true" /> Menú
          </button>
        )}
        <span className="nv-hud-title">
          {chapterLabel(info)} · {info.title}
        </span>
      </div>

      {/* Región viva fija: el lector de pantalla anuncia cada objetivo nuevo (y la pista cuando aparece),
          aunque la caja visible se oculte durante los diálogos. */}
      <p className="visually-hidden" role="status">
        {objective ? `Objetivo: ${objective}` : ""}
        {objective && hintShown ? `. Pista: ${hint.text}` : ""}
      </p>

      <div className="nv-top" ref={topRef}>
        {objective && !dialog && (
          <p className="nv-objective" aria-hidden="true">
            <span>✦</span> {objective}
          </p>
        )}
        {hintShown && !dialog && (
          <p className="nv-step-hint" aria-hidden="true">
            <Lightbulb size={14} weight="fill" /> {hint.text}
          </p>
        )}
        {items.length > 0 && !dialog && (
          // Solo informa: tocar un objeto recuerda para qué sirve.
          <div className="nv-items" role="group" aria-label="Lo que llevas">
            {items.map((item) => (
              <button
                key={item.name}
                type="button"
                className="nv-item"
                aria-label={item.name}
                aria-expanded={tip === item.name}
                aria-controls="nv-item-tip"
                onClick={() => setTip(tip === item.name ? null : item.name)}
              >
                <span style={{ background: hex(item.color) }} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
        {/* Siempre en el DOM (vacía se oculta con CSS): así el lector de pantalla anuncia la pista al aparecer. */}
        <p id="nv-item-tip" className="nv-item-tip" role="status">
          {tipItem && !dialog && (
            <>
              <strong>{tipItem.name}</strong>
              {tipItem.hint && <> · {tipItem.hint}</>}
            </>
          )}
        </p>
      </div>

      {dialog && <DialogBox key={dialog.id} lines={dialog.lines} onDone={closeDialog} active={!menuOpen} />}

      {phase !== "playing" && (
        <div className={`nv-cover${phase === "leaving" ? " is-leaving" : ""}`}>
          <p className="nv-kicker">{chapterLabel(info)}</p>
          <h2 className="nv-cover-title">{info.title}</h2>
          {info.setting && <p className="nv-cover-setting">{info.setting}</p>}
          {loadFailed ? (
            <div className="nv-cover-error" role="alert">
              <p>No se pudo cargar el capítulo. Revisa tu conexión e inténtalo de nuevo.</p>
              <div className="nv-modal-actions">
                <button type="button" className="nv-btn nv-btn--primary" onClick={() => setRound((r) => r + 1)}>
                  <ArrowCounterClockwise size={16} weight="bold" aria-hidden="true" /> Reintentar
                </button>
                <button type="button" className="nv-btn" onClick={exit}>
                  <ArrowLeft size={16} weight="bold" aria-hidden="true" /> Volver al mapa
                </button>
              </div>
            </div>
          ) : (
            <div
              className="nv-cover-bar"
              role="progressbar"
              aria-label="Cargando el capítulo"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress * 100)}
            >
              <span style={{ transform: `scaleX(${progress})` }} />
            </div>
          )}
        </div>
      )}

      {menuOpen && (
        <Modal className="nv-modal nv-menu" aria-labelledby="nv-menu-title" onClose={() => setMenuOpen(false)}>
          <h2 id="nv-menu-title">Pausa</h2>
          {objective && (
            <p className="nv-menu-objective">
              <span aria-hidden="true">✦</span> {objective}
            </p>
          )}
          {hint.text &&
            (hint.show ? (
              <p className="nv-menu-hint" id="nv-menu-hint" tabIndex={-1}>
                <Lightbulb size={16} weight="fill" aria-hidden="true" /> {hint.text}
              </p>
            ) : (
              <button
                type="button"
                className="nv-btn nv-btn--ghost nv-menu-hint-btn"
                onClick={() => {
                  setHint({ ...hint, show: true });
                  bus.emit("hintAsked");
                  // El botón desaparece: el foco pasa a la pista, para no perderlo.
                  requestAnimationFrame(() => document.getElementById("nv-menu-hint")?.focus());
                }}
              >
                <Lightbulb size={16} weight="fill" aria-hidden="true" /> Ver una pista
              </button>
            ))}
          <div className="nv-modal-actions">
            <button type="button" className="nv-btn nv-btn--primary" onClick={() => setMenuOpen(false)} data-autofocus>
              Seguir jugando
            </button>
            <button
              type="button"
              className="nv-btn"
              onClick={() => {
                setMenuOpen(false);
                exitReason.current = "reinicio";
                setRound((r) => r + 1);
              }}
            >
              <ArrowCounterClockwise size={16} weight="bold" aria-hidden="true" /> Empezar de nuevo
            </button>
            <button type="button" className="nv-btn" onClick={exit}>
              <ArrowLeft size={16} weight="bold" aria-hidden="true" /> Salir al mapa
            </button>
          </div>
          <p className="nv-menu-note">Si sales o empiezas de nuevo, el avance dentro del capítulo no se guarda.</p>
        </Modal>
      )}

      {finished && chapter && (
        // Solo se cierra con sus botones; Escape o «atrás» vuelven al mapa.
        <Modal className="nv-modal nv-ending" aria-labelledby="nv-ending-title" dismissible={false} onClose={exit}>
            <p className="nv-kicker">{chapterLabel(info)} completado</p>
            <h2 id="nv-ending-title">{info.title}</h2>
            <blockquote>
              <p>{chapter.ending.verse}</p>
              <footer>
                {chapter.ending.reference} <small>· Nueva Traducción Viviente © Tyndale House Foundation</small>
              </footer>
            </blockquote>
            <p className="nv-reflection">{chapter.ending.reflection}</p>
            <div className="nv-ending-actions">
              {next &&
                (next.load ? (
                  <button type="button" className="nv-btn nv-btn--primary" onClick={() => onPlay(next)} data-autofocus>
                    Siguiente: {next.title} <ArrowRight size={16} weight="bold" aria-hidden="true" />
                  </button>
                ) : (
                  <span className="nv-soon">
                    {chapterLabel(next)}: {next.title} · Próximamente
                  </span>
                ))}
              <button type="button" className="nv-btn" onClick={exit} data-autofocus={next?.load ? undefined : true}>
                Volver al mapa
              </button>
              <button type="button" className="nv-btn nv-btn--ghost" onClick={() => setRound((r) => r + 1)}>
                <ArrowCounterClockwise size={16} weight="bold" aria-hidden="true" /> Jugar de nuevo
              </button>
            </div>
        </Modal>
      )}
    </div>
  );
}
