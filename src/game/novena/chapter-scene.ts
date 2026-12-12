import * as Phaser from "phaser";
import type { NovenaBus, ResolvedLine } from "./bus";
import { fenceRunsVertically, lettersToTiled } from "./greybox";
import { DIRS, MAIN_MAP, SOLID, allMaps, inZone, manhattan, mapOf, same, toGrid } from "./map";
import { DEPTH_TOP, MapView, ensureGreybox, tileTextureKey } from "./map-view";
import { prefersReducedMotion } from "./motion";
import { caseSets, choicesOf, currentTalk, flagList, matches } from "./rules";
import { gateGid, imageFiles, tileImageUrl, type TiledMap } from "./tiled";
import type { Action, Actor, Chapter, Choice, Exit, Flags, HerdConfig, Line, Lighting, Step, Tile } from "./types";

// Motor de un capítulo. Lee el guion (src/data/novena/capitulos/*) y lo vuelve jugable:
// dibuja el mapa, mueve al jugador por casillas, recorre los pasos y le pide a React
// que muestre diálogos y objetivos. No sabe nada de ningún capítulo en particular.
//
// Los mapas se dibujan siempre como mapas de Tiled (map-view.ts): el del arte, si el mapa tiene
// `art`, o uno armado con bloques de colores a partir de las letras (greybox.ts). Lo que se pisa
// sale siempre de las letras. Los personajes todavía son figuras de colores (makeFigure).

export const TILE = 16;
const STEP_MS = 150;
/** Cuánto tarda cada paso de un personaje que camina con `move`, si no se dice otra cosa. */
const MOVE_MS = 220;
const SHEEP_STEP_MS = 220;
/** Valores por defecto de los campos opcionales de `herd` (ver HerdConfig en types.ts). */
const HERD_DEFAULTS = { paceMs: 320, homing: 0.2, helpAfterMs: 45_000, helpRampMs: 60_000, wander: 0.2 };
/** Cuánto se aleja una oveja tranquila del lugar donde la dejaron, en casillas. */
const WANDER_RADIUS = 2;
/** Cuánto hay que mantener el dedo (o el clic) para caminar hacia él en vez de ir a un punto. */
const HOLD_MS = 220;
/** Tras cerrar un diálogo o una ventana, cuánto se ignoran los toques y teclas (el mismo toque no camina). */
const FREED_MS = 250;
/** Cuánto tiempo de juego (`playMs`) en un paso sin cumplirlo hasta que su pista (`hint`) aparece sola. */
const HINT_AFTER_MS = 60_000;
/** Lo más que suma un cuadro al tiempo de juego (ver `playMs`). */
const MAX_PLAY_DELTA_MS = 250;
/** Cada cuánto se revisa quién pasea, sigue su rutina o huye (ver `wander`, `routine` y `flee`). */
const AMBIENT_TICK_MS = 100;
/** Cuánto tarda cada paso al pasear o en una rutina, si el personaje no dice otra cosa (`pace`). */
const STROLL_MS = { person: 340, animal: 220 };
/** Cuánto se queda en una parada de su rutina, si no dice otra cosa (`wait`). */
const ROUTINE_WAIT_MS = 2500;
/** Si alguien no puede avanzar hacia su parada en este tiempo (le tapan el paso), sigue con la próxima. */
const ROUTINE_STUCK_MS = 4000;
/** Valores por defecto de `flee` (ver FleeConfig en types.ts). */
const FLEE_DEFAULTS = { radius: 3, tireMs: 15_000 };
/**
 * Lo que tarda en dar cada paso quien huye (paso y pausa), al principio y cansado del todo. Al principio
 * es más rápido que el jugador (STEP_MS); pasa a ser más lento hacia los dos tercios del cansancio.
 */
const FLEE_MS = { fresh: 100, tired: 300 };
/** Después de cuánto de quedarse quieto a su lado el jugador, los que pasean lo esperan (quiere hablarles). */
const IDLE_NEAR_MS = 350;

/**
 * Profundidades encima de los personajes: la neblina, la luz, los brillos, lo que flota y las marcas.
 * La neblina va debajo de la luz: de noche se oscurece con el mapa y las fogatas brillan a través.
 */
const DEPTH = { fog: DEPTH_TOP - 0.5, light: DEPTH_TOP, glow: DEPTH_TOP + 1, floating: DEPTH_TOP + 2, mark: DEPTH_TOP + 3, arrow: DEPTH_TOP + 4 };

/**
 * Neblina (ver `Fog` en types.ts): radio que se ve alrededor del jugador y color, por defecto; cuánto
 * tapa donde todavía no se vio (`alpha`: del todo, para que no se adivine el camino) y la bruma que
 * queda sobre lo ya visto (`haze`). `ms`: cuánto tarda la acción `fog` si no dice otra cosa.
 */
const FOG = { radius: 2.5, color: 0xdfe3e6, alpha: 1, haze: 0.5, ms: 1500 };

/**
 * Profundidad de quien camina, por sus pies (el borde de abajo de su casilla), igual que las piezas
 * de la capa `objetos` de Tiled. Medio punto más, para quedar encima de lo que está en su misma fila
 * (una flor, una alfombra) y debajo de lo que baja más (el tronco de un árbol en la fila de abajo).
 */
const footDepth = (centerY: number) => 10 + centerY + TILE / 2 + 0.5;

const LIGHT: Record<Lighting, { color: number; alpha: number }> = {
  day: { color: 0x000000, alpha: 0 },
  night: { color: 0x0a1430, alpha: 0.58 },
  glory: { color: 0xfff1c4, alpha: 0.22 },
};

/** Teclas de dirección, por `KeyboardEvent.code`. */
const KEY_DIRS: Record<string, Tile> = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};
/** Hasta cuántas casillas de distancia se ve el nombre de un personaje. */
const LABEL_RANGE = 3;

const center = (t: Tile) => ({ x: t[0] * TILE + TILE / 2, y: t[1] * TILE + TILE / 2 });

type Figure = Phaser.GameObjects.Container;
/** `map`: en qué mapa está. Se ve solo si no está oculto y el jugador está en ese mapa. */
type Person = { actor: Actor; map: string; tile: Tile; view: Figure; hidden: boolean; bob?: Phaser.Tweens.Tween };
/** `home`: donde la dejaron (al empezar o tras huir); tranquila, pasta cerca de ahí. */
type Sheep = { tile: Tile; home: Tile; view: Figure; penned: boolean; moving: boolean };
/**
 * Estado de quien pasea (`wander`), sigue una rutina (`routine`) o huye (`flee`).
 * - `home`: alrededor de dónde pasea. `stop`: la parada de la rutina hacia la que va.
 * - `waitUntil`: hasta cuándo se queda quieto. `stuckSince`: desde cuándo no puede avanzar.
 * - `chatting`: está en una parada con `chat`. `bubble`: el «…» que se ve si conversa con alguien.
 * - `chaseMs`: cuánto lo han perseguido (para cansarse). `fleeUntil`: cuándo puede dar el próximo paso
 *   huyendo (aparte de `waitUntil`: una pausa de paseo no lo deja quieto cuando el jugador se acerca).
 *   `tired`: ya no huye.
 */
type Stroll = {
  home: Tile;
  stop: number;
  waitUntil: number;
  moving: boolean;
  stuckSince: number;
  chatting: boolean;
  bubble?: Phaser.GameObjects.Text;
  chaseMs: number;
  fleeUntil: number;
  tired: boolean;
};

/**
 * Neblina de un mapa (ver `Fog`).
 * - `memory`: lo ya visto, despejado; donde no se vio, tapado. `view`: lo que se dibuja: la bruma pareja,
 *   `memory` encima y el círculo despejado alrededor del jugador.
 * - `seen`: casillas ya vistas (`y * ancho + x`). `on`: si hay neblina ahora (la acción `fog` la cambia).
 * - `stampedAt` / `drawnAt`: dónde se despejó y se dibujó por última vez, para no repetir.
 */
type FogState = {
  radius: number;
  color: number;
  on: boolean;
  memory: Phaser.Textures.DynamicTexture;
  view: Phaser.GameObjects.RenderTexture;
  seen: Set<number>;
  stampedAt: string;
  drawnAt: string;
};

/**
 * `art`: los mapas de Tiled ya descargados, por id de mapa (solo los que tienen `art`; los demás se
 * arman con el greybox).
 */
export type SceneOptions = { chapter: Chapter; bus: NovenaBus; startAt?: string; art?: Record<string, TiledMap> };

/** Estado visible desde las pruebas y la consola (ver NovenaDebug). */
export type DebugState = {
  step: string | null;
  /** En qué mapa está el jugador ("main" es el principal). */
  map: string;
  goal: Step["goal"]["type"] | null;
  /**
   * Con quién hay que hablar: en `talk`, el de la meta; en `flags`, alguien cuyo diálogo de ahora
   * marca una bandera que falta (si hay). No se da si esa persona huye (`flee`): no se la alcanza
   * tocándola, así que se atrapa con `completeStep()`.
   */
  talkTo: string | null;
  /** Banderas marcadas. */
  flags: string[];
  busy: boolean;
  done: boolean;
  player: Tile;
  sheep: { penned: number; total: number };
};

/**
 * Herramientas de depuración que quedan en `window.__novena` solo en desarrollo.
 * Las usan las pruebas automáticas (tests/novena) para recorrer un capítulo sin jugarlo de verdad.
 * Es la única parte del motor que las pruebas tocan: si cambia, hay que actualizarlas.
 */
export type NovenaDebug = {
  scene: ChapterScene;
  state(): DebugState;
  /**
   * Cumple la meta del paso actual como si se hubiera jugado: `talk` habla con el personaje (si huye,
   * primero lo cansa), `reach` lleva al jugador a la zona, `herd` mete las ovejas al corral y `flags`
   * habla con quien marca una bandera que falta (o, si nadie, las marca de una vez). Si hace falta,
   * primero pasa al jugador al mapa donde está la persona o la zona. Devuelve false si en ese momento
   * no se puede (hay un diálogo o una escena, o la meta es `auto`).
   */
  completeStep(): boolean;
  /** Pone al jugador en una casilla, sin animación. */
  teleport(tile: Tile): void;
  /** Posición en pantalla (píxeles CSS, relativa a la ventana) del centro de una casilla. */
  screenPoint(tile: Tile): { x: number; y: number };
  /** Casilla donde está un personaje, o null si no está en el mapa donde está el jugador. */
  actorTile(id: string): Tile | null;
};

export class ChapterScene extends Phaser.Scene {
  private chapter: Chapter;
  private bus: NovenaBus;
  private startAt?: string;

  /** El mapa donde está el jugador, y la cuadrícula de cada mapa (la puerta del corral la cambia). */
  private mapId = MAIN_MAP;
  private grids = new Map<string, string[][]>();
  private grid: string[][] = [];
  /** Luz de cada mapa: la de su definición, hasta que una acción `lighting` la cambie. */
  private lightingOf = new Map<string, Lighting>();
  /** Lo que se dibuja de cada mapa. Se arma la primera vez que se entra. */
  private views = new Map<string, MapView>();
  private art: Record<string, TiledMap>;
  /** Imágenes que no se pudieron descargar. */
  private loadFailed: string[] = [];
  private overlay!: Phaser.GameObjects.Rectangle;
  private glows: Phaser.GameObjects.Image[] = [];
  /** Neblina de cada mapa que la tiene, armada la primera vez que se entra (ver `fogOf`). */
  private fogs = new Map<string, FogState>();

  private player!: Figure;
  private playerTile: Tile = [0, 0];
  private facing: Tile = [0, 1];
  private moving = false;
  private path: Tile[] = [];
  /** Adónde lleva `path`, para buscar otro camino si una oveja se cruza. */
  private pathGoals: Tile[] | null = null;
  private pendingTalk: Person | null = null;
  /** Una tecla de dirección que se soltó antes de que el juego la viera: igual cuenta como un paso. */
  private queuedDir: Tile | null = null;

  private people = new Map<string, Person>();
  private sheep: Sheep[] = [];
  private gateClosed = false;
  /** Flechas en el borde de la pantalla hacia las ovejas que no se ven. */
  private sheepArrows: Phaser.GameObjects.Triangle[] = [];
  /** Flechas en el borde de la pantalla hacia lo que hace avanzar el paso y no se ve (ver updateGoalArrows). */
  private goalArrows: Phaser.GameObjects.Triangle[] = [];
  /** Distancia de cada casilla al corral, caminando como oveja. */
  private penDistance: (t: Tile) => number = () => 0;
  private herdStartedAt = 0;
  /** Si ya se abrió `helpDialog` en este paso. */
  private herdHelpAnnounced = false;
  /** El dedo (o el mouse) que se mantiene apretado para caminar hacia él. */
  private hold: { pointer: Phaser.Input.Pointer; since: number } | null = null;

