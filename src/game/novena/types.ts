// Formato de un capítulo de la novena. Un capítulo es solo datos: el motor
// (chapter-scene.ts) es el mismo para todos. Ver docs/specs/07-novena-interactiva.md §3.

/** Casilla del mapa: [columna, fila], contadas desde 0 en la esquina superior izquierda. */
export type Tile = [number, number];

/** Rectángulo de casillas, con los bordes incluidos. */
export type Zone = { x: number; y: number; w: number; h: number };

export type Lighting = "day" | "night" | "glory";

/**
 * Una respuesta para elegir. Al elegirla se marcan o desmarcan sus banderas y, si tiene `next`,
 * se abre ese diálogo (puede ser el mismo que pregunta, para volver a preguntar).
 */
export type Choice = { text: string; set?: Flags; unset?: Flags; next?: string };

/**
 * Quién dice una línea: el id de un personaje, "player" o "narrator".
 * `choices` (solo en la última línea de un diálogo) muestra respuestas para elegir.
 */
export type Line = { who: string; text: string; choices?: Choice[] };

/**
 * Banderas: nombres que el capítulo marca para recordar lo que ya pasó («toco-casa-1», «tiene-pan»).
 * Empiezan todas sin marcar y se pierden al salir del capítulo.
 */
export type Flags = string | string[];

/**
 * Condición para un caso de `talk`. Se cumple si se cumple todo lo que trae:
 * - `step`: el paso actual es este (o uno de estos).
 * - `flags`: todas estas banderas están marcadas.
 * - `not`: ninguna de estas banderas está marcada.
 */
export type Condition = { step?: string | string[]; flags?: string[]; not?: string[] };

/**
 * Un caso de lo que dice un personaje al hablarle. Al terminar el diálogo se aplican `set` y
 * `unset`, y después se hacen las acciones de `do` (por ejemplo, `hide` para recoger un objeto).
 */
export type TalkCase = { when?: Condition; dialog: string; set?: Flags; unset?: Flags; do?: Action[] };

/** Una acción del guion. Con `when`, solo se hace si se cumple la condición (si no, se salta). */
export type Action = ActionKind & { when?: Condition };

type ActionKind =
  | { type: "say"; dialog: string }
  /** Marca o desmarca una o varias banderas. */
  | { type: "set"; flag: Flags }
  | { type: "unset"; flag: Flags }
  /** Uno o varios personajes a la vez. */
  | { type: "show"; actor: string | string[] }
  | { type: "hide"; actor: string | string[] }
  | { type: "flash"; color?: number }
  /** Cambia la luz del mapa. `ms`: cuánto tarda (por defecto 900); más largo, para que suba de a poco. */
  | { type: "lighting"; mode: Lighting; ms?: number }
  | { type: "pan"; to: Tile; ms?: number }
  | { type: "follow" }
  | { type: "wait"; ms: number }
  | { type: "sfx"; key: string }
  /** Lleva al jugador a otro mapa del capítulo (o a otra casilla del mismo), con un fundido. */
  | { type: "travel"; map: string; at: Tile }
  /**
   * Funde la pantalla a oscuras ("out") o la vuelve a mostrar ("in"), en `ms` (por defecto 800). Entre
   * los dos se puede decir algo («Pocos días después…») o llevar al jugador a otro lugar con `travel`,
   * que a oscuras no hace su propio fundido. Para un salto de tiempo.
   */
  | { type: "fade"; mode: "out" | "in"; ms?: number }
  /**
   * Hace caminar a un personaje (o a "player") hasta una casilla de su mapa, y espera a que llegue.
   * `ms`: cuánto tarda cada paso (por defecto 220). Los que flotan van en línea recta.
   * Si el personaje estaba acompañando al jugador (`join`), deja de hacerlo.
   */
  | { type: "move"; actor: string; to: Tile; ms?: number }
  /** El personaje empieza a acompañar al jugador: lo sigue detrás, también a otros mapas. */
  | { type: "join"; actor: string }
  /** El personaje deja de acompañar y se queda donde está. */
  | { type: "leave"; actor: string }
  /** Acerca (más de 1) o aleja (menos de 1) la cámara respecto de lo normal; 1 la deja como estaba. */
  | { type: "zoom"; to: number; ms?: number }
  /**
   * Levanta (`on: false`) o pone (`on: true`) la neblina del mapa donde está el jugador, de a poco en `ms`
   * (por defecto 1500). Al ponerla, el mapa vuelve a quedar tapado entero. Ver `Fog`.
   */
  | { type: "fog"; on: boolean; ms?: number };

export type Goal =
  | { type: "auto" }
  | { type: "talk"; actor: string }
  /** `map`: en qué mapa está la zona (por defecto, el principal). */
  | { type: "reach"; zone: Zone; map?: string }
  | { type: "herd" }
  /** Se cumple cuando están marcadas todas estas banderas, en cualquier orden. */
  | { type: "flags"; all: string[] };

