"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, Check, DownloadSimple, PencilSimple, ShareNetwork, TShirt } from "@phosphor-icons/react";
import { AvatarEditor } from "@/components/avatar-editor";
import { ShareCard, useShareImage } from "@/components/challenge-share";
import { DepthGauge } from "@/components/depth-gauge";
import { challenge, days, nextRiverLevel, riverLevelFor } from "@/data/challenges/oracion-7-dias";
import type { Avatar } from "@/data/avatar";
import { useChallengeProgress, type Entry } from "@/hooks/use-challenge-progress";
import { formatLong } from "@/lib/challenge/dates";
import { medir } from "@/lib/metricas";

// El reto es una guía: todos los días están abiertos, se hacen cuando la persona quiera y en el orden
// que quiera, y lo guardado se puede editar siempre. Se sugiere seguir por el primer día sin completar.
export default function ChallengeApp() {
  const c = useChallengeProgress(challenge);
  const [picked, setPicked] = useState<number | null>(null);
  // Día al que se llegó con «Ir al día N»: su pregunta recibe el foco al aparecer.
  const [focusDay, setFocusDay] = useState<number | null>(null);

  const selected = picked ?? c.nextDay ?? 1;
  // La imagen muestra la profundidad alcanzada: basta con un día completado.
  const canShare = c.completedCount > 0;

  return (
    <>
      <div className="reto-layout">
        <div className="reto-primary">
          <section className="reto-commitment" aria-labelledby="compromiso-title">
            <p className="reto-kicker reto-kicker-gold" id="compromiso-title">
              Mi compromiso
            </p>
            <p className="reto-commitment-text">{challenge.commitment}</p>
            <p className="reto-commitment-note">{challenge.commitmentNote}</p>

            <NameField ready={c.ready} value={c.name} onChange={c.setName} />

            {c.saveFailed && (
              <p className="reto-warning" role="alert">
                No se pudo guardar en este dispositivo. Revisa que no estés en una ventana de incógnito y que el navegador
                permita guardar datos de este sitio.
              </p>
            )}

            <div className="reto-plan">
              <div className="reto-plan-head">
                <p className="reto-kicker">Mi reto</p>
                <p className="reto-plan-count">
                  {c.completedCount} de {challenge.totalDays} días completados
                </p>
              </div>

              <ol className="reto-dots" aria-label="Días del reto">
                {days.map((d) => {
                  const done = c.isCompleted(d.number);
                  const isNext = c.ready && d.number === c.nextDay;
                  return (
                    <li key={d.number}>
                      <button
                        className={`reto-dot ${done ? "is-done" : ""} ${isNext ? "is-next" : ""} ${selected === d.number ? "is-selected" : ""}`}
                        aria-pressed={selected === d.number}
                        aria-label={`Día ${d.number}, ${d.title}: ${done ? "completado" : isNext ? "sigue este" : "pendiente"}`}
                        onClick={() => {
                          setPicked(d.number);
                          setFocusDay(null);
                        }}
                      >
                        <span className="reto-dot-long">Día {d.number}</span>
                        <span className="reto-dot-short">{d.number}</span>
                        {isNext && <span className="reto-dot-badge">Sigue</span>}
                      </button>
                    </li>
                  );
                })}
              </ol>

              <DayPanel
                key={selected}
                day={selected}
                ready={c.ready}
                focusOnMount={focusDay === selected}
                entry={c.entries[selected]}
                draft={c.drafts[selected]}
                nextDay={c.nextDay}
                onDraft={(text) => c.setDraft(selected, text)}
                onDiscard={() => c.discardDraft(selected)}
                onSave={(text) => {
                  // Solo la primera vez que se completa el día (editarlo después no cuenta).
                  if (!c.isCompleted(selected)) medir("reto_dia_completado", { dia: selected, completados: c.completedCount + 1 });
                  c.save(selected, text);
                  // Se queda en el día que acaba de guardar, aunque el sugerido cambie.
                  setPicked(selected);
                }}
                onGoTo={(day) => {
                  setPicked(day);
                  setFocusDay(day);
                }}
              />
            </div>
          </section>

          <section className="reto-phrase" aria-label="Para recordar">
            <p className="reto-kicker">Para recordar</p>
            <blockquote>«{challenge.verse.text}»</blockquote>
            <p className="reto-phrase-ref">{challenge.verse.ref}</p>
          </section>
        </div>

        <aside className="reto-aside">
          <ProgressCard
            ready={c.ready}
            name={c.name}
            avatar={c.avatar}
            onAvatar={c.updateAvatar}
            completed={c.completedCount}
            canShare={canShare}
            onReset={() => {
              c.reset();
              setPicked(null);
            }}
          />
        </aside>
      </div>
    </>
  );
}