  private stepIndex = -1;
  /** Mientras hay diálogo o escena, el jugador no se mueve. */
  private busy = true;
  private done = false;
  /** Evita que la misma tecla que cerró un diálogo abra otro. */
  private idleSince = 0;
  /** Banderas marcadas en este capítulo (ver `set` / `unset` y la meta `flags`). */
  private flags = new Set<string>();
  /** Quienes acompañan al jugador (`join`), en orden: el primero va justo detrás. */
  private party: Person[] = [];
  /** Zoom respecto del normal (acción `zoom`). */
  private zoomFactor = 1;
  /** Si la pantalla quedó a oscuras con la acción `fade` "out". */
  private faded = false;
  /** Cuánto ocupa arriba la interfaz de React (barra y objetivo), en píxeles de pantalla. */
  private topInset = 0;
  /** Lo último que se avisó de lo que lleva el jugador, para no repetir. */
  private itemsKey = "";
  /**
   * Tiempo de juego, en ms: solo corre mientras el jugador puede moverse. No cuenta diálogos, escenas
   * ni el menú de pausa (con la escena en pausa, `update` no corre). Con este reloj se mide cuándo sale
   * la pista sola y cuándo empieza la ayuda de las ovejas.
   */
  private playMs = 0;
  /** En qué `playMs` empezó el paso actual y si ya se mostró su pista sola. */
  private stepStartedAt = 0;
  private hintShown = false;
  /** El «!» de cada personaje que hace avanzar el paso (ver refreshAlerts). */
  private alerts = new Map<Person, Phaser.GameObjects.Container>();
  /**
   * «Reducir movimiento» del sistema: sin destellos, la cámara salta en vez de deslizarse y no hay
   * rebotes ni brillos que laten (spec 07 §2).
   */
  private reduceMotion = prefersReducedMotion();
  /** Con quién se está hablando: mientras tanto no lleva «!». */
  private talkingWith: Person | null = null;
  /**
   * Si la meta del paso ya se cumplió y corren sus acciones `onDone`: nadie lleva «!» ni flecha, aunque
   * el paso todavía sea el mismo (si no, el «!» de una meta `talk` vuelve a salir en la escena).
   */
  private finishing = false;
  /** Marca en la casilla adonde va el jugador después de tocar el mapa. */
  private destMark?: Phaser.GameObjects.Rectangle;
  /** Quienes pasean, siguen una rutina o huyen, con su estado (ver `ambientTick`). */
  private strolls = new Map<Person, Stroll>();
  /** Cuándo dio el jugador su último paso: si está quieto al lado de alguien, ese alguien lo espera. */
  private lastStepAt = 0;

  private keys!: Record<"up" | "down" | "left" | "right" | "w" | "a" | "s" | "d", Phaser.Input.Keyboard.Key>;

  constructor(opts: SceneOptions) {
    super("chapter");
    this.chapter = opts.chapter;
    this.bus = opts.bus;
    this.startAt = opts.startAt;
    this.art = opts.art ?? {};
  }

  private get step(): Step | undefined {
    return this.chapter.steps[this.stepIndex];
  }

  // ───────── Montaje ─────────