export type Step = {
  id: string;
  /**
   * Lo que se ve arriba como objetivo. En `herd` y `flags`, {n} y {total} se reemplazan por el conteo
   * (ovejas en el corral, o banderas de la meta ya marcadas).
   */
  objective?: string;
  /**
   * Pista para quien se traba: qué hacer o dónde buscar, sin resolverlo del todo. Se puede ver
   * desde el menú de pausa, y aparece sola debajo del objetivo si el paso lleva más de un minuto de
   * juego sin cumplirse (los diálogos, las escenas y la pausa no cuentan).
   *
   * Si el paso se juega en más de un mapa (por ejemplo, hay que entrar a una casa), puede ir una pista
   * por mapa, por id (el principal es "main"): al cambiar de mapa cambia el texto. En un mapa sin pista,
   * no se ve ninguna.
   */
  hint?: string | Record<string, string>;
  goal: Goal;
  onStart?: Action[];
  onDone?: Action[];
};

/**
 * Salida de un mapa: al pisar `at`, el jugador pasa al mapa `to` y aparece en `arrive`.
 * Con `when`, solo se puede pasar si se cumple; si no, se abre `closed` (si hay).
 */
export type Exit = { at: Tile; to: string; arrive: Tile; when?: Condition; closed?: string };

/**
 * Un mapa en texto (spec 07 §4), con su luz y sus salidas a otros mapas.
 * `art`: el nombre del mapa de Tiled con el arte (`public/novena/mapas/<art>.json`). Sin `art`, el mapa
 * se dibuja con bloques de colores. Las letras siguen mandando en lo que se pisa: el validador revisa que
 * lo sólido del arte calce con ellas.
 */
export type GameMap = { rows: string[]; lighting: Lighting; exits?: Exit[]; art?: string; fog?: Fog };

/**
 * Neblina sobre un mapa (spec 07 §3, «Neblina»): el mapa empieza tapado y el jugador ve solo a su
 * alrededor, como con una lámpara. Lo que ya vio queda a la vista detrás de una bruma suave, así el
 * camino recorrido no se olvida. Lo que sigue bajo la neblina no se ve (personajes y «!» incluidos), y
 * tocar el mapa lleva solo por lo ya visto: el camino se descubre caminando. Para un laberinto.
 * - `radius`: cuántas casillas se ven alrededor del jugador. Por defecto 2,5.
 * - `color`: el de la neblina. Por defecto, gris claro de amanecer. De noche la oscurece la luz del mapa.
 * La acción `fog` la levanta o la vuelve a poner.
 */
export type Fog = { radius?: number; color?: number };

/**
 * Una parada de la rutina de un personaje (`routine`). Camina hasta `at` y se queda `wait` ms (por
 * defecto 2500, con un poco de azar para que no se vea mecánico). Con `chat`, si al llegar hay otra
 * persona al lado, se ve «…» sobre los dos: están conversando.
 */
export type RoutineStop = { at: Tile; wait?: number; chat?: boolean };

/**
 * Un personaje que huye del jugador y se cansa (la gallina que se escapó). Mientras `when` se cumple
 * (sin `when`, siempre), si el jugador se acerca a `radius` casillas o menos, se aleja más rápido de
 * lo que el jugador camina. Se va cansando mientras la persiguen: más o menos a los dos tercios de
 * `tireMs` ya se la puede alcanzar, y al llegar a `tireMs` se queda quieta. Se atrapa hablándole.
 */
export type FleeConfig = { when?: Condition; radius?: number; tireMs?: number };