function NameField({ ready, value, onChange }: { ready: boolean; value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div className="reto-name">
      <label className="reto-field-label" htmlFor={id}>
        Nombre
      </label>
      <input
        id={id}
        className="reto-name-input"
        type="text"
        maxLength={32}
        autoComplete="name"
        value={ready ? value : ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Escribe tu nombre"
      />
    </div>
  );
}

function DayPanel({
  day,
  ready,
  focusOnMount,
  entry,
  draft,
  nextDay,
  onDraft,
  onDiscard,
  onSave,
  onGoTo,
}: {
  day: number;
  ready: boolean;
  focusOnMount: boolean;
  entry?: Entry;
  draft?: string;
  nextDay: number | null;
  onDraft: (text: string) => void;
  onDiscard: () => void;
  onSave: (text: string) => void;
  onGoTo: (day: number) => void;
}) {
  const data = days[day - 1];
  const id = useId();
  const [error, setError] = useState(false);
  const question = useRef<HTMLHeadingElement>(null);

  // Al cambiar de día con «Ir al día N» el panel se vuelve a montar: el foco pasa a la nueva pregunta
  // para que con teclado o lector de pantalla no se pierda el lugar.
  useEffect(() => {
    if (focusOnMount) question.current?.focus();
  }, [focusOnMount]);

  const editing = !entry || draft !== undefined;
  const text = draft ?? (entry ? entry.text : "");
  const enough = text.trim().length >= challenge.minNoteLength;

  const submit = () => {
    if (!enough) {
      setError(true);
      return;
    }
    onSave(text);
  };

  let footer: React.ReactNode;
  if (editing) {
    footer = (
      <div className="reto-day-action">
        {/* Hasta leer lo guardado no se puede escribir: la carga reemplazaría lo escrito. */}
        <button className="primary-btn" onClick={submit} disabled={!ready}>
          {entry ? "Guardar cambios" : "Marcar este día como completado"}
        </button>
        {entry && (
          <button className="secondary-btn" onClick={onDiscard}>
            Cancelar
          </button>
        )}
      </div>
    );
  } else {
    footer = (
      <div className="reto-day-action">
        <p className="reto-day-msg is-done">
          <Check weight="bold" aria-hidden="true" />
          {entry.completedOn ? `Completaste este día el ${formatLong(entry.completedOn)}.` : "Completaste este día."}
        </p>
        <button className="secondary-btn reto-edit-btn" onClick={() => onDraft(entry.text)}>
          <PencilSimple aria-hidden="true" weight="bold" /> Editar
        </button>
        {nextDay !== null && nextDay !== day && (
          <button className="secondary-btn reto-edit-btn" onClick={() => onGoTo(nextDay)}>
            Ir al día {nextDay} <ArrowRight aria-hidden="true" weight="bold" />
          </button>
        )}
      </div>
    );
  }

  return (
    <article className="reto-day-panel" aria-labelledby={`${id}-q`}>
      <p className="reto-kicker reto-kicker-gold">
        Día {data.number} · {data.title}
      </p>
      <h2 className="reto-question" id={`${id}-q`} ref={question} tabIndex={-1}>
        {data.question}
      </h2>
      <figure className="reto-verse">
        <blockquote>«{data.verse.text}»</blockquote>
        <figcaption>{data.verse.ref}</figcaption>
      </figure>

      {editing ? (
        <>
          <textarea
            id={`${id}-note`}
            className={`reto-note ${error && !enough ? "is-invalid" : ""}`}
            aria-label="Mi conversación con Dios"
            aria-describedby={`${id}-help`}
            aria-invalid={error && !enough}
            value={text}
            disabled={!ready}
            onChange={(e) => {
              onDraft(e.target.value);
              if (e.target.value.trim().length >= challenge.minNoteLength) setError(false);
            }}
            placeholder="Escribe lo que quieras decirle, con tus propias palabras..."
            rows={4}
          />
          <p className={`reto-note-help ${error && !enough ? "is-error" : ""}`} id={`${id}-help`} role={error && !enough ? "alert" : undefined}>
            {error && !enough
              ? `Escribe al menos una frase corta (mínimo ${challenge.minNoteLength} caracteres) para guardar el día.`
              : `Mínimo una frase corta (${challenge.minNoteLength} caracteres).`}
          </p>
        </>
      ) : (
        <div className="reto-saved">
          <p className="reto-field-label">Lo que le dije a Dios</p>
          <p className="reto-saved-text">{entry.text}</p>
        </div>
      )}

      {footer}
    </article>
  );
}

function ProgressCard({
  ready,
  name,
  avatar,
  onAvatar,
  completed,
  canShare,
  onReset,
}: {
  ready: boolean;
  name: string;
  avatar: Avatar;
  onAvatar: (patch: Partial<Avatar>) => void;
  completed: number;
  canShare: boolean;
  onReset: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [customizing, setCustomizing] = useState(false);
  const { card: shareCard, exporting, error: shareError, exportImage } = useShareImage();
  const level = riverLevelFor(completed);
  const next = nextRiverLevel(completed);
  const missing = next ? next.min - completed : 0;

  let hint: string;
  if (!next) hint = "Completaste los 7 días. ¡Llegaste a lo más profundo!";
  else if (!level) hint = "Completa un día para meter los pies al agua. Ve a tu ritmo.";
  else hint = `${missing === 1 ? "Falta 1 día" : `Faltan ${missing} días`} para llegar ${next.level === 4 ? "a un río para nadar" : next.title.toLowerCase()}.`;

  return (
    <section className="reto-side-card reto-depth" aria-labelledby="progreso-title">
      <p className="reto-kicker" id="progreso-title">
        Mi progreso
      </p>
      <div className="reto-depth-body">
        <DepthGauge completed={ready ? completed : 0} avatar={avatar} />
        <div className="reto-depth-info">
          <p className="reto-depth-level">{level ? level.title : "En la orilla"}</p>
          <p className="reto-depth-count">
            <strong>
              {completed} de {challenge.totalDays}
            </strong>{" "}
            días
          </p>
          <p className="reto-depth-hint">{hint}</p>
          <button className="reto-avatar-btn" onClick={() => setCustomizing(true)} disabled={!ready}>
            <TShirt aria-hidden="true" weight="bold" /> Personalizar
          </button>
        </div>
      </div>

      <div className="reto-depth-actions">
        <button className="primary-btn" onClick={() => exportImage(true)} disabled={!canShare || exporting}>
          <ShareNetwork aria-hidden="true" weight="bold" /> Compartir
        </button>
        <button className="secondary-btn" onClick={() => exportImage(false)} disabled={!canShare || exporting}>
          <DownloadSimple aria-hidden="true" weight="bold" /> Descargar
        </button>
      </div>
      {shareError ? (
        <p className="reto-error" role="alert">
          {shareError}
        </p>
      ) : (
        <p className="reto-depth-later">
          {canShare
            ? "Comparte la imagen con la profundidad a la que llegaste."
            : "Completa al menos un día para crear tu imagen."}
        </p>
      )}
      {canShare && (
        <div className="reto-card-offscreen" aria-hidden="true">
          <ShareCard ref={shareCard} name={name} avatar={avatar} completed={completed} />
        </div>
      )}

      {customizing && (
        <AvatarEditor
          avatar={avatar}
          level={riverLevelFor(completed)?.level ?? 0}
          onChange={onAvatar}
          onClose={() => setCustomizing(false)}
        />
      )}

      {completed > 0 && (
        <div className="reto-delete">
          {confirming ? (
            <>
              <p>Se borran tus días y lo que escribiste en este dispositivo. No se puede deshacer.</p>
              <div>
                <button
                  className="reto-link-btn is-danger"
                  onClick={() => {
                    onReset();
                    setConfirming(false);
                  }}
                >
                  Sí, borrar
                </button>
                <button className="reto-link-btn" onClick={() => setConfirming(false)}>
                  Cancelar
                </button>
              </div>
            </>
          ) : (
            <button className="reto-link-btn" onClick={() => setConfirming(true)}>
              Borrar mi progreso
            </button>
          )}
        </div>
      )}
    </section>
  );
}