  /** Descarga las imágenes de los tilesets de los mapas con arte (el greybox se dibuja en memoria). */
  preload() {
    const files = new Set(Object.values(this.art).flatMap(imageFiles));
    for (const file of files) if (!this.textures.exists(tileTextureKey(file))) this.load.image(tileTextureKey(file), tileImageUrl(file));
    this.load.on(Phaser.Loader.Events.PROGRESS, (p: number) => this.bus.emit("loadProgress", p));
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => this.loadFailed.push(String(file.src)));
  }

  create() {
    if (this.loadFailed.length) {
      this.bus.emit("loadError", this.loadFailed);
      return;
    }
    ensureGreybox(this);
    for (const [id, m] of allMaps(this.chapter)) {
      this.grids.set(id, toGrid(m.rows));
      this.lightingOf.set(id, m.lighting);
    }
    this.grid = this.grids.get(MAIN_MAP)!;

    for (const actor of this.chapter.actors) {
      // Los ángeles no llevan nombre encima (se presentan en el diálogo), ni los objetos ni los animales
      // de decoración.
      const kind = actor.floating ? "angel" : actor.kind === "object" ? "object" : actor.kind === "animal" ? "animal" : "person";
      const label = kind === "person" || ((kind === "object" || kind === "animal") && actor.talk) ? actor.name : undefined;
      const view = this.makeFigure(actor.color, kind, label);
      const person: Person = { actor, map: actor.map ?? MAIN_MAP, tile: [...actor.at], view, hidden: !!actor.hidden };
      this.place(view, actor.at, actor.floating);
      if (actor.floating && !person.hidden) this.startBob(person);
      this.people.set(actor.id, person);
      if (!actor.floating && (actor.wander || actor.routine?.length || actor.flee))
        this.strolls.set(person, { home: [...actor.at], stop: 0, waitUntil: 0, moving: false, stuckSince: 0, chatting: false, chaseMs: 0, fleeUntil: 0, tired: false });
    }

    this.playerTile = [...this.chapter.player.at];
    // El jugador no lleva nombre encima: ya sabe quién es, y así no tapa a los demás.
    this.player = this.makeFigure(this.chapter.player.color, "player");
    this.place(this.player, this.playerTile);
    this.updateLabels();

    for (const at of this.chapter.herd?.sheep ?? []) {
      const s: Sheep = { tile: [...at], home: [...at], view: this.makeFigure(0xf4f1e8, "sheep"), penned: false, moving: false };
      this.place(s.view, s.tile);
      this.sheep.push(s);
      const arrow = this.add.triangle(0, 0, 0, -6, 11, 0, 0, 6, 0xf4f1e8).setStrokeStyle(2, 0x10182c).setDepth(DEPTH.arrow).setVisible(false);
      this.sheepArrows.push(arrow);
    }
    if (this.chapter.herd) this.penDistance = this.measurePenDistance();

    // Luz: una capa de color encima del mapa (y un brillo sobre cada fogata, en enterMap).
    this.overlay = this.add.rectangle(0, 0, TILE, TILE, 0x000000, 0).setOrigin(0).setDepth(DEPTH.light);

    const cam = this.cameras.main;
    cam.setRoundPixels(true);
    this.fitZoom();
    this.enterMap();
    cam.startFollow(this.player, true, 0.2, 0.2);
    this.scale.on("resize", this.fitZoom, this);

    this.setupInput();

    // React pausa el juego mientras hay una ventana abierta (por ejemplo, «¿Salir del capítulo?»).
    const offPause = this.bus.on("pause", (paused) => {
      if (paused) return this.scene.pause();
      this.scene.resume();
      this.idleSince = this.time.now;
    });
    this.events.once(Phaser.Scenes.Events.DESTROY, offPause);
    // Si la pidió desde el menú, queda a la vista como si hubiera salido sola.
    const offHintAsked = this.bus.on("hintAsked", () => {
      if (this.done) return;
      this.hintShown = true;
      this.emitHint();
    });
    this.events.once(Phaser.Scenes.Events.DESTROY, offHintAsked);
    // La barra y el objetivo de arriba tapan el mapa: la cámara deja ese espacio libre. React pudo
    // avisarlo antes de que la escena existiera: se toma el último valor.
    this.topInset = this.bus.last("hudInset") ?? 0;
    this.fitBounds();
    const offInset = this.bus.on("hudInset", (px) => {
      this.topInset = px;
      this.fitBounds();
    });
    this.events.once(Phaser.Scenes.Events.DESTROY, offInset);

    // Para depurar desde la consola del navegador y para las pruebas: window.__novena
    if (process.env.NODE_ENV !== "production") {
      const w = window as unknown as { __novena?: NovenaDebug };
      w.__novena = this.debugApi();
      this.events.once(Phaser.Scenes.Events.DESTROY, () => {
        if (w.__novena?.scene === this) delete w.__novena;
      });
    }

    const herd = this.chapter.herd;
    if (herd) this.time.addEvent({ delay: herd.paceMs ?? HERD_DEFAULTS.paceMs, loop: true, callback: this.sheepTick, callbackScope: this });
    if (this.strolls.size) this.time.addEvent({ delay: AMBIENT_TICK_MS, loop: true, callback: this.ambientTick, callbackScope: this });

    // Atajo de desarrollo: empezar en un paso dando por hechos los anteriores.
    let start = 0;
    if (this.startAt) {
      const i = this.chapter.steps.findIndex((s) => s.id === this.startAt);
      if (i > 0) {
        this.chapter.steps.slice(0, i).forEach((s) => this.skipStep(s));
        start = i;
      }
    }
    // React muestra la portada del capítulo mientras carga. Cuando la escena ya se dibujó una vez
    // avisa `ready`, y la historia empieza recién cuando React avisa `start` (al irse la portada).
    void this.bus.once("start").then(() => this.progress(() => this.goToStep(start)));
    this.game.events.once(Phaser.Core.Events.POST_RENDER, () => this.bus.emit("ready"));
  }

  /** Lo que se dibuja de un mapa: se arma la primera vez que se entra y después se reutiliza. */
  private viewOf(id: string) {
    let view = this.views.get(id);
    if (!view) {
      const data = this.art[id] ?? lettersToTiled(mapOf(this.chapter, id)?.rows ?? []);
      view = new MapView(this, `nv-map:${id}`, data);
      this.views.set(id, view);
    }
    return view;
  }

  /** Zoom de la cámara: el normal por el de la acción `zoom` (1 si no hubo). */
  private fitZoom() {
    this.cameras.main.setZoom(this.baseZoom() * this.zoomFactor);
    this.fitBounds();
  }

  /** Zoom entero para que los píxeles se vean nítidos: ×2 en el celular, más en pantallas grandes. */
  private baseZoom() {
    const { width, height } = this.scale.gameSize;
    return Math.max(2, Math.floor(Math.min(width, height) / (TILE * 14)));
  }

  /**
   * Límites de la cámara: el mapa, más un margen arriba del alto de la barra y el objetivo, para que
   * ni el jugador ni lo que está en el borde de arriba del mapa queden debajo. Si el mapa es más
   * chico que la pantalla (una casa), queda centrado en el espacio libre.
   */
  private fitBounds(zoom = this.cameras.main.zoom) {
    const cam = this.cameras.main;
    const mapW = (this.grid[0]?.length ?? 0) * TILE;
    const mapH = this.grid.length * TILE;
    const top = this.topInset / zoom;
    const w = Math.max(mapW, cam.width / zoom);
    const h = Math.max(mapH + top, cam.height / zoom);
    cam.setBounds((mapW - w) / 2, -top + (mapH + top - h) / 2, w, h);
  }

  /** Arma lo que depende del mapa actual: suelo, luz, fogatas, cámara y quién se ve. */
  private enterMap() {
    for (const [id, view] of this.views) if (id !== this.mapId) view.setVisible(false);
    this.viewOf(this.mapId).setVisible(true);
    const mode = this.lightingOf.get(this.mapId) ?? "day";
    const light = LIGHT[mode];
    this.overlay.setSize(this.grid[0].length * TILE, this.grid.length * TILE).setFillStyle(light.color, light.alpha);
    for (const g of this.glows) {
      this.tweens.killTweensOf(g);
      g.destroy();
    }
    this.glows = [];
    this.grid.forEach((row, y) =>
      row.forEach((c, x) => {
        if (c !== "*") return;
        const { x: cx, y: cy } = center([x, y]);
        // Luz suave que se desvanece hacia los bordes; va sobre la capa de noche para iluminar.
        const glow = this.add.image(cx, cy, this.glowTexture()).setDepth(DEPTH.glow).setTint(0xffa040).setAlpha(0.32);
        glow.setDisplaySize(TILE * 8, TILE * 8).setBlendMode(Phaser.BlendModes.ADD);
        const base = glow.scale;
        if (!this.reduceMotion)
          this.tweens.add({ targets: glow, alpha: 0.22, scale: base * 0.94, duration: 700, yoyo: true, repeat: -1, ease: "Sine.inOut" });
        this.glows.push(glow);
      }),
    );
    this.setGlows(mode);
    for (const [id, f] of this.fogs) if (id !== this.mapId) f.view.setVisible(false);
    const fog = this.fogOf(this.mapId);
    if (fog) {
      fog.view.setVisible(fog.on).setAlpha(1);
      fog.drawnAt = "";
      this.updateFog();
    }
    this.fitBounds();
    for (const p of this.people.values()) p.view.setVisible(this.isHere(p)).setAlpha(1);
    for (const s of this.sheep) s.view.setVisible(this.mapId === MAIN_MAP);
    this.updateLabels();
  }

  /** Si una persona se ve ahora: no está oculta y está en el mapa del jugador. */
  private isHere(p: Person) {
    return !p.hidden && p.map === this.mapId;
  }

  /** Cambia de mapa al instante y pone al jugador en `at`. */
  private switchMap(id: string, at: Tile) {
    const grid = this.grids.get(id);
    if (!grid) return console.warn(`[novena] No existe el mapa «${id}»`);
    this.mapId = id;
    this.grid = grid;
    this.teleportPlayer(at);
    // Los que acompañan llegan con el jugador, a su lado si hay lugar. Nunca sobre una salida: taparían
    // la puerta (tocarla les hablaría en vez de cruzarla). Si no hay lugar, quedan con el jugador.
    const free = DIRS.map(([dx, dy]): Tile => [at[0] + dx, at[1] + dy]).filter(
      (t) => !SOLID.has(this.tileAt(t)) && !this.blockerAt(t) && !this.exitAt(t) && !this.sheepAt(t),
    );
    this.party.forEach((p, i) => {
      p.map = id;
      p.tile = [...(free[i] ?? at)];
      this.place(p.view, p.tile, p.actor.floating);
    });
    this.enterMap();
    this.cameras.main.startFollow(this.player, true, 0.2, 0.2);
    // La pista puede ser otra en este mapa (ver `Step.hint`).
    if (!this.done) this.emitHint();
  }

  /** La pista del paso actual para el mapa donde está el jugador, si tiene. */
  private currentHint(): string | null {
    const hint = this.step?.hint;
    if (!hint) return null;
    return typeof hint === "string" ? hint : (hint[this.mapId] ?? null);
  }

  /** Durante la escena que cierra un paso no hay pista: el paso ya se cumplió (tampoco al cambiar de mapa en ella). */
  private emitHint() {
    if (this.finishing) return this.bus.emit("hint", { text: null, show: false });
    this.bus.emit("hint", { text: this.currentHint(), show: this.hintShown });
  }

  /** Cambia de mapa con un fundido a oscuro (si la pantalla ya está a oscuras por `fade`, sin fundido). */
  private async travel(id: string, at: Tile) {
    if (this.faded) return this.switchMap(id, at);
    const cam = this.cameras.main;
    cam.fadeOut(220, 11, 16, 32);
    await this.wait(220);
    this.switchMap(id, at);
    cam.fadeIn(220, 11, 16, 32);
    await this.wait(220);
  }

  /** La salida que hay en esta casilla del mapa actual, si hay. */
  private exitAt(t: Tile): Exit | undefined {
    return mapOf(this.chapter, this.mapId)?.exits?.find((e) => same(e.at, t));
  }

  /** Si la meta es `reach` y el jugador está en la zona (y en su mapa). */
  private reachMet() {
    const goal = this.step?.goal;
    return goal?.type === "reach" && (goal.map ?? MAIN_MAP) === this.mapId && inZone(this.playerTile, goal.zone);
  }

  private setupInput() {
    const kb = this.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = kb.addKeys({ up: K.UP, down: K.DOWN, left: K.LEFT, right: K.RIGHT, w: K.W, a: K.A, s: K.S, d: K.D }) as typeof this.keys;
    const interact = () => {
      if (this.busy || this.moving || this.justFreed()) return;
      const target = this.keyboardTarget();
      if (target) void this.talkTo(target);
    };
    // Una pulsación muy corta puede soltarse antes del siguiente cuadro y `isDown` no la vería.
    kb.on("keydown", (e: KeyboardEvent) => {
      const dir = KEY_DIRS[e.code];
      if (dir && !e.repeat && !this.busy) this.queuedDir = dir;
    });
    kb.on("keydown-SPACE", interact);
    kb.on("keydown-ENTER", interact);
    kb.on("keydown-E", interact);

    // Tocar un punto lleva hasta ahí; mantener el dedo camina hacia él mientras no se suelte
    // (sirve para arrear ovejas en el celular).
    const release = () => (this.hold = null);
    this.input.on("pointerup", release);
    this.input.on("pointerupoutside", release);
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
      // El toque que cerró un diálogo o una ventana no cuenta como toque en el mapa.
      if (this.busy || this.justFreed()) return;
      const tile = this.pointerTile(p);
      // Si hay más de uno en la casilla (un ángel encima de alguien), se toca al que tiene algo que decir.
      // Sobre una salida, los que acompañan no cuentan: tocar la puerta es para cruzarla, aunque uno
      // de ellos haya quedado encima (por ejemplo, tras probar una puerta cerrada). Bajo la neblina no
      // hay nadie que tocar: no se ve.
      const here = this.seenAt(tile) ? this.peopleAt(tile).filter((x) => !(this.party.includes(x) && this.exitAt(tile))) : [];
      const person = this.bestToTalk(here) ?? here[0];
      this.hold = person ? null : { pointer: p, since: this.time.now };
      if (person) {
        const goals = DIRS.map(([dx, dy]): Tile => [person.tile[0] + dx, person.tile[1] + dy]).filter((t) => this.walkable(t));
        // Al lado, o encima si flota (no tapa el paso): se le habla sin moverse.
        if (same(person.tile, this.playerTile) || goals.some((g) => same(g, this.playerTile))) this.clearPath();
        else {
          const route = this.findPath(goals, true);
          if (!route) return;
          this.path = route;
          this.pathGoals = goals;
        }
        this.pendingTalk = person;
        this.tapMark(person.tile);
      } else if (!this.seenAt(tile)) {
        // Bajo la neblina: camina por lo ya visto hasta lo más cerca de ahí. Más allá hay que ir a pie.
        this.tapMark(tile);
        const edge = this.nearestSeen(tile);
        const route = edge && this.findPath([edge], true);
        if (!edge || !route?.length) return;
        this.path = route;
        this.pathGoals = [edge];
        this.pendingTalk = null;
        this.showDestination(edge);
      } else if (this.walkable(tile)) {
        const route = this.findPath([tile], true);
        if (!route) return;
        this.path = route;
        this.pathGoals = [tile];
        this.pendingTalk = null;
        this.tapMark(tile);
        if (route.length) this.showDestination(tile);
      }
    });
  }

  // ───────── Bucle ─────────

  update(_time: number, delta: number) {
    // Tope por cuadro: si el navegador se trabó o la pestaña estuvo oculta, no se suma ese salto.
    if (!this.busy && !this.done) this.playMs += Math.min(delta, MAX_PLAY_DELTA_MS);
    this.views.get(this.mapId)?.update(this.time.now);
    this.updateFog();
    this.updateSheepArrows();
    this.updateGoalArrows();
    this.placeAlerts();
    this.placeBubbles();
    // Si en este mapa el paso no tiene pista, espera: sale apenas se entre a uno que sí tenga.
    if (!this.hintShown && !this.done && this.playMs - this.stepStartedAt >= HINT_AFTER_MS && this.currentHint()) {
      this.hintShown = true;
      this.emitHint();
    }
    if (this.busy || this.moving) return;
    const k = this.keys;
    const held: Tile | null =
      k.up.isDown || k.w.isDown ? [0, -1] : k.down.isDown || k.s.isDown ? [0, 1] : k.left.isDown || k.a.isDown ? [-1, 0] : k.right.isDown || k.d.isDown ? [1, 0] : this.queuedDir;
    this.queuedDir = null;
    if (held) {
      this.clearPath();
      this.tryStep(held);
      return;
    }
    if (this.hold?.pointer.isDown && this.time.now - this.hold.since >= HOLD_MS) {
      this.clearPath();
      this.stepTowards(this.pointerTile(this.hold.pointer));
      return;
    }
    const next = this.path.shift();
    if (next) {
      if (this.tryStep([next[0] - this.playerTile[0], next[1] - this.playerTile[1]])) return;
      // Algo se cruzó (una oveja): se busca otro camino al mismo destino; si no hay, se detiene.
      const route = this.pathGoals && this.findPath(this.pathGoals, true);
      if (route?.length) this.path = route;
      else this.clearPath();
      return;
    }
    this.pathGoals = null;
    this.hideDestination();
    const target = this.pendingTalk;
    if (target) {
      this.pendingTalk = null;
      if (manhattan(target.tile, this.playerTile) <= 1) void this.talkTo(target);
    }
  }

  private pointerTile(p: Phaser.Input.Pointer): Tile {
    const w = this.cameras.main.getWorldPoint(p.x, p.y);
    return [Math.floor(w.x / TILE), Math.floor(w.y / TILE)];
  }

  /** Un paso hacia una casilla: primero por el eje más largo y, si está cerrado, por el otro. */
  private stepTowards(target: Tile) {
    const dx = target[0] - this.playerTile[0];
    const dy = target[1] - this.playerTile[1];
    if (!dx && !dy) return;
    const horizontal: Tile = [Math.sign(dx), 0];
    const vertical: Tile = [0, Math.sign(dy)];
    const [first, second] = Math.abs(dx) >= Math.abs(dy) ? [horizontal, vertical] : [vertical, horizontal];
    if (!this.tryStep(first) && (second[0] || second[1])) this.tryStep(second);
  }

  private clearPath() {
    this.path = [];
    this.pathGoals = null;
    this.pendingTalk = null;
    this.hideDestination();
  }

  /** Deja marcada la casilla de destino mientras el jugador camina hacia ella. */
  private showDestination(t: Tile) {
    this.hideDestination();
    const { x, y } = center(t);
    // Debajo de las figuras (que van de 10 en adelante): al llegar, el jugador la tapa.
    this.destMark = this.add.rectangle(x, y, TILE - 4, TILE - 4).setStrokeStyle(1.5, 0xfff1c4, 0.9).setDepth(9);
    if (!this.reduceMotion) this.tweens.add({ targets: this.destMark, alpha: 0.35, duration: 500, yoyo: true, repeat: -1, ease: "Sine.inOut" });
  }

  private hideDestination() {
    if (this.destMark) this.tweens.killTweensOf(this.destMark);
    this.destMark?.destroy();
    this.destMark = undefined;
  }

  private tryStep(dir: Tile) {
    this.facing = dir;
    this.drawFacing();
    const to: Tile = [this.playerTile[0] + dir[0], this.playerTile[1] + dir[1]];
    if (!this.walkable(to) || this.sheepAt(to)) return false;
    this.lastStepAt = this.time.now;
    this.followPlayer(this.playerTile);
    this.playerTile = to;
    this.moving = true;
    const c = center(to);
    this.tweens.add({
      targets: this.player,
      x: c.x,
      y: c.y,
      duration: STEP_MS,
      onUpdate: () => this.player.setDepth(footDepth(this.player.y)),
      onComplete: () => {
        this.moving = false;
        this.afterPlayerMove();
      },
    });
    return true;
  }

  private afterPlayerMove() {
    this.updateLabels();
    // Si mientras caminaba empezó una escena (por ejemplo, el diálogo de ayuda de las ovejas), no se
    // empieza otra encima: dos `progress` a la vez dejarían libre al jugador con la escena abierta.
    if (this.busy) return;
    const exit = this.exitAt(this.playerTile);
    if (exit && matches(exit.when, this.step?.id, this.flags)) {
      void this.progress(async () => {
        await this.travel(exit.to, exit.arrive);
        if (this.reachMet()) await this.finishStep();
      });
      return;
    }
    if (exit?.closed) void this.progress(() => this.say(exit.closed!));
    else if (this.reachMet()) void this.progress(() => this.finishStep());
    else this.checkHerd();
  }

  // ───────── Pasos y acciones ─────────

  /** Si el juego se acaba de liberar (se cerró un diálogo o una ventana): ese mismo toque o tecla no cuenta. */
  private justFreed() {
    return this.time.now - this.idleSince < FREED_MS;
  }

  private async progress(fn: () => Promise<void>) {
    this.busy = true;
    this.clearPath();
    this.queuedDir = null;
    try {
      await fn();
    } finally {
      if (!this.done) this.busy = false;
      this.idleSince = this.time.now;
    }
  }

  private async goToStep(i: number) {
    this.stepIndex = i;
    const step = this.step;
    if (!step) {
      // Si el guion terminó a oscuras, se vuelve a ver antes del cierre.
      if (this.faded) {
        this.faded = false;
        this.cameras.main.fadeIn(300, 11, 16, 32);
      }
      this.done = true;
      this.refreshAlerts();
      this.bus.emit("hint", { text: null, show: false });
      this.bus.emit("objective", null);
      this.bus.emit("complete");
      return;
    }
    this.bus.emit("step", step.id);
    this.showObjective();
    this.stepStartedAt = this.playMs;
    this.hintShown = false;
    this.emitHint();
    this.refreshAlerts();
    if (step.goal.type === "herd") {
      this.herdStartedAt = this.playMs;
      this.herdHelpAnnounced = false;
    }
    if (step.onStart) await this.run(step.onStart);
    const goal = step.goal;
    if (goal.type === "auto" || this.reachMet()) return this.finishStep();
    if (goal.type === "herd" && this.herdComplete()) return this.finishStep();
    if (this.flagsGoalMet()) return this.finishStep();
  }

  private async finishStep() {
    const step = this.step;
    this.bus.emit("objective", null);
    this.finishing = true;
    this.emitHint();
    this.refreshAlerts();
    try {
      if (step?.onDone) await this.run(step.onDone);
    } finally {
      this.finishing = false;
    }
    await this.goToStep(this.stepIndex + 1);
  }

  private showObjective() {
    const text = this.step?.objective;
    if (!text) return this.bus.emit("objective", null);
    const goal = this.step?.goal;
    const [n, total] =
      goal?.type === "flags" ? [goal.all.filter((f) => this.flags.has(f)).length, goal.all.length] : [this.sheep.filter((s) => s.penned).length, this.sheep.length];
    this.bus.emit("objective", text.replace("{n}", String(n)).replace("{total}", String(total)));
  }

  private async talkTo(person: Person) {
    const talk = currentTalk(person.actor, this.step?.id, this.flags);
    if (!talk) return;
    this.faceTowards(person.tile);
    // Al empezar a hablar, su «!» se va. Si al terminar sigue haciendo avanzar el paso (por
    // ejemplo, se eligió una respuesta que no era), vuelve a aparecer.
    this.talkingWith = person;
    this.refreshAlerts();
    await this.progress(async () => {
      try {
        await this.say(talk.dialog);
        this.setFlags(talk.set, true);
        this.setFlags(talk.unset, false);
        if (talk.do) await this.run(talk.do);
      } finally {
        this.talkingWith = null;
      }
      const goal = this.step?.goal;
      if ((goal?.type === "talk" && goal.actor === person.actor.id) || this.flagsGoalMet()) await this.finishStep();
      else this.refreshAlerts();
    });
  }

  private setFlags(flags: Flags | undefined, on: boolean) {
    const list = flagList(flags);
    if (!list.length) return;
    for (const f of list) {
      if (on) this.flags.add(f);
      else this.flags.delete(f);
    }
    if (this.step?.goal.type === "flags") this.showObjective();
    this.showItems();
    this.refreshAlerts();
  }

  /** Le avisa a React qué lleva el jugador (los `items` con su bandera marcada), si cambió. */
  private showItems() {
    const carried = (this.chapter.items ?? []).filter((i) => this.flags.has(i.flag));
    const key = carried.map((i) => i.flag).join("|");
    if (key === this.itemsKey) return;
    this.itemsKey = key;
    this.bus.emit(
      "items",
      carried.map(({ name, color, hint }) => ({ name, color, hint })),
    );
  }

  /** Si la meta del paso es `flags` y ya están todas marcadas. */
  private flagsGoalMet() {
    const goal = this.step?.goal;
    return goal?.type === "flags" && goal.all.every((f) => this.flags.has(f));
  }

  private async run(actions: Action[]) {
    for (const a of actions) await this.runAction(a);
  }

  private async runAction(a: Action) {
    if (a.when && !matches(a.when, this.step?.id, this.flags)) return;
    const cam = this.cameras.main;
    switch (a.type) {
      case "say":
        return this.say(a.dialog);
      case "set":
      case "unset":
        return this.setFlags(a.flag, a.type === "set");
      case "show":
      case "hide": {
        const show = a.type === "show";
        const people = this.peopleIn(a.actor);
        for (const p of people) {
          p.hidden = !show;
          if (show) {
            p.view.setVisible(this.isHere(p)).setAlpha(0);
            if (p.actor.floating) this.startBob(p);
          }
        }
        this.refreshAlerts();
        await this.tweenAsync({ targets: people.map((p) => p.view), alpha: show ? 1 : 0, duration: 450 });
        if (!show)
          for (const p of people) {
            p.view.setVisible(false);
            p.bob?.stop();
          }
        return;
      }
      case "flash": {
        // Con «reducir movimiento» no hay destello (puede molestar): solo la pausa.
        if (this.reduceMotion) return this.wait(300);
        const c = Phaser.Display.Color.IntegerToColor(a.color ?? 0xffffff);
        cam.flash(700, c.red, c.green, c.blue);
        return this.wait(700);
      }
      case "lighting": {
        const l = LIGHT[a.mode];
        this.lightingOf.set(this.mapId, a.mode);
        this.setGlows(a.mode);
        // Se pasa del velo de antes al nuevo mezclando color y transparencia a la vez: si solo cambiara
        // la transparencia, el color nuevo saltaría al primer cuadro con la intensidad de la luz anterior
        // (de noche a gloria, un velo crema más fuerte que el final, que después se aclara).
        const from = { color: Phaser.Display.Color.IntegerToColor(this.overlay.fillColor), alpha: this.overlay.fillAlpha };
        const to = Phaser.Display.Color.IntegerToColor(l.color);
        const mix = (t: number) => {
          const alpha = from.alpha + (l.alpha - from.alpha) * t;
          // Cada color pesa según cuánto se ve (premultiplicado), para que no aparezca un tono intermedio raro.
          const channel = (c0: number, c1: number) =>
            alpha > 0 ? Math.round(((1 - t) * c0 * from.alpha + t * c1 * l.alpha) / alpha) : c1;
          const color = Phaser.Display.Color.GetColor(channel(from.color.red, to.red), channel(from.color.green, to.green), channel(from.color.blue, to.blue));
          this.overlay.setFillStyle(color, alpha);
        };
        const progress = { t: 0 };
        await this.tweenAsync({ targets: progress, t: 1, duration: a.ms ?? 900, onUpdate: () => mix(progress.t) } as Phaser.Types.Tweens.TweenBuilderConfig);
        mix(1);
        return;
      }
      case "pan": {
        cam.stopFollow();
        const { x, y } = center(a.to);
        if (this.reduceMotion) {
          cam.centerOn(x, y);
          return this.wait(300);
        }
        const ms = a.ms ?? 900;
        cam.pan(x, y, ms, "Sine.easeInOut");
        return this.wait(ms);
      }
      case "follow":
        if (!this.reduceMotion) {
          cam.pan(this.player.x, this.player.y, 600, "Sine.easeInOut");
          await this.wait(600);
        }
        cam.startFollow(this.player, true, 0.2, 0.2);
        return;
      case "wait":
        return this.wait(a.ms);
      case "sfx":
        if (this.cache.audio.exists(a.key)) this.sound.play(a.key);
        return;
      case "travel":
        return this.travel(a.map, a.at);
      case "fade": {
        // A oscuras queda así hasta un `fade` "in": entre medio se puede contar algo o cambiar de lugar.
        const ms = a.ms ?? 800;
        this.faded = a.mode === "out";
        if (this.faded) cam.fadeOut(ms, 11, 16, 32);
        else cam.fadeIn(ms, 11, 16, 32);
        return this.wait(ms);
      }
      case "move":
        return this.moveActor(a.actor, a.to, a.ms ?? MOVE_MS);
      case "join":
      case "leave":
        for (const p of this.peopleIn(a.actor)) this.setInParty(p, a.type === "join");
        return;
      case "zoom": {
        this.zoomFactor = a.to;
        const target = this.baseZoom() * a.to;
        if (this.reduceMotion) {
          cam.setZoom(target);
          this.fitBounds();
          return;
        }
        // Mientras cambia, los límites sirven para el zoom más alejado; al final se ajustan.
        this.fitBounds(Math.min(cam.zoom, target));
        const ms = a.ms ?? 900;
        cam.zoomTo(target, ms, "Sine.easeInOut");
        await this.wait(ms);
        this.fitBounds();
        return;
      }
      case "fog": {
        const f = this.fogOf(this.mapId, true);
        if (!f) return;
        const ms = a.ms ?? FOG.ms;
        if (a.on) {
          // Vuelve a tapar todo y aparece de a poco (si ya estaba, queda tapada de nuevo).
          this.coverFog(f);
          if (!f.on) f.view.setAlpha(0);
          f.on = true;
          f.view.setVisible(true);
          this.updateFog();
          return this.tweenAsync({ targets: f.view, alpha: 1, duration: ms });
        }
        if (!f.on) return;
        await this.tweenAsync({ targets: f.view, alpha: 0, duration: ms });
        f.on = false;
        f.view.setVisible(false);
        return;
      }
    }
  }

  /**
   * Abre un diálogo y espera a que se cierre. Si termina en una elección, aplica las banderas
   * de la respuesta elegida y sigue con su `next`, si tiene.
   */
  private async say(id: string) {
    for (let next: string | undefined = id; next; ) {
      const lines: Line[] | undefined = this.chapter.dialogs[next];
      if (!lines?.length) {
        console.warn(`[novena] No existe el diálogo «${next}»`);
        return;
      }
      const picked = await this.showLines(lines);
      const choice: Choice | undefined = picked === null ? undefined : choicesOf(lines)[picked];
      if (!choice) return;
      this.setFlags(choice.set, true);
      this.setFlags(choice.unset, false);
      next = choice.next;
    }
  }

  /** Le pide a React que muestre las líneas. Devuelve la respuesta elegida, o null si no había elección. */
  private showLines(lines: Line[]) {
    const resolved: ResolvedLine[] = lines.map(({ who, text, choices }) => {
      const extra = choices?.length ? { choices: choices.map((c) => c.text) } : {};
      if (who === "narrator") return { speaker: null, text, color: null, ...extra };
      if (who === "player") return { speaker: this.chapter.player.name, text, color: this.chapter.player.color, ...extra };
      const actor = this.people.get(who)?.actor;
      return { speaker: actor?.name ?? who, text, color: actor?.color ?? null, ...extra };
    });
    const closed = this.bus.once("dialogDone");
    this.bus.emit("dialog", resolved);
    return closed;
  }

  /** Para el atajo de desarrollo: deja el mundo como si el paso ya se hubiera jugado, sin diálogos. */
  private skipStep(step: Step) {
    const goal = step.goal;
    if (goal.type === "herd") this.penAllSheep();
    this.applyAtOnce(step.onStart, step.id);
    // La meta se da por cumplida: las banderas que pide quedan marcadas, y hablar con alguien
    // hace lo mismo que haría su diálogo (banderas y `do`).
    if (goal.type === "flags") this.setFlags(goal.all, true);
    // Si la meta estaba en otro mapa, el jugador queda allá (en la zona, o al lado de la persona).
    if (goal.type === "reach" && (goal.map ?? MAIN_MAP) !== this.mapId) {
      const tile = this.zoneTiles(goal.zone).find((t) => !SOLID.has(this.grids.get(goal.map ?? MAIN_MAP)?.[t[1]]?.[t[0]] ?? "#"));
      if (tile) this.switchMap(goal.map ?? MAIN_MAP, tile);
    }
    if (goal.type === "talk") {
      const person = this.people.get(goal.actor);
      if (person && person.map !== this.mapId) this.goNextTo(person);
      const talk = person && currentTalk(person.actor, step.id, this.flags);
      this.setFlags(talk?.set, true);
      this.setFlags(talk?.unset, false);
      this.applyAtOnce(talk?.do, step.id);
    }
    this.applyAtOnce(step.onDone, step.id);
  }

  /** Deja hecho, sin animación ni diálogos, lo que cambia el mundo en estas acciones (banderas, quién se ve, luz). */
  private applyAtOnce(actions: Action[] | undefined, stepId: string) {
    for (const a of actions ?? []) {
      if (!matches(a.when, stepId, this.flags)) continue;
      if (a.type === "set" || a.type === "unset") this.setFlags(a.flag, a.type === "set");
      else if (a.type === "show" || a.type === "hide") {
        for (const p of this.peopleIn(a.actor)) {
          p.hidden = a.type === "hide";
          p.view.setVisible(this.isHere(p)).setAlpha(1);
          if (!p.hidden && p.actor.floating) this.startBob(p);
        }
        this.refreshAlerts();
      } else if (a.type === "lighting") {
        const l = LIGHT[a.mode];
        this.lightingOf.set(this.mapId, a.mode);
        this.overlay.setFillStyle(l.color, l.alpha);
        this.setGlows(a.mode);
      } else if (a.type === "travel") this.switchMap(a.map, a.at);
      else if (a.type === "move") {
        if (a.actor === "player") this.teleportPlayer(a.to);
        else
          for (const p of this.peopleIn(a.actor)) {
            this.haltStroll(p);
            p.tile = [...a.to];
            this.place(p.view, p.tile, p.actor.floating);
            if (p.actor.floating && !p.hidden) this.startBob(p);
          }
      } else if (a.type === "join" || a.type === "leave") for (const p of this.peopleIn(a.actor)) this.setInParty(p, a.type === "join");
      else if (a.type === "zoom") {
        this.zoomFactor = a.to;
        this.fitZoom();
      } else if (a.type === "fog") {
        const f = this.fogOf(this.mapId, true);
        if (!f) continue;
        if (a.on) this.coverFog(f);
        f.on = a.on;
        f.view.setVisible(a.on).setAlpha(1);
        this.updateFog();
      }
    }
  }

  // ───────── Ovejas ─────────

  // Cómo se mueve una oveja en cada turno (cada `paceMs`):
  // - Si el jugador está a `fleeRadius` casillas o menos, huye. Prefiere alejarse en línea recta (así,
  //   empujarla desde atrás la lleva hacia adelante), evita pegarse a muros y cercas (si no, se desliza
  //   por el borde hasta una esquina) y, entre caminos parecidos, elige el lado del corral (`homing`).
  // - Si está tranquila (el jugador lejos), casi no se mueve: a veces da un paso al azar. No vuelve sola.
  // - Ayuda: desde `helpAfterMs`, la tendencia a ir hacia el corral al huir crece poco a poco durante
  //   `helpRampMs`. Al final, al acercarse a una oveja, esta va hacia el corral aunque tenga que pasar
  //   cerca del jugador; así nadie se queda trabado con una oveja en un rincón. Solo actúa al acercarse.
  // - Las que ya están en el corral se quedan adentro.
  private sheepTick() {
    const herd = this.chapter.herd;
    if (!herd || this.busy || this.mapId !== MAIN_MAP) return;
    const herding = this.step?.goal.type === "herd";
    const help = herding ? this.herdHelp(herd) : 0;
    // El diálogo de ayuda espera a que el jugador termine su paso (ver afterPlayerMove).
    if (help > 0 && !this.herdHelpAnnounced && !this.moving) {
      this.herdHelpAnnounced = true;
      if (herd.helpDialog) {
        void this.progress(() => this.say(herd.helpDialog!));
        return;
      }
    }
    for (const s of this.sheep) {
      if (s.moving) continue;
      const options = DIRS.map(([dx, dy]): Tile => [s.tile[0] + dx, s.tile[1] + dy]).filter(
        (t) => this.sheepCanGo(t) && (!s.penned || inZone(t, herd.pen)),
      );
      if (!options.length) continue;
      let choice: Tile | undefined;
      if (manhattan(s.tile, this.playerTile) <= herd.fleeRadius) {
        choice = this.fleeChoice(s, options, herd, help);
        if (choice) s.home = choice;
      } else if (Math.random() < (herd.wander ?? HERD_DEFAULTS.wander)) choice = this.wanderChoice(s, options, herd);
      if (choice) this.moveSheep(s, choice);
    }
  }

  /**
   * Paso de una oveja tranquila: pasta al azar cerca de donde la dejaron (sin irse ni volver al
   * corral) y sin meterse al lado del jugador. Si se alejó de más, vuelve hacia ese lugar.
   */
  private wanderChoice(s: Sheep, options: Tile[], herd: HerdConfig): Tile | undefined {
    const calm = options.filter((t) => manhattan(t, this.playerTile) > herd.fleeRadius);
    if (!calm.length) return undefined;
    if (s.penned) return Phaser.Utils.Array.GetRandom(calm);
    const near = calm.filter((t) => manhattan(t, s.home) <= WANDER_RADIUS);
    if (near.length) return Phaser.Utils.Array.GetRandom(near);
    return calm.sort((a, b) => manhattan(a, s.home) - manhattan(b, s.home))[0];
  }

  /** Cuánta ayuda hay ahora, de 0 (nada) a 1 (toda): crece desde `helpAfterMs` durante `helpRampMs`. */
  private herdHelp(herd: HerdConfig) {
    const after = herd.helpAfterMs ?? HERD_DEFAULTS.helpAfterMs;
    if (after <= 0) return 0;
    const elapsed = this.playMs - this.herdStartedAt - after;
    if (elapsed < 0) return 0;
    const ramp = herd.helpRampMs ?? HERD_DEFAULTS.helpRampMs;
    return ramp <= 0 ? 1 : Math.min(1, elapsed / ramp);
  }

  private fleeChoice(s: Sheep, options: Tile[], herd: HerdConfig, help: number): Tile | undefined {
    // La tendencia a ir hacia el corral empieza en `homing` y llega a 1 con la ayuda completa.
    const base = herd.homing ?? HERD_DEFAULTS.homing;
    const homing = base + (1 - base) * help;
    const [px, py] = this.playerTile;
    const d2 = (t: Tile) => (t[0] - px) ** 2 + (t[1] - py) ** 2;
    const now = d2(s.tile);
    // Cuántos lados de la casilla están cerrados (muro, árbol, cerca…).
    const walls = (t: Tile) => DIRS.filter(([dx, dy]) => SOLID.has(this.tileAt([t[0] + dx, t[1] + dy]))).length;
    const home = this.penDistance(s.tile);
    const score = (t: Tile) => {
      const towardPen = s.penned ? 0 : Math.sign(home - this.penDistance(t));
      // Con ayuda, ir hacia el corral pesa más que alejarse del jugador.
      return d2(t) - now - 1.5 * walls(t) + (3 * homing + 4 * help) * towardPen;
    };
    const pick = (tiles: Tile[]) => {
      if (!tiles.length) return undefined;
      const best = Math.max(...tiles.map(score));
      return Phaser.Utils.Array.GetRandom(tiles.filter((t) => score(t) === best));
    };
    // Nunca hacia el jugador… salvo que la ayuda ya haya empezado y sea el camino al corral
    // (así sale, por ejemplo, de un muro con el jugador al frente).
    const away = options.filter((t) => d2(t) > now);
    const homeward = help > 0 && !s.penned ? options.filter((t) => this.penDistance(t) < home && !away.includes(t)) : [];
    if (away.length || homeward.length) return pick([...away, ...homeward]);
    // …salvo que esté acorralada y el jugador encima: entonces se escabulle por el lado más abierto.
    return manhattan(s.tile, this.playerTile) <= 1 ? pick(options) : undefined;
  }

  /** Distancia de cada casilla al corral caminando (con la puerta abierta), para la tendencia a volver. */
  private measurePenDistance() {
    const pen = this.chapter.herd!.pen;
    const width = this.grid[0]?.length ?? 0;
    const key = (t: Tile) => t[1] * width + t[0];
    const dist = new Map<number, number>();
    const queue: Tile[] = [];
    for (let x = pen.x; x < pen.x + pen.w; x++)
      for (let y = pen.y; y < pen.y + pen.h; y++) {
        dist.set(key([x, y]), 0);
        queue.push([x, y]);
      }
    while (queue.length) {
      const cur = queue.shift()!;
      for (const [dx, dy] of DIRS) {
        const n: Tile = [cur[0] + dx, cur[1] + dy];
        if (dist.has(key(n)) || SOLID.has(this.tileAt(n)) || n[0] < 0 || n[1] < 0 || n[0] >= width) continue;
        dist.set(key(n), dist.get(key(cur))! + 1);
        queue.push(n);
      }
    }
    return (t: Tile) => dist.get(key(t)) ?? Infinity;
  }

  /** Flechas en el borde de la pantalla que apuntan a las ovejas que faltan y no se ven. */
  private updateSheepArrows() {
    if (!this.sheepArrows.length) return;
    const show = this.step?.goal.type === "herd" && !this.busy && this.mapId === MAIN_MAP;
    this.sheep.forEach((s, i) => this.pointEdgeArrow(this.sheepArrows[i], show && !s.penned ? s.view : null));
  }

  /**
   * Flechas amarillas en el borde de la pantalla hacia lo que hace avanzar el paso y no se ve: quien
   * tiene el «!» y la zona de una meta `reach`. Si está en otro mapa, apuntan a la salida que lleva allá.
   * No se ven durante los diálogos y las escenas.
   */
  private updateGoalArrows() {
    const points = this.busy || this.done ? [] : this.pointsOfInterest();
    while (this.goalArrows.length < points.length)
      this.goalArrows.push(this.add.triangle(0, 0, 0, -6, 11, 0, 0, 6, 0xffd84a).setStrokeStyle(2, 0x2a1d07).setDepth(DEPTH.arrow).setVisible(false));
    this.goalArrows.forEach((arrow, i) => this.pointEdgeArrow(arrow, points[i] ?? null));
  }

  /** Adónde apuntan las flechas de `updateGoalArrows`, en píxeles del mundo (sin repetir casillas). */
  private pointsOfInterest() {
    const tiles: Tile[] = [];
    const add = (t: Tile) => tiles.some((x) => same(x, t)) || tiles.push(t);
    const toward = (map: string, tile: Tile) => {
      if (map === this.mapId) return add(tile);
      const exit = mapOf(this.chapter, this.mapId)?.exits?.find((e) => e.to === map);
      if (exit) add(exit.at);
    };
    for (const p of this.talkTargets()) toward(p.map, p.tile);
    const goal = this.step?.goal;
    if (goal?.type === "reach") toward(goal.map ?? MAIN_MAP, [goal.zone.x + Math.floor(goal.zone.w / 2), goal.zone.y + Math.floor(goal.zone.h / 2)]);
    // A quien se mueve se lo sigue por su figura, no por su casilla.
    return tiles.map((t) => {
      const person = [...this.people.values()].find((p) => this.isHere(p) && same(p.tile, t));
      return person ? { x: person.view.x, y: person.view.y } : center(t);
    });
  }

  /**
   * Pone una flecha en el borde de la pantalla apuntando a un punto del mundo, o la oculta si el punto
   * se ve (o es null). Arriba deja lugar a la barra y al objetivo.
   */
  private pointEdgeArrow(arrow: Phaser.GameObjects.Triangle, point: { x: number; y: number } | null) {
    const cam = this.cameras.main;
    const view = cam.worldView;
    // Márgenes en píxeles de pantalla, pasados al mundo.
    const top = (Math.max(this.topInset, 60) + 12) / cam.zoom;
    const side = 18 / cam.zoom;
    if (!point) return void arrow.setVisible(false);
    const { x, y } = point;
    if (x >= view.x && x <= view.right && y >= view.y + top * 0.6 && y <= view.bottom) return void arrow.setVisible(false);
    const ax = Phaser.Math.Clamp(x, view.x + side, view.right - side);
    const ay = Phaser.Math.Clamp(y, view.y + top, view.bottom - side);
    arrow
      .setVisible(true)
      .setPosition(ax, ay)
      .setRotation(Math.atan2(y - ay, x - ax))
      .setScale(1 / cam.zoom)
      .setAlpha(this.reduceMotion ? 1 : 0.75 + 0.25 * Math.sin(this.time.now / 200));
  }

  private moveSheep(s: Sheep, to: Tile) {
    s.tile = to;
    s.moving = true;
    const c = center(to);
    s.view.setScale(to[0] < s.view.x / TILE ? -1 : 1, 1);
    this.tweens.add({
      targets: s.view,
      x: c.x,
      y: c.y,
      duration: SHEEP_STEP_MS,
      onUpdate: () => s.view.setDepth(footDepth(s.view.y)),
      onComplete: () => {
        s.moving = false;
        const herd = this.chapter.herd!;
        if (!s.penned && inZone(s.tile, herd.pen)) {
          s.penned = true;
          if (!this.reduceMotion) this.tweens.add({ targets: s.view, y: s.view.y - 4, duration: 120, yoyo: true });
          if (this.step?.goal.type === "herd") this.showObjective();
        }
        this.checkHerd();
      },
    });
  }

  private herdComplete() {
    return this.sheep.length > 0 && this.sheep.every((s) => s.penned) && this.gateClosed;
  }

  /** Cierra la puerta cuando todas están adentro y el jugador está afuera. */
  private checkHerd() {
    const herd = this.chapter.herd;
    if (!herd || this.busy || this.step?.goal.type !== "herd" || this.gateClosed) return;
    if (!this.sheep.every((s) => s.penned)) return;
    const playerInside = this.mapId === MAIN_MAP && (inZone(this.playerTile, herd.pen) || herd.gate.some((g) => same(g, this.playerTile)));
    if (playerInside) return this.bus.emit("objective", "Sal del corral para cerrar la puerta");
    this.closeGate();
    void this.progress(() => this.finishStep());
  }

  /**
   * Cierra la puerta del corral: sus casillas pasan a ser cerca y se dibuja ahí el bloque con la
   * propiedad `puerta` del mapa (en el greybox, el tramo de cerca que corresponde).
   */
  private closeGate() {
    if (this.gateClosed) return;
    const main = this.grids.get(MAIN_MAP)!;
    const gate = this.chapter.herd?.gate ?? [];
    for (const [x, y] of gate) main[y][x] = "f";
    this.gateClosed = true;
    const view = this.viewOf(MAIN_MAP);
    const data = this.art[MAIN_MAP] ?? lettersToTiled(this.chapter.map.rows);
    const at = (x: number, y: number) => main[y]?.[x] ?? "#";
    for (const [x, y] of gate) {
      const orientation = fenceRunsVertically(at, x, y) ? "vertical" : "horizontal";
      // Si el arte no trae el bloque de la puerta, va el tramo de cerca del greybox (el validador lo avisa).
      const own = gateGid(data, orientation);
      const fallback = lettersToTiled(["f"]);
      const piece = own ? view.addPiece(own, x * TILE, (y + 1) * TILE) : view.addPiece(gateGid(fallback, orientation)!, x * TILE, (y + 1) * TILE, undefined, undefined, fallback);
      piece?.setVisible(this.mapId === MAIN_MAP);
    }
  }

  private penAllSheep() {
    const pen = this.chapter.herd?.pen;
    if (!pen) return;
    this.sheep.forEach((s, i) => {
      this.tweens.killTweensOf(s.view);
      s.moving = false;
      s.tile = [pen.x + 1 + ((i * 2) % Math.max(1, pen.w - 2)), pen.y + 1 + Math.floor((i * 2) / Math.max(1, pen.w - 2))];
      s.penned = true;
      this.place(s.view, s.tile);
    });
    this.closeGate();
  }

  // ───────── Personajes que pasean, siguen una rutina o huyen ─────────

  // Cada AMBIENT_TICK_MS, y apenas termina cada paso, cada uno de `strolls` decide si da otro:
  // - Quien huye (`flee`, mientras su `when` se cumple y no se cansó) se aleja si el jugador está a
  //   `radius` casillas o menos, cada vez más lento. Mientras lo persiguen se cansa; al llegar a `tireMs`
  //   se queda quieto, jadeando, y se lo atrapa hablándole.
  // - Los demás (y quien huye, con el jugador lejos) pasean o siguen su rutina, salvo que haya una
  //   escena, tengan el «!», el jugador vaya a hablarles o esté quieto a su lado.
  // - Nadie pisa una salida entre mapas ni la casilla adonde el jugador va a dar su próximo paso. Solo se
  //   mueven los que están en el mapa del jugador; los demás esperan donde quedaron.
  private ambientTick() {
    const targets = this.talkTargets();
    for (const [p, s] of this.strolls) {
      // Quien huye se cansa mientras lo persiguen (el jugador cerca), también mientras corre; no
      // mientras el jugador hace otra cosa ni durante los diálogos.
      if (!this.busy && this.isHere(p) && this.runsAway(p)) {
        const radius = p.actor.flee!.radius ?? FLEE_DEFAULTS.radius;
        if (manhattan(p.tile, this.playerTile) <= radius + 3) s.chaseMs += AMBIENT_TICK_MS;
      }
      this.ambient(p, s, targets);
    }
  }

  /** Un turno de quien pasea, sigue su rutina o huye. */
  private ambient(p: Person, s: Stroll, targets: Person[]) {
    if (s.moving || s.tired || !this.isHere(p) || this.party.includes(p)) return;
    const now = this.time.now;
    if (this.runsAway(p)) {
      if (this.busy) return;
      const flee = p.actor.flee!;
      const radius = flee.radius ?? FLEE_DEFAULTS.radius;
      const dist = manhattan(p.tile, this.playerTile);
      const tireMs = flee.tireMs ?? FLEE_DEFAULTS.tireMs;
      if (s.chaseMs >= tireMs) return this.tire(p, s);
      if (dist <= radius) {
        if (now < s.fleeUntil) return;
        // Paso y pausa: rápido al principio; se pone más lento que el jugador hacia los dos tercios.
        const f = tireMs > 0 ? s.chaseMs / tireMs : 1;
        const total = FLEE_MS.fresh + (FLEE_MS.tired - FLEE_MS.fresh) * f ** 3;
        const to = this.runAwayChoice(p, total / STEP_MS);
        if (!to) return;
        s.home = [...to];
        s.fleeUntil = s.waitUntil = now + total;
        this.strollStep(p, s, to, total * 0.75);
        return;
      }
    }
    // Espera si tiene el «!», si el jugador va a hablarle o si el jugador está quieto a su lado.
    const idleNear = manhattan(p.tile, this.playerTile) <= 1 && !this.path.length && now - this.lastStepAt > IDLE_NEAR_MS;
    if (this.busy || this.pendingTalk === p || idleNear || (targets.includes(p) && !this.runsAway(p))) return;
    if (now < s.waitUntil) return;
    const pace = p.actor.pace ?? (p.actor.kind === "animal" ? STROLL_MS.animal : STROLL_MS.person);
    const routine = p.actor.routine;
    if (routine?.length) {
      const stop = routine[s.stop % routine.length];
      if (same(p.tile, stop.at)) {
        // Llegó: se queda un rato (con algo de azar) y después va a la próxima parada.
        s.waitUntil = now + (stop.wait ?? ROUTINE_WAIT_MS) * Phaser.Math.FloatBetween(0.8, 1.25);
        s.chatting = !!stop.chat;
        s.stop = (s.stop + 1) % routine.length;
        s.stuckSince = 0;
        return;
      }
      s.chatting = false;
      const next = this.routeFor(p, stop.at, (t) => this.strollFree(p, t))?.[0];
      if (next) {
        s.stuckSince = 0;
        this.strollStep(p, s, next, pace);
        return;
      }
      // Le tapan el paso: espera un poco y, si sigue así, pasa a la próxima parada.
      if (!s.stuckSince) s.stuckSince = now;
      else if (now - s.stuckSince > ROUTINE_STUCK_MS) {
        s.stop = (s.stop + 1) % routine.length;
        s.stuckSince = 0;
      }
      s.waitUntil = now + 500;
      return;
    }
    const radius = p.actor.wander ?? 0;
    if (radius < 1) return;
    const options = DIRS.map(([dx, dy]): Tile => [p.tile[0] + dx, p.tile[1] + dy]).filter((t) => this.strollFree(p, t) && manhattan(t, s.home) <= radius);
    // Entre paso y paso, una pausa al azar: así no se ve como un reloj.
    s.waitUntil = now + pace + Phaser.Math.Between(600, 2800);
    if (options.length) this.strollStep(p, s, Phaser.Utils.Array.GetRandom(options), pace);
  }

  /** Casilla que puede pisar quien pasea o huye: libre, sin salidas y sin la del próximo paso del jugador. */
  private strollFree(p: Person, t: Tile) {
    return (
      !SOLID.has(this.tileAt(t)) &&
      !same(t, this.playerTile) &&
      !(this.path[0] && same(t, this.path[0])) &&
      !this.sheepAt(t) &&
      (this.personAt(t) ?? p) === p &&
      !this.exitAt(t)
    );
  }

  /**
   * Un paso de quien pasea o huye. Al terminarlo sigue justo cuando acaba su pausa, sin esperar al
   * próximo turno: así camina de corrido y quien huye mantiene su ritmo.
   */
  private strollStep(p: Person, s: Stroll, to: Tile, ms: number) {
    const from = p.tile;
    p.tile = [...to];
    s.moving = true;
    // Los animales miran hacia donde caminan.
    const head = p.view.getByName("head") as Phaser.GameObjects.Arc | null;
    if (head && to[0] !== from[0]) head.x = to[0] < from[0] ? -4 : 4;
    const c = center(to);
    this.tweens.add({
      targets: p.view,
      x: c.x,
      y: c.y,
      duration: ms,
      onUpdate: () => p.view.setDepth(footDepth(p.view.y)),
      onComplete: () => {
        s.moving = false;
        this.updateLabels();
        const rest = s.waitUntil - this.time.now;
        if (rest > 0 && rest < AMBIENT_TICK_MS) this.time.delayedCall(rest, () => this.ambient(p, s, this.talkTargets()));
        else this.ambient(p, s, this.talkTargets());
      },
    });
  }

  /** Si ahora huye del jugador: tiene `flee`, su `when` se cumple y todavía no se cansó. */
  private runsAway(p: Person) {
    const flee = p.actor.flee;
    return !!flee && !this.strolls.get(p)?.tired && matches(flee.when, this.step?.id, this.flags);
  }

  /**
   * Adónde huye. No basta con alejarse: así termina en un rincón sin salida. Elige el paso desde el que
   * tiene más «terreno propio»: casillas a las que llega antes que el jugador, contando lo que tarda
   * cada uno por paso (`ratio`: su paso respecto del del jugador; menos de 1, es más rápido). Un rincón
   * deja poco terreno propio y un lugar abierto, mucho. Si está acorralado no se mueve: ahí se lo
   * puede atrapar aunque no se haya cansado.
   */
  private runAwayChoice(p: Person, ratio: number): Tile | undefined {
    const w = this.grid[0]?.length ?? 0;
    const key = (t: Tile) => t[1] * w + t[0];
    const open = (t: Tile) => !SOLID.has(this.tileAt(t)) && !this.exitAt(t) && !this.sheepAt(t) && (this.personAt(t) ?? p) === p;
    /** Pasos caminando desde una casilla a cada otra (sin contar `skip`). */
    const walk = (from: Tile, skip?: Tile) => {
      const dist = new Map<number, number>([[key(from), 0]]);
      const queue: Tile[] = [from];
      for (let i = 0; i < queue.length; i++) {
        const cur = queue[i];
        for (const [dx, dy] of DIRS) {
          const n: Tile = [cur[0] + dx, cur[1] + dy];
          if (dist.has(key(n)) || !open(n) || (skip && same(n, skip))) continue;
          dist.set(key(n), dist.get(key(cur))! + 1);
          queue.push(n);
        }
      }
      return dist;
    };
    const player = walk(this.playerTile);
    const theirs = (t: Tile) => player.get(key(t)) ?? Infinity;
    /** Cuántas casillas alcanza antes que el jugador si da este paso (sin volver por donde estaba). */
    const territory = (t: Tile) => {
      let n = 0;
      for (const [k, steps] of walk(t, p.tile)) {
        const tile: Tile = [k % w, Math.floor(k / w)];
        if ((steps + 1) * ratio < theirs(tile)) n++;
      }
      return n;
    };
    const options = DIRS.map(([dx, dy]): Tile => [p.tile[0] + dx, p.tile[1] + dy]).filter((t) => this.strollFree(p, t) && theirs(t) >= theirs(p.tile));
    if (!options.length) return undefined;
    const score = (t: Tile) => territory(t) * 10 + theirs(t);
    const best = Math.max(...options.map(score));
    return Phaser.Utils.Array.GetRandom(options.filter((t) => score(t) === best));
  }

  /** Quien huía se cansa: se queda quieto, jadeando, hasta que lo atrapen. */
  private tire(p: Person, s: Stroll) {
    this.haltStroll(p);
    s.tired = true;
    if (!this.reduceMotion) this.tweens.add({ targets: p.view, scaleY: 0.88, duration: 260, yoyo: true, repeat: -1, ease: "Sine.inOut" });
  }

  /** Corta el paso que estaba dando quien pasea (una escena lo mueve): queda en su casilla. */
  private haltStroll(p: Person) {
    const s = this.strolls.get(p);
    if (!s?.moving) return;
    this.tweens.killTweensOf(p.view);
    s.moving = false;
    this.place(p.view, p.tile, p.actor.floating);
  }

  /** El «…» de quienes conversan: quietos en una parada con `chat` y con alguien al lado. */
  private placeBubbles() {
    for (const [p, s] of this.strolls) {
      const partner =
        s.chatting &&
        !s.moving &&
        this.isHere(p) &&
        [...this.people.values()].some((o) => o !== p && this.isHere(o) && !o.actor.floating && (o.actor.kind ?? "person") === "person" && manhattan(o.tile, p.tile) === 1);
      if (!partner) {
        s.bubble?.setVisible(false);
        continue;
      }
      s.bubble ??= this.add
        .text(0, 0, "…", { fontFamily: "monospace", fontSize: "8px", fontStyle: "bold", color: "#ffffff", stroke: "#00000099", strokeThickness: 2 })
        .setOrigin(0.5, 1)
        .setResolution(4)
        .setDepth(DEPTH.mark);
      const named = !!(p.view.getByName("label") as Phaser.GameObjects.Text | null)?.visible;
      const alpha = this.reduceMotion ? 1 : 0.6 + 0.4 * Math.abs(Math.sin(this.time.now / 400));
      s.bubble
        .setPosition(p.view.x + 6, p.view.y + (named ? -20 : -11))
        .setVisible(!this.alerts.has(p) && this.seenAt(p.tile))
        .setAlpha(alpha);
    }
  }

  // ───────── «!» sobre quien hace avanzar ─────────

  /**
   * Con quiénes hablar hace avanzar el paso: en `talk`, el de la meta; en `flags`, quienes marcan
   * (al hablarles o con una respuesta) una bandera que falta. Solo los que no están ocultos.
   */
  private talkTargets(): Person[] {
    const goal = this.step?.goal;
    if (this.done || this.finishing || !goal) return [];
    if (goal.type === "talk") {
      const p = this.people.get(goal.actor);
      return p && !p.hidden ? [p] : [];
    }
    if (goal.type !== "flags") return [];
    const missing = goal.all.filter((f) => !this.flags.has(f));
    return [...this.people.values()].filter((p) => {
      if (p.hidden) return false;
      const talk = currentTalk(p.actor, this.step?.id, this.flags);
      return !!talk && caseSets(this.chapter.dialogs, talk).some((f) => missing.includes(f));
    });
  }

  /** Pone o quita el «!» encima de cada personaje según `talkTargets()`. */
  private refreshAlerts() {
    const targets = new Set(this.talkTargets());
    if (this.talkingWith) targets.delete(this.talkingWith);
    for (const p of this.people.values()) {
      let alert = this.alerts.get(p);
      if (!targets.has(p)) {
        if (alert) {
          this.tweens.killTweensOf(alert.list);
          alert.destroy();
        }
        this.alerts.delete(p);
        continue;
      }
      if (alert) continue;
      // Amarillo con borde oscuro, sin caja: se ve sobre pasto, tierra y piedra. Va encima de la
      // capa de noche (no es parte de la figura), así que de noche no se apaga.
      const mark = this.add
        .text(0, 0, "!", { fontFamily: "monospace", fontSize: "10px", fontStyle: "bold", color: "#ffd84a", stroke: "#2a1d07", strokeThickness: 3 })
        .setOrigin(0.5, 1)
        .setResolution(4);
      alert = this.add.container(0, 0, [mark]).setDepth(DEPTH.mark);
      if (!this.reduceMotion) this.tweens.add({ targets: mark, y: -2, duration: 450, yoyo: true, repeat: -1, ease: "Sine.inOut" });
      this.alerts.set(p, alert);
    }
    this.placeAlerts();
  }

  /**
   * Sigue a cada personaje con su «!»: justo sobre la cabeza, con un poco de aire; si se ve su
   * nombre, encima del nombre. Se ve solo si el personaje se ve (está en este mapa, no oculto y no
   * bajo la neblina).
   */
  private placeAlerts() {
    for (const [p, alert] of this.alerts) {
      const label = p.view.getByName("label") as Phaser.GameObjects.Text | null;
      const named = !!label?.visible;
      const small = p.actor.kind === "object" || p.actor.kind === "animal";
      const dy = p.actor.floating ? -14 : small ? (named ? -13 : -5) : named ? -22 : -12;
      alert
        .setPosition(p.view.x, p.view.y + dy)
        .setVisible(p.view.visible && this.seenAt(p.tile))
        .setAlpha(p.view.alpha);
    }
  }

  // ───────── Depuración (solo en desarrollo) ─────────

  /** A quién hay que hablarle para avanzar (ver `DebugState.talkTo`). */
  private talkTarget(): Person | undefined {
    return this.talkTargets()[0];
  }

  private debugApi(): NovenaDebug {
    return {
      scene: this,
      state: () => ({
        step: this.step?.id ?? null,
        goal: this.step?.goal.type ?? null,
        // A quien huye no se lo alcanza tocándolo: las pruebas lo atrapan con completeStep().
        talkTo: ((t) => (t && !this.runsAway(t) ? t.actor.id : null))(this.talkTarget()),
        flags: [...this.flags],
        map: this.mapId,
        busy: this.busy || this.moving || this.justFreed(),
        done: this.done,
        player: [...this.playerTile],
        sheep: { penned: this.sheep.filter((s) => s.penned).length, total: this.sheep.length },
      }),
      completeStep: () => {
        const goal = this.step?.goal;
        if (!goal || this.busy || this.moving) return false;
        if (goal.type === "talk" || goal.type === "flags") {
          const person = this.talkTarget();
          if (person) {
            if (person.map !== this.mapId) this.goNextTo(person);
            // Si huye, se cansa de una vez (como si se lo hubiera perseguido hasta alcanzarlo).
            const stroll = this.strolls.get(person);
            if (stroll && this.runsAway(person)) this.tire(person, stroll);
            void this.talkTo(person);
            return true;
          }
          if (goal.type === "talk") return false;
          // Nadie marca lo que falta hablando: se marcan de una vez.
          void this.progress(async () => {
            this.setFlags(goal.all, true);
            await this.finishStep();
          });
          return true;
        }
        if (goal.type === "reach") {
          const map = goal.map ?? MAIN_MAP;
          if (map !== this.mapId) {
            const first = this.zoneTiles(goal.zone)[0];
            if (!first) return false;
            this.switchMap(map, first);
          }
          const tile = this.zoneTiles(goal.zone).find((t) => this.walkable(t));
          if (!tile) return false;
          this.teleportPlayer(tile);
          this.afterPlayerMove();
          return true;
        }
        if (goal.type === "herd") {
          const herd = this.chapter.herd;
          if (!herd) return false;
          // Si el jugador quedó dentro del corral (o en otro mapa), sale por la puerta antes de cerrarla.
          if (this.mapId !== MAIN_MAP) this.switchMap(MAIN_MAP, this.chapter.player.at);
          if (inZone(this.playerTile, herd.pen) || herd.gate.some((g) => same(g, this.playerTile))) {
            const out = herd.gate
              .flatMap(([gx, gy]) => DIRS.map(([dx, dy]): Tile => [gx + dx, gy + dy]))
              .find((t) => this.walkable(t) && !inZone(t, herd.pen) && !herd.gate.some((g) => same(g, t)));
            if (!out) return false;
            this.teleportPlayer(out);
          }
          this.penAllSheep();
          void this.progress(() => this.finishStep());
          return true;
        }
        return false;
      },
      teleport: (tile) => this.teleportPlayer(tile),
      screenPoint: (tile) => {
        const cam = this.cameras.main;
        const rect = this.game.canvas.getBoundingClientRect();
        const { x, y } = center(tile);
        return { x: rect.left + (x - cam.worldView.x) * cam.zoom, y: rect.top + (y - cam.worldView.y) * cam.zoom };
      },
      actorTile: (id) => {
        const p = this.people.get(id);
        return p && p.map === this.mapId ? [...p.tile] : null;
      },
    };
  }

  /** Casillas de una zona, fila por fila. */
  private zoneTiles({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
    const tiles: Tile[] = [];
    for (let ty = y; ty < y + h; ty++) for (let tx = x; tx < x + w; tx++) tiles.push([tx, ty]);
    return tiles;
  }

  /** Lleva al jugador, al instante, al mapa de una persona y a una casilla a su lado. */
  private goNextTo(person: Person) {
    this.switchMap(person.map, person.tile);
    const side = DIRS.map(([dx, dy]): Tile => [person.tile[0] + dx, person.tile[1] + dy]).find((t) => this.walkable(t));
    if (side) this.teleportPlayer(side);
  }

  private teleportPlayer(tile: Tile) {
    this.clearPath();
    this.playerTile = [...tile];
    this.place(this.player, tile);
    this.updateLabels();
  }

  // ───────── Mundo ─────────

  private tileAt([x, y]: Tile) {
    return this.grid[y]?.[x] ?? "#";
  }

  /** Quien tapa o podría tapar esta casilla: los que flotan no cuentan. */
  private personAt(t: Tile) {
    for (const p of this.people.values()) {
      if (this.isHere(p) && same(p.tile, t) && !p.actor.floating) return p;
    }
    return undefined;
  }

  /** Todos los que están en esta casilla, también los que flotan. */
  private peopleAt(t: Tile) {
    return [...this.people.values()].filter((p) => this.isHere(p) && same(p.tile, t));
  }

  private peopleIn(ids: string | string[]) {
    return (Array.isArray(ids) ? ids : [ids]).flatMap((id) => {
      const p = this.people.get(id);
      if (!p) console.warn(`[novena] No existe el personaje «${id}»`);
      return p ? [p] : [];
    });
  }

  /**
   * A quién hablarle con el teclado: a alguien en la casilla del jugador (los que flotan no tapan el
   * paso, así que el jugador puede quedar encima), enfrente o al lado, en ese orden.
   */
  private keyboardTarget() {
    const front: Tile = [this.playerTile[0] + this.facing[0], this.playerTile[1] + this.facing[1]];
    const rank = (p: Person) => (same(p.tile, this.playerTile) ? 0 : same(p.tile, front) ? 1 : 2);
    const near = [...this.people.values()].filter((p) => this.isHere(p) && manhattan(p.tile, this.playerTile) <= 1);
    return this.bestToTalk(near.sort((a, b) => rank(a) - rank(b)));
  }

  /**
   * De una lista en orden de preferencia, a quién hablarle: primero a quien hace avanzar el paso
   * (el del «!»), si no al primero que tenga algo que decir ahora.
   */
  private bestToTalk(people: Person[]) {
    const talkers = people.filter((p) => currentTalk(p.actor, this.step?.id, this.flags));
    const targets = this.talkTargets();
    return talkers.find((p) => targets.includes(p)) ?? talkers[0];
  }

  private sheepAt(t: Tile) {
    return this.mapId === MAIN_MAP && this.sheep.some((s) => same(s.tile, t));
  }

  /** Casilla que el jugador puede pisar (las ovejas se revisan aparte porque se mueven). */
  private walkable(t: Tile) {
    return !SOLID.has(this.tileAt(t)) && !this.blockerAt(t);
  }

  /** Alguien que tapa el paso en esta casilla. Los que acompañan no: el jugador pasa y ellos lo siguen. */
  private blockerAt(t: Tile) {
    const p = this.personAt(t);
    return p && !this.party.includes(p) ? p : undefined;
  }

  private sheepCanGo(t: Tile) {
    return this.walkable(t) && !this.personAt(t) && !same(t, this.playerTile) && !this.sheepAt(t);
  }

  // ───────── Personajes que caminan y acompañan ─────────

  /** Suma o saca a alguien de los que acompañan al jugador. */
  private setInParty(p: Person, on: boolean) {
    this.party = this.party.filter((x) => x !== p);
    if (on) this.party.push(p);
  }

  /** Cuando el jugador da un paso desde `from`, cada acompañante pasa a donde estaba el de adelante. */
  private followPlayer(from: Tile) {
    let lead = from;
    for (const p of this.party) {
      if (p.map !== this.mapId || same(p.tile, lead)) break;
      const prev = p.tile;
      p.tile = [...lead];
      this.stepView(p.view, lead, STEP_MS * 1.2, p.actor.floating);
      lead = prev;
    }
  }

  /** Mueve una figura a una casilla con una animación corta. */
  private stepView(view: Figure, to: Tile, ms: number, floating = false) {
    const c = center(to);
    return this.tweenAsync({
      targets: view,
      x: c.x,
      y: c.y,
      duration: ms,
      onUpdate: () => view.setDepth(floating ? DEPTH.floating : footDepth(view.y)),
    } as Phaser.Types.Tweens.TweenBuilderConfig);
  }

  /** Acción `move`: camina (por casillas libres) hasta `to` y espera a que llegue. */
  private async moveActor(id: string, to: Tile, ms: number) {
    if (id === "player") {
      const route = this.findPath([to]);
      if (!route) return void this.teleportPlayer(to);
      for (const t of route) {
        this.faceTowards(t);
        this.followPlayer(this.playerTile);
        this.playerTile = t;
        await this.stepView(this.player, t, ms);
      }
      this.updateLabels();
      return;
    }
    for (const p of this.peopleIn(id)) {
      this.setInParty(p, false);
      this.haltStroll(p);
      // Si no está en el mapa del jugador, o flota, o no hay camino, llega de una.
      const route = p.map === this.mapId && !p.actor.floating ? this.routeFor(p, to) : null;
      if (!route) {
        const from = p.tile;
        p.tile = [...to];
        if (p.map === this.mapId && p.actor.floating) {
          p.bob?.stop();
          await this.stepView(p.view, to, ms * Math.max(1, manhattan(from, to)), true);
          if (!p.hidden) this.startBob(p);
        } else this.place(p.view, to, p.actor.floating);
        continue;
      }
      for (const t of route) {
        p.tile = t;
        await this.stepView(p.view, t, ms);
      }
    }
    this.updateLabels();
  }

  /**
   * Camino de un personaje hasta una casilla, sin pasar por muros, otras personas, ovejas ni el jugador
   * (o por las casillas que diga `free`).
   */
  private routeFor(
    p: Person,
    to: Tile,
    free = (t: Tile) => !SOLID.has(this.tileAt(t)) && !same(t, this.playerTile) && !this.sheepAt(t) && (this.personAt(t) ?? p) === p,
  ): Tile[] | null {
    const w = this.grid[0].length;
    const key = (t: Tile) => t[1] * w + t[0];
    const prev = new Map<number, Tile | null>([[key(p.tile), null]]);
    const queue: Tile[] = [p.tile];
    while (queue.length) {
      const cur = queue.shift()!;
      if (same(cur, to)) {
        const route: Tile[] = [];
        for (let t: Tile | null = cur; t && !same(t, p.tile); t = prev.get(key(t)) ?? null) route.unshift(t);
        return route;
      }
      for (const [dx, dy] of DIRS) {
        const n: Tile = [cur[0] + dx, cur[1] + dy];
        if (prev.has(key(n)) || !free(n)) continue;
        prev.set(key(n), cur);
        queue.push(n);
      }
    }
    return null;
  }

  /**
   * Camino más corto (búsqueda en anchura) hasta cualquiera de las casillas meta. Con `seenOnly` (cuando
   * camina porque se tocó el mapa), solo por casillas que no estén bajo la neblina.
   */
  private findPath(goals: Tile[], seenOnly = false): Tile[] | null {
    const w = this.grid[0].length;
    const key = (t: Tile) => t[1] * w + t[0];
    const goalKeys = new Set(goals.map(key));
    const prev = new Map<number, Tile | null>([[key(this.playerTile), null]]);
    const queue: Tile[] = [this.playerTile];
    while (queue.length) {
      const cur = queue.shift()!;
      if (goalKeys.has(key(cur))) {
        const route: Tile[] = [];
        for (let t: Tile | null = cur; t && !same(t, this.playerTile); t = prev.get(key(t)) ?? null) route.unshift(t);
        return route;
      }
      for (const [dx, dy] of DIRS) {
        const n: Tile = [cur[0] + dx, cur[1] + dy];
        // Las ovejas estorban, salvo si el destino es justo donde está una (tocar una oveja).
        if (prev.has(key(n)) || !this.walkable(n) || (seenOnly && !this.seenAt(n)) || (this.sheepAt(n) && !goalKeys.has(key(n)))) continue;
        prev.set(key(n), cur);
        queue.push(n);
      }
    }
    return null;
  }

  private faceTowards(t: Tile) {
    const dx = Math.sign(t[0] - this.playerTile[0]);
    const dy = Math.sign(t[1] - this.playerTile[1]);
    if (dx || dy) this.facing = dx ? [dx, 0] : [0, dy];
    this.drawFacing();
  }

  // ───────── Figuras provisionales (cuadros de colores) ─────────

  private makeFigure(color: number, kind: "person" | "player" | "angel" | "sheep" | "object" | "animal", name?: string): Figure {
    const parts: Phaser.GameObjects.GameObject[] = [this.add.ellipse(0, 6, 12, 4, 0x000000, 0.25)];
    if (kind === "object") {
      // Una caja con borde, para que se distinga de las personas.
      parts.push(this.add.rectangle(0, 2, 10, 9, color).setStrokeStyle(1, 0x2a1d07), this.add.rectangle(0, -1, 10, 2, 0xffffff, 0.25));
    } else if (kind === "animal") {
      // Más chico que una persona: patas, cuerpo y cabeza. Mira hacia donde camina (ver strollStep).
      const dark = Phaser.Display.Color.IntegerToColor(color).darken(25).color;
      parts.push(
        this.add.rectangle(-2, 6, 1.5, 3, 0x3a3530),
        this.add.rectangle(2, 6, 1.5, 3, 0x3a3530),
        this.add.ellipse(0, 2, 10, 7, color),
        this.add.circle(4, -2, 2.6, dark).setName("head"),
      );
    } else if (kind === "sheep") {
      parts.push(this.add.ellipse(0, 1, 13, 9, color), this.add.circle(5, -1, 3, 0x3a3530), this.add.rectangle(-3, 6, 2, 3, 0x3a3530), this.add.rectangle(3, 6, 2, 3, 0x3a3530));
    } else if (kind === "angel") {
      parts.push(
        this.add.triangle(-6, -2, 0, 0, -6, -8, -2, 6, 0xfff7dc, 0.9),
        this.add.triangle(6, -2, 0, 0, 6, -8, 2, 6, 0xfff7dc, 0.9),
        this.add.rectangle(0, 1, 9, 12, color),
        this.add.circle(0, -7, 3.5, 0xf2d6b3),
        this.add.ellipse(0, -12, 8, 2, 0xffd36b),
      );
    } else {
      parts.push(this.add.rectangle(0, 1, 10, 11, color), this.add.circle(0, -7, 3.5, 0xd9a77c));
      if (kind === "player") parts.push(this.add.rectangle(0, 9, 3, 2, 0xffffff).setName("facing"));
    }
    if (name) {
      const label = this.add
        .text(0, kind === "object" || kind === "animal" ? -6 : -15, name, { fontFamily: "monospace", fontSize: "6px", color: "#ffffff", stroke: "#00000099", strokeThickness: 2 })
        .setOrigin(0.5, 1)
        .setResolution(4)
        .setName("label");
      parts.push(label);
    }
    return this.add.container(0, 0, parts);
  }

  private place(view: Figure, t: Tile, floating = false) {
    const c = center(t);
    view.setPosition(c.x, c.y).setDepth(floating ? DEPTH.floating : footDepth(c.y));
  }

  private drawFacing() {
    const mark = this.player.getByName("facing") as Phaser.GameObjects.Rectangle | null;
    const [fx, fy] = this.facing;
    mark?.setPosition(fx * 6, fy === -1 ? -11 : fy === 1 ? 8 : 2);
  }

  /** El nombre de cada personaje se ve solo cuando el jugador está cerca, para que no se encimen. */
  private updateLabels() {
    for (const p of this.people.values()) {
      const label = p.view.getByName("label") as Phaser.GameObjects.Text | null;
      label?.setVisible(manhattan(p.tile, this.playerTile) <= LABEL_RANGE);
    }
    this.placeAlerts();
  }

  private startBob(p: Person) {
    p.bob?.stop();
    const c = center(p.tile);
    p.view.y = c.y;
    if (this.reduceMotion) return;
    p.bob = this.tweens.add({ targets: p.view, y: c.y - 3, duration: 1100, yoyo: true, repeat: -1, ease: "Sine.inOut" });
  }

  /** Textura de un círculo blanco que se desvanece hacia afuera, para las luces. Se crea una vez. */
  private glowTexture() {
    const key = "nv-glow";
    if (this.textures.exists(key)) return key;
    const size = 64;
    const tex = this.textures.createCanvas(key, size, size)!;
    const ctx = tex.getContext();
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.45, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    tex.refresh();
    tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    return key;
  }

  private setGlows(mode: Lighting) {
    for (const g of this.glows) g.setVisible(mode === "night");
  }

  // ───────── Neblina ─────────

  /**
   * La neblina de un mapa: se arma la primera vez, si el mapa tiene `fog` (empieza puesta) o si
   * `create` (para la acción `fog` en un mapa sin `fog`: empieza levantada, con los valores por defecto).
   */
  private fogOf(id: string, create = false): FogState | undefined {
    const known = this.fogs.get(id);
    if (known) return known;
    const config = mapOf(this.chapter, id)?.fog;
    const grid = this.grids.get(id);
    if ((!config && !create) || !grid) return undefined;
    const w = (grid[0]?.length ?? 0) * TILE;
    const h = grid.length * TILE;
    const key = `nv-fog:${id}`;
    const memory = this.textures.exists(key) ? (this.textures.get(key) as Phaser.Textures.DynamicTexture) : this.textures.addDynamicTexture(key, w, h)!;
    const view = this.add.renderTexture(0, 0, w, h).setOrigin(0).setDepth(DEPTH.fog).setVisible(false);
    // Suave al agrandarse con el zoom: es niebla, no un dibujo de píxeles.
    view.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    const fog: FogState = { radius: config?.radius ?? FOG.radius, color: config?.color ?? FOG.color, on: !!config, memory, view, seen: new Set(), stampedAt: "", drawnAt: "" };
    this.coverFog(fog);
    this.fogs.set(id, fog);
    return fog;
  }

  /** Tapa el mapa entero de nuevo: nada se vio todavía. */
  private coverFog(f: FogState) {
    // `memory` va encima de la bruma pareja: entre las dos tapan `FOG.alpha` donde no se vio.
    f.memory.clear().fill(f.color, (FOG.alpha - FOG.haze) / (1 - FOG.haze));
    f.seen.clear();
    f.stampedAt = "";
    f.drawnAt = "";
  }

  /**
   * En cada cuadro, si hay neblina en este mapa: despeja lo que el jugador ve desde su casilla (queda
   * visto) y, si se movió, vuelve a dibujar el círculo despejado alrededor de su figura.
   */
  private updateFog() {
    const f = this.fogs.get(this.mapId);
    if (!f?.on) return;
    const tile = this.playerTile.join(",");
    if (tile !== f.stampedAt) {
      f.stampedAt = tile;
      this.revealAround(f, this.playerTile);
    }
    const at = `${Math.round(this.player.x)},${Math.round(this.player.y)},${tile}`;
    if (at === f.drawnAt) return;
    f.drawnAt = at;
    f.view
      .clear()
      .fill(f.color, FOG.haze)
      .stamp(f.memory.key, undefined, 0, 0, { originX: 0, originY: 0 })
      .stamp(this.fogHoleTexture(), undefined, this.player.x, this.player.y, { scale: this.fogHoleScale(f), erase: true });
  }

  /** Marca como vistas las casillas a `radius` o menos de `t` y las despeja en `memory`. */
  private revealAround(f: FogState, t: Tile) {
    const { x, y } = center(t);
    f.memory.stamp(this.fogHoleTexture(), undefined, x, y, { scale: this.fogHoleScale(f), erase: true });
    const w = this.grid[0]?.length ?? 0;
    const r = Math.ceil(f.radius);
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const [nx, ny] = [t[0] + dx, t[1] + dy];
        if (dx * dx + dy * dy <= f.radius * f.radius && nx >= 0 && nx < w && ny >= 0 && ny < this.grid.length) f.seen.add(ny * w + nx);
      }
  }

  /** Si una casilla se ve: no hay neblina en este mapa, o ya se vio. */
  private seenAt([x, y]: Tile) {
    const f = this.fogs.get(this.mapId);
    if (!f?.on) return true;
    const w = this.grid[0]?.length ?? 0;
    return x >= 0 && x < w && f.seen.has(y * w + x);
  }

  /**
   * Al tocar bajo la neblina: la casilla ya vista, y a la que se llega caminando, más cerca de la tocada.
   * Null si es donde ya está el jugador.
   */
  private nearestSeen(target: Tile): Tile | null {
    const w = this.grid[0].length;
    const key = (t: Tile) => t[1] * w + t[0];
    const d2 = (t: Tile) => (t[0] - target[0]) ** 2 + (t[1] - target[1]) ** 2;
    const visited = new Set([key(this.playerTile)]);
    const queue: Tile[] = [this.playerTile];
    let best = this.playerTile;
    for (let i = 0; i < queue.length; i++) {
      const cur = queue[i];
      if (d2(cur) < d2(best)) best = cur;
      for (const [dx, dy] of DIRS) {
        const n: Tile = [cur[0] + dx, cur[1] + dy];
        if (visited.has(key(n)) || !this.walkable(n) || !this.seenAt(n) || this.sheepAt(n)) continue;
        visited.add(key(n));
        queue.push(n);
      }
    }
    return same(best, this.playerTile) ? null : best;
  }

  /** Escala del círculo despejado: se desvanece hasta media casilla más allá de `radius`. */
  private fogHoleScale(f: FogState) {
    return ((f.radius + 0.75) * TILE * 2) / 64;
  }

  /** Textura del círculo que despeja la neblina: entero en el centro y se desvanece hacia el borde. Se crea una vez. */
  private fogHoleTexture() {
    const key = "nv-fog-hole";
    if (this.textures.exists(key)) return key;
    const size = 64;
    const tex = this.textures.createCanvas(key, size, size)!;
    const ctx = tex.getContext();
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.5, "rgba(255,255,255,1)");
    g.addColorStop(0.8, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    tex.refresh();
    tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    return key;
  }

  private tapMark(t: Tile) {
    const { x, y } = center(t);
    const mark = this.add.rectangle(x, y, TILE - 2, TILE - 2).setStrokeStyle(1, 0xffffff, 0.9).setDepth(DEPTH.mark);
    this.tweens.add({ targets: mark, alpha: 0, scale: 0.6, duration: 450, onComplete: () => mark.destroy() });
  }

  private wait(ms: number) {
    return new Promise<void>((resolve) => this.time.delayedCall(ms, resolve));
  }

  private tweenAsync(config: Phaser.Types.Tweens.TweenBuilderConfig) {
    return new Promise<void>((resolve) => this.tweens.add({ ...config, onComplete: () => resolve() }));
  }
}

export function startChapter(parent: HTMLElement, opts: SceneOptions) {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    pixelArt: true,
    roundPixels: true,
    backgroundColor: "#0b1020",
    banner: false,
    scale: { mode: Phaser.Scale.RESIZE, width: parent.clientWidth, height: parent.clientHeight },
    scene: [new ChapterScene(opts)],
  });
  return () => game.destroy(true);
}