export type Actor = {
  id: string;
  /** Se ve en los diálogos y encima del personaje cuando el jugador está a 3 casillas o menos. */
  name: string;
  at: Tile;
  /** En qué mapa está (por defecto, el principal). */
  map?: string;
  /** Color del cuadro mientras no haya sprite. */
  color: number;
  /**
   * `person` (por defecto), `object` o `animal`.
   * - `object`: una cosa del mapa (un cántaro, una canasta, el burro cargado…). Se toca y se «habla» con
   *   ella igual que con una persona; sin `talk`, es solo decoración.
   * - `animal`: una gallina, una cabra. Se dibuja más chico y, como los objetos, solo lleva nombre
   *   encima si tiene `talk`.
   */
  kind?: "person" | "object" | "animal";
  /**
   * Pasea al azar a no más de estas casillas de `at`, con pausas, cuando no hay una escena. Para dar vida
   * al mapa (vecinos, gallinas). No se usa junto con `routine`.
   */
  wander?: number;
  /**
   * Camina por estas paradas, en orden y en bucle, cuando no hay una escena: de una casa a otra, a
   * conversar con alguien en la plaza. No se usa junto con `wander`.
   *
   * Quien pasea o tiene rutina se detiene mientras tiene el «!», mientras el jugador está quieto a su
   * lado o va a hablarle, y nunca pisa una salida entre mapas.
   */
  routine?: RoutineStop[];
  /** Cuánto tarda cada paso al pasear o en la rutina, en ms. Por defecto 340 (220 los animales). */
  pace?: number;
  /** Huye del jugador y se cansa (ver `FleeConfig`). */
  flee?: FleeConfig;
  /** Empieza oculto hasta una acción `show`. */
  hidden?: boolean;
  /** Flota y no bloquea el paso (ángeles). No lleva nombre encima: se presenta en el diálogo. */
  floating?: boolean;
  /**
   * Qué dice al hablarle. Dos formas:
   * - Simple: `{ idDelPaso: "dialogo", default: "otro" }`, según el paso actual.
   * - Por casos: una lista de `TalkCase`; se usa el primero cuya condición se cumpla (un caso
   *   sin `when` sirve siempre, así que va al final). Cada caso puede marcar banderas.
   */
  talk?: Record<string, string> | TalkCase[];
};

/**
 * Minijuego de reunir ovejas (meta `herd`). Las ovejas huyen del jugador: hay que ponerse
 * detrás de ellas para empujarlas hacia la puerta del corral. Ver spec 07 §3.
 */
export type HerdConfig = {
  /** Dónde empieza cada oveja. */
  sheep: Tile[];
  /** Interior del corral. */
  pen: Zone;
  /** Casillas de la puerta, que pasan a ser cerca al cerrar. */
  gate: Tile[];
  /** A cuántas casillas del jugador (contando en línea recta, sin diagonales) se asustan y se alejan. Recomendado: 3. */
  fleeRadius: number;
  /** Cada cuántos milisegundos decide una oveja si da un paso. Más alto, más lentas. Por defecto 320. */
  paceMs?: number;
  /**
   * De 0 a 1: al huir, cuánto prefieren el lado del corral cuando tienen dos caminos parecidos.
   * Con 0 solo huyen del jugador. Es el valor del principio: la ayuda lo sube con el tiempo. Por defecto 0,2.
   */
  homing?: number;
  /**
   * Ayuda para que nadie se quede trabado. Pasado este tiempo de juego en el paso `herd` (los diálogos
   * y la pausa no cuentan), la tendencia a huir
   * hacia el corral empieza a crecer. Solo actúa cuando el jugador se acerca a una oveja: ninguna vuelve
   * sola. En milisegundos; 0 la desactiva. Por defecto 45000 (45 s).
   */
  helpAfterMs?: number;
  /** Cuánto tarda la ayuda en llegar al máximo, en milisegundos. Por defecto 60000 (1 min). */
  helpRampMs?: number;
  /** De 0 a 1: probabilidad de que una oveja tranquila dé un paso en cada `paceMs` (pasta cerca de donde la dejaron). Por defecto 0.2. */
  wander?: number;
  /** Diálogo que se abre una vez cuando empieza la ayuda, para contar qué pasa. */
  helpDialog?: string;
};

/**
 * Algo que el jugador lleva (la canasta, el pan). Se ve a la derecha, debajo del objetivo, mientras su bandera
 * esté marcada; al tocarlo se lee `hint`, para recordar para qué sirve. No es un inventario: no se
 * usa desde ahí, solo informa.
 */
export type Item = { flag: string; name: string; color: number; hint?: string };

export type Chapter = {
  /** El mapa principal, donde empieza el jugador (su id es "main"). Las ovejas van aquí. */
  map: GameMap;
  /** Otros mapas (el interior de una casa, otra parte del camino…), por id. Se pasa por sus `exits`. */
  maps?: Record<string, GameMap>;
  player: { name: string; color: number; at: Tile };
  actors: Actor[];
  dialogs: Record<string, Line[]>;
  steps: Step[];
  herd?: HerdConfig;
  /** Lo que se puede llevar (ver `Item`). */
  items?: Item[];
  ending: { verse: string; reference: string; reflection: string };
};

/** Datos del capítulo que se ven en el mapa general. */
export type ChapterInfo = {
  number: number;
  /** Para el capítulo extra. */
  bonus?: boolean;
  slug: string;
  title: string;
  place: string;
  playAs: string;
  passage: string;
  summary: string;
  /** Frase corta de ambientación para la portada del capítulo («Las colinas de Belén, en el turno de la noche»). */
  setting?: string;
  /** Posición del lugar en el mapa general, en porcentaje. */
  mapAt: { x: number; y: number };
  /** Carga el guion del capítulo. Si no existe, el capítulo sale como «Próximamente». */
  load?: () => Promise<Chapter>;
};
