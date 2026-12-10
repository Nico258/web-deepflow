import type { Actor, Chapter, Choice, Tile } from "@/game/novena/types";

// Capítulo 1 · La espera (Lucas 1:5-25).
// A Zacarías le toca por sorteo quemar el incienso. Se prepara en el patio del templo, entra al santuario
// y se le aparece Gabriel. Sale mudo: tiene que hacerse entender con señas, primero en el templo y después
// en su casa, con Elisabet.
//
// Las palabras del ángel, la respuesta de Zacarías y lo que dice Elisabet al final son de la Nueva
// Traducción Viviente (NTV).
// Fuente: NTV, Lucas 1:5-25, Bible Gateway, revisada el 3 de diciembre de 2026.
// https://www.biblegateway.com/passage/?search=Lucas%201%3A5-25&version=NTV
//
// Natán, Eleazar, Joel, Débora y Benjamín son inventados.

/** Gente que ora detrás de la baranda. Sin nombre: de ellos habla el narrador. */
const fiel = (n: number, at: Tile, color: number): Actor => ({
  id: `fiel${n}`,
  name: "",
  at,
  color,
  talk: { senas: "fiel-mira", default: "fiel-ora" },
});

/** La cortina del Lugar Santísimo, de lado a lado del santuario. Solo la del centro dice algo. */
const cortina = (x: number): Actor => ({
  id: `cortina${x}`,
  name: "Cortina",
  kind: "object",
  map: "santuario",
  at: [x, 1],
  color: x % 2 ? 0x5b3a78 : 0x7a2f45,
  ...(x === 5 && { talk: { default: "cortina" } }),
});

// Las señas. Cada pregunta tiene una que se entiende; las otras dos terminan en un malentendido que
// vuelve a ofrecer las mismas, hasta acertar.
const SENAS_NATAN: Choice[] = [
  { text: "Abrir y cerrar la boca, sin voz", next: "natan-pez" },
  { text: "Tocarse la garganta y negar con la cabeza", set: "natan-entiende", next: "natan-entiende" },
  { text: "Darle un abrazo", next: "natan-abrazo" },
];
const SENAS_DEBORA: Choice[] = [
  { text: "Mover los brazos como alas", next: "debora-paloma" },
  { text: "Señalar la puerta del santuario", next: "debora-puerta" },
  { text: "Mirar hacia arriba y taparse los ojos, como ante una luz", set: "debora-entiende", next: "debora-entiende" },
];
const SENAS_BENJAMIN: Choice[] = [
  { text: "Contársela toda con las manos, muy rápido", next: "benjamin-burro" },
  { text: "Ponerse una mano en el corazón y pedirle que espere", set: "benjamin-entiende", next: "benjamin-entiende" },
  { text: "Encogerse de hombros", next: "benjamin-olvido" },
];
const SENAS_ELISABET: Choice[] = [
  { text: "Abrazarla muy fuerte", next: "elisabet-abrazo" },
  { text: "Señalar al cielo", next: "elisabet-lluvia" },
  { text: "Arrullar en los brazos a un bebé que no está", next: "elisabet-entiende" },
];

const chapter: Chapter = {
  // El patio del templo. Arriba, la puerta del santuario; al centro, el altar con su fuego; a la izquierda,
  // el cuarto del sorteo; a la derecha, el del incienso. Detrás de la baranda, abajo, la gente que ora.
  map: {
    lighting: "day",
    rows: [
      "###########################",
      "###########################",
      "#############d#############",
      "########___________########",
      "########___________########",
      "#_________________________#",
      "######_______________######",
      "#____#_______________#____#",
      "#____#_____#####_____#____#",
      "#__________#***#__________#",
      "#____#_____#####_____#____#",
      "#____#_______________#____#",
      "######_______________######",
      "#_________________________#",
      "#fffffffffff___fffffffffff#",
      "#,,,,,,,,,,,,,,,,,,,,,,,,,#",
      "#,,,,,,,,,,,,,,,,,,,,,,,,,#",
      "#,,,,,,,,,,,,,,,,,,,,,,,,,#",
      "#,,,,,,,,,,,,,,,,,,,,,,,,,#",
      "#,,,,,,,,,,,,,,,,,,,,,,,,,#",
      "###########,,,,,###########",
      "###########,,,,,###########",
    ],
    // Se entra una sola vez, a la hora del incienso.
    exits: [{ at: [13, 2], to: "santuario", arrive: [5, 10], when: { step: "entrar" }, closed: "puerta-santuario" }],
    art: "cap01-templo",
  },

  maps: {
    // El santuario por dentro: al fondo, la cortina y el altar del incienso; a la izquierda, el candelabro
    // (`*`, sus lámparas encendidas) y a la derecha, la mesa con el pan de la Presencia.
    santuario: {
      lighting: "night",
      rows: [
        "###########",
        "#_________#",
        "#_________#",
        "#_________#",
        "#_________#",
        "#*________#",
        "#_________#",
        "#_________#",
        "#_________#",
        "#_________#",
        "#_________#",
        "#####d#####",
      ],
      exits: [{ at: [5, 11], to: "main", arrive: [13, 3], when: { step: "salir" }, closed: "falta-incienso" }],
      art: "cap01-santuario",
    },
    // La casa de Zacarías y Elisabet, en las montañas de Judea. El fogón (`*`) está en la esquina.
    casa: {
      lighting: "night",
      rows: [
        "##########",
        "#*_______#",
        "#________#",
        "#________#",
        "#________#",
        "#________#",
        "####d#####",
      ],
      // La misma casa del capítulo 3: un solo mapa con arte para los dos.
      art: "cap01-casa-zacarias",
    },
  },

  player: { name: "Zacarías", color: 0x2f6f73, at: [13, 18] },

  actors: [
    // ── Los sacerdotes ──
    // Mientras Zacarías está adentro, Natán y Eleazar se acercan a la puerta del santuario a esperarlo.
    {
      id: "natan",
      name: "Natán",
      at: [2, 9],
      color: 0x8a5a3c,
      talk: [
        { when: { step: "sorteo" }, dialog: "natan-sorteo" },
        { when: { step: "preparar" }, dialog: "natan-animo" },
        { when: { step: "entrar" }, dialog: "natan-hora" },
        { when: { step: "senas", not: ["natan-entiende"] }, dialog: "natan-pregunta" },
        { dialog: "natan-despues" },
      ],
    },
    {
      id: "eleazar",
      name: "Eleazar",
      at: [23, 9],
      color: 0x6f5a8a,
      talk: [
        { when: { step: "sorteo" }, dialog: "eleazar-saludo" },
        { when: { step: "preparar", not: ["manos-limpias"] }, dialog: "eleazar-manos" },
        { when: { step: "preparar", not: ["tiene-incienso"] }, dialog: "eleazar-incienso", set: "tiene-incienso" },
        { when: { step: ["preparar", "entrar"] }, dialog: "eleazar-listo" },
        { dialog: "eleazar-despues" },
      ],
    },
    {
      id: "joel",
      name: "Joel",
      at: [16, 9],
      color: 0xc77d3a,
      talk: [
        { when: { step: "sorteo" }, dialog: "joel-saludo" },
        { when: { step: "preparar", not: ["manos-limpias"] }, dialog: "joel-manos" },
        { when: { step: "preparar", not: ["tiene-brasas"] }, dialog: "joel-brasas", set: "tiene-brasas" },
        { when: { step: ["preparar", "entrar"] }, dialog: "joel-listo" },
        { dialog: "joel-despues" },
      ],
    },
    {
      id: "fuente",
      name: "Fuente de bronce",
      kind: "object",
      at: [9, 5],
      color: 0xb0793a,
      talk: [{ when: { step: "preparar", not: ["manos-limpias"] }, dialog: "fuente-lavarse", set: "manos-limpias" }, { dialog: "fuente" }],
    },
    { id: "banco", name: "Banco", kind: "object", at: [1, 7], color: 0x7a5230 },
    { id: "lena1", name: "Leña", kind: "object", at: [10, 8], color: 0x6b4a2c },
    { id: "lena2", name: "Leña", kind: "object", at: [10, 10], color: 0x6b4a2c },
    { id: "frascos", name: "Frascos", kind: "object", at: [25, 7], color: 0xb07a4f, talk: [{ dialog: "frascos" }] },
    { id: "frascos2", name: "Frascos", kind: "object", at: [24, 7], color: 0xa06c44 },
    { id: "frascos3", name: "Frascos", kind: "object", at: [25, 11], color: 0xc9a25a },

    // ── La gente, detrás de la baranda ──
    {
      id: "debora",
      name: "Débora",
      at: [9, 16],
      color: 0xb0603a,
      talk: [
        { when: { step: "senas", not: ["debora-entiende"] }, dialog: "debora-pregunta" },
        { when: { step: "senas" }, dialog: "debora-despues" },
        { when: { step: "entrar" }, dialog: "debora-hora" },
        { dialog: "debora" },
      ],
    },
    // Benjamín no se queda quieto: corre por todo el patio de la gente.
    {
      id: "benjamin",
      name: "Benjamín",
      at: [14, 17],
      color: 0x5c8b65,
      pace: 200,
      routine: [
        { at: [17, 16], wait: 800 },
        { at: [23, 18], wait: 600 },
        { at: [16, 19], wait: 1200 },
        { at: [8, 18], wait: 600 },
      ],
      talk: [
        { when: { step: "senas", not: ["benjamin-entiende"] }, dialog: "benjamin-pregunta" },
        { when: { step: "senas" }, dialog: "benjamin-despues" },
        { dialog: "benjamin" },
      ],
    },
    // Un peregrino que llega, saluda a Débora y va a orar junto a la baranda.
    {
      id: "tobias",
      name: "Tobías",
      at: [12, 20],
      color: 0x4f6f8f,
      routine: [
        { at: [10, 16], wait: 6000, chat: true },
        { at: [16, 15], wait: 5000 },
        { at: [12, 20], wait: 2500 },
      ],
      talk: { senas: "tobias-despues", default: "tobias" },
    },
    fiel(1, [3, 15], 0x9970a1),
    fiel(2, [6, 15], 0x7d8a4e),
    fiel(3, [4, 17], 0xa3705a),
    fiel(4, [19, 15], 0x5f7f99),
    fiel(5, [22, 15], 0xb5487a),
    fiel(6, [24, 16], 0x8b7d6b),
    { id: "paloma1", name: "Paloma", kind: "animal", at: [6, 19], color: 0xe9e6df, wander: 2 },
    { id: "paloma2", name: "Paloma", kind: "animal", at: [20, 18], color: 0xb9bfc9, wander: 2 },
    { id: "paloma3", name: "Paloma", kind: "animal", at: [18, 12], color: 0xe9e6df, wander: 2 },

    // ── En el santuario ──
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(cortina),
    {
      id: "altar",
      name: "Altar",
      kind: "object",
      map: "santuario",
      at: [5, 3],
      color: 0xe0b040,
      talk: [{ when: { step: "incienso" }, dialog: "ofrece-incienso", unset: ["tiene-incienso", "tiene-brasas"] }, { dialog: "altar" }],
    },
    { id: "candelabro", name: "Candelabro", kind: "object", map: "santuario", at: [1, 6], color: 0xe0b040, talk: { default: "candelabro" } },
    { id: "mesa-pan", name: "Mesa del pan", kind: "object", map: "santuario", at: [9, 6], color: 0xd1a03a, talk: { default: "mesa-pan" } },
    // «A la derecha del altar del incienso» (Lc 1:11). Habla como «Ángel» hasta que dice su nombre: desde ahí
    // sus líneas son de `gabriel`, que nunca se muestra (en el mapa sigue siendo la misma figura).
    { id: "angel", name: "Ángel", map: "santuario", at: [7, 3], color: 0xfffbe8, hidden: true, floating: true },
    { id: "gabriel", name: "Gabriel", map: "santuario", at: [7, 3], color: 0xfffbe8, hidden: true, floating: true },

    // ── En casa ──
    { id: "elisabet", name: "Elisabet", map: "casa", at: [3, 2], color: 0xa8577e, talk: { default: "elisabet-pregunta" } },
    { id: "arcon", name: "Arcón", kind: "object", map: "casa", at: [8, 2], color: 0x7a5230, talk: { default: "arcon" } },
    { id: "mesa", name: "Mesa", kind: "object", map: "casa", at: [5, 3], color: 0x8a6a45 },
    { id: "tinaja", name: "Tinaja", kind: "object", map: "casa", at: [1, 5], color: 0xb07a4f },
  ],

  items: [
    { flag: "tiene-incienso", name: "Incienso", color: 0xc9a25a, hint: "Para quemarlo en el altar de oro, dentro del santuario." },
    { flag: "tiene-brasas", name: "Brasas del altar", color: 0xd9542b, hint: "Para encender el incienso. Mejor no tocarlas." },
  ],

  steps: [
    { id: "intro", goal: { type: "auto" }, onStart: [{ type: "say", dialog: "intro" }] },
    {
      id: "sorteo",
      objective: "Ve al sorteo, con Natán",
      hint: "Cruza la baranda por el centro. Natán está en el cuarto de la izquierda, a la altura del altar.",
      goal: { type: "talk", actor: "natan" },
    },
    {
      id: "preparar",
      objective: "Prepárate para entrar al santuario ({n}/{total})",
      hint: "Empieza por lavarte: la fuente de bronce está arriba, cerca de la puerta del santuario. Después, el incienso lo tiene Eleazar, en el cuarto de la derecha, y las brasas, Joel, junto al altar.",
      goal: { type: "flags", all: ["manos-limpias", "tiene-incienso", "tiene-brasas"] },
    },
    {
      id: "entrar",
      objective: "Entra al santuario",
      hint: "La puerta está arriba, al centro, detrás del altar grande.",
      onStart: [{ type: "say", dialog: "hora-del-incienso" }],
      goal: { type: "reach", map: "santuario", zone: { x: 1, y: 2, w: 9, h: 9 } },
      onDone: [{ type: "say", dialog: "adentro" }],
    },
    {
      id: "incienso",
      objective: "Ofrece el incienso en el altar",
      hint: "El altar del incienso está al fondo, frente a la cortina.",
      goal: { type: "talk", actor: "altar" },
    },
    // La visión va en un paso aparte, y no en el `onDone` del anterior, para que el altar ya no tenga el «!».
    {
      id: "vision",
      goal: { type: "auto" },
      onStart: [
        { type: "move", actor: "player", to: [5, 4] },
        { type: "wait", ms: 500 },
        { type: "lighting", mode: "glory" },
        { type: "zoom", to: 1.4, ms: 1200 },
        { type: "flash" },
        { type: "show", actor: "angel" },
        { type: "wait", ms: 500 },
        { type: "say", dialog: "anuncio" },
        { type: "flash", color: 0xfff1c4 },
        { type: "say", dialog: "yo-soy-gabriel" },
        { type: "hide", actor: "angel" },
        { type: "lighting", mode: "night" },
        { type: "zoom", to: 1, ms: 900 },
        { type: "say", dialog: "sin-voz" },
        // Afuera, los que esperan se acercan a la puerta. No se ve: pasa en el otro mapa.
        { type: "move", actor: "natan", to: [12, 5] },
        { type: "move", actor: "eleazar", to: [15, 5] },
      ],
    },
    {
      id: "salir",
      objective: "Sal del santuario",
      hint: "La puerta está abajo, por donde entraste.",
      goal: { type: "reach", zone: { x: 8, y: 3, w: 11, h: 2 } },
      onDone: [{ type: "say", dialog: "afuera" }],
    },
    {
      id: "senas",
      objective: "Hazte entender con señas ({n}/{total})",
      hint: "Natán está frente a la puerta del santuario. Débora y Benjamín, abajo, detrás de la baranda. Si no te entienden, prueba con otra seña.",
      goal: { type: "flags", all: ["natan-entiende", "debora-entiende", "benjamin-entiende"] },
      // La gente entiende que tuvo una visión. Salto de tiempo: termina la semana y vuelve a su casa.
      onDone: [
        { type: "say", dialog: "se-dan-cuenta" },
        { type: "fade", mode: "out", ms: 900 },
        { type: "say", dialog: "fin-de-semana" },
        { type: "travel", map: "casa", at: [4, 5] },
        { type: "fade", mode: "in", ms: 900 },
      ],
    },
    {
      id: "elisabet",
      objective: "Cuéntale la noticia a Elisabet",
      hint: "Elisabet está junto al fogón. No tienes voz, pero tienes manos: ¿cómo se dice «vamos a tener un hijo» sin palabras?",
      goal: { type: "talk", actor: "elisabet" },
      onDone: [
        { type: "fade", mode: "out", ms: 900 },
        { type: "say", dialog: "poco-despues" },
        { type: "lighting", mode: "day" },
        { type: "move", actor: "elisabet", to: [7, 2], ms: 60 },
        { type: "fade", mode: "in", ms: 900 },
        { type: "say", dialog: "final" },
      ],
    },
  ],

  dialogs: {
    intro: [
      { who: "narrator", text: "Jerusalén, en los días del rey Herodes. En el templo empieza un nuevo día de servicio." },
      { who: "narrator", text: "Zacarías es sacerdote, y esta semana su grupo está de turno." },
      { who: "narrator", text: "Él y su esposa, Elisabet, ya son muy ancianos. Siempre quisieron un hijo, y nunca llegó." },
      { who: "player", text: "Buenos días, templo. Buenos días, rodillas." },
      { who: "benjamin", text: "¡Don Zacarías! ¿Hoy sí me cuenta una historia?" },
      { who: "player", text: "Cuando termine mi turno te cuento la mejor que tenga. Prometido." },
      { who: "benjamin", text: "¡La mejor! Lo escuché clarito, ¿eh?" },
    ],

    // El sorteo.
    "natan-sorteo": [
      { who: "natan", text: "¡Zacarías! Llegas justo. Vamos a sortear quién entra hoy al santuario a quemar el incienso." },
      { who: "player", text: "Llevo toda la vida en estos sorteos, Natán. Ya le tomé cariño a perder." },
      { who: "natan", text: "A muchos no les toca nunca. A ver a quién le toca hoy…" },
      { who: "narrator", text: "Natán mira el resultado. Lo vuelve a mirar." },
      { who: "natan", text: "Zacarías." },
      { who: "player", text: "¡Qué bien! Felicítalo de mi par… Un momento. Ese soy yo." },
      { who: "natan", text: "Ese eres tú. Lávate en la fuente, pide el incienso y las brasas, y respira. Sobre todo, respira." },
    ],
    "natan-animo": [{ who: "natan", text: "Fuente, incienso y brasas. Tranquilo: el santuario no se va a ir a ninguna parte." }],
    "natan-hora": [{ who: "natan", text: "¿Todavía aquí? La puerta está detrás del altar grande. ¡Ve, que hoy es tu día!" }],

    // Prepararse: la fuente, el incienso y las brasas.
    fuente: [{ who: "narrator", text: "La fuente de bronce. Aquí se lavan los sacerdotes antes de servir." }],
    "fuente-lavarse": [
      { who: "narrator", text: "Zacarías se lava las manos y los pies en la fuente de bronce." },
      { who: "player", text: "¡Está helada! Bueno, ya no tengo sueño." },
    ],
    "eleazar-saludo": [
      { who: "eleazar", text: "Buenos días. No toques nada, no muevas nada y no me preguntes por la receta del incienso." },
      { who: "player", text: "Yo solo venía a saludar." },
    ],
    "eleazar-manos": [
      { who: "eleazar", text: "¿Te tocó a ti? ¡Por fin! Pero primero, a lavarse. El incienso no se toca con polvo del camino." },
      { who: "eleazar", text: "La fuente de bronce está cerca de la puerta del santuario." },
    ],
    "eleazar-incienso": [
      { who: "eleazar", text: "Manos limpias. Así me gusta. Toma, lo molí esta mañana." },
      { who: "player", text: "Huele increíble. ¿Cómo hacen para que el humo suba tan derecho?" },
      { who: "eleazar", text: "Secreto de familia. Mi esposa lleva treinta años preguntándomelo." },
    ],
    "eleazar-listo": [{ who: "eleazar", text: "Cuando lo quemes, fíjate en el humo. Derechito, vas a ver." }],
    frascos: [{ who: "narrator", text: "Frascos con especias. Ninguno dice qué tiene: así el secreto sigue siendo secreto." }],
    "joel-saludo": [
      { who: "joel", text: "¡Buenos días, don Zacarías! Es mi primera semana cuidando el fuego del altar." },
      { who: "player", text: "¿Y cómo vas?" },
      { who: "joel", text: "Muy bien. Todavía tengo las dos cejas." },
    ],
    "joel-manos": [{ who: "joel", text: "¿Las brasas? ¡Claro! Pero primero hay que lavarse en la fuente. Me dijeron que se lo diga a todos. Hasta a usted." }],
    "joel-brasas": [
      { who: "narrator", text: "Joel saca unas brasas del altar, muy concentrado." },
      { who: "joel", text: "Listas. Con cuidado, que queman." },
      { who: "player", text: "Gracias, Joel. Algo de eso había oído." },
    ],
    "joel-listo": [{ who: "joel", text: "Si se apagan, me avisa. Pero no se van a apagar. Creo." }],

    // La gente del patio.
    debora: [
      { who: "debora", text: "Buenos días, Zacarías. ¿Cómo está Elisabet?" },
      { who: "player", text: "Bien, en casa, en las montañas. Dice que sin mí la casa queda muy callada." },
      { who: "debora", text: "Con lo que hablas tú, seguro aprovecha para descansar." },
    ],
    "debora-hora": [
      { who: "debora", text: "Ya vamos a orar. Hoy también voy a pedir por Elisabet y por ti, como todos estos años." },
      { who: "player", text: "Gracias, Débora. Nosotros ya casi no nos atrevemos a pedirlo." },
    ],
    benjamin: [
      { who: "benjamin", text: "¿Ya terminó su turno? ¿No? Bueno, sigo esperando. Soy buenísimo esperando." },
      { who: "narrator", text: "Benjamín no es buenísimo esperando." },
    ],
    tobias: [{ who: "tobias", text: "Caminé tres días para venir a orar aquí. Mis pies también están orando, a su manera." }],
    "fiel-ora": [{ who: "narrator", text: "Ora en voz baja, con los ojos cerrados. Mejor no interrumpir." }],

    // El santuario.
    "puerta-santuario": [{ who: "narrator", text: "La puerta del santuario. Solo entra el sacerdote a quien le toca, a la hora del incienso." }],
    "hora-del-incienso": [
      { who: "narrator", text: "Todo está listo. Detrás de la baranda, la gente empieza a orar: es la hora del incienso." },
      { who: "player", text: "Tantos años esperando este momento. Ojalá Elisabet pudiera verme." },
    ],
    adentro: [
      { who: "narrator", text: "Adentro no se oye nada. Solo brilla la luz del candelabro." },
      { who: "player", text: "Despacio, Zacarías. Despacio." },
    ],
    "falta-incienso": [{ who: "narrator", text: "Todavía no es hora de salir. Falta ofrecer el incienso." }],
    candelabro: [{ who: "narrator", text: "El candelabro de oro, con sus siete lámparas encendidas." }],
    "mesa-pan": [{ who: "narrator", text: "La mesa con el pan de la Presencia: doce panes, siempre delante de Dios." }],
    cortina: [{ who: "narrator", text: "Detrás de la cortina está el Lugar Santísimo. Ahí solo entra el sumo sacerdote, una vez al año." }],
    altar: [{ who: "narrator", text: "El altar del incienso. El humo sigue subiendo, muy derecho." }],
    "ofrece-incienso": [
      { who: "narrator", text: "Zacarías pone las brasas sobre el altar y esparce el incienso." },
      { who: "narrator", text: "El humo sube muy derecho. Eleazar tenía razón." },
      {
        who: "narrator",
        text: "Afuera, todos oran. Zacarías cierra los ojos y también ora…",
        choices: [
          { text: "Por su pueblo, que sigue esperando", next: "ora-pueblo" },
          { text: "Por lo que Elisabet y él ya casi no piden", next: "ora-hijo" },
        ],
      },
    ],
    "ora-pueblo": [{ who: "player", text: "Señor, acuérdate de tu pueblo. Llevamos tanto tiempo esperando." }],
    "ora-hijo": [
      { who: "player", text: "Señor, tú sabes lo que Elisabet y yo te pedimos tantos años." },
      { who: "player", text: "Ya somos viejos. Pero tú lo sabes." },
    ],
    anuncio: [
      { who: "narrator", text: "El santuario se llena de luz. A la derecha del altar hay un ángel del Señor, de pie." },
      { who: "narrator", text: "Zacarías se alarma y se llena de temor." },
      { who: "angel", text: "¡No tengas miedo, Zacarías! Dios ha oído tu oración." },
      { who: "angel", text: "Tu esposa, Elisabet, te dará un hijo, y lo llamarás Juan." },
      { who: "angel", text: "Tendrás gran gozo y alegría, y muchos se alegrarán de su nacimiento, porque él será grande a los ojos del Señor." },
      { who: "angel", text: "No deberá beber vino ni ninguna bebida alcohólica y será lleno del Espíritu Santo aun antes de nacer." },
      { who: "angel", text: "Y hará que muchos israelitas vuelvan al Señor su Dios." },
      { who: "angel", text: "Será un hombre con el espíritu y el poder de Elías; preparará a la gente para la venida del Señor." },
      { who: "angel", text: "Inclinará el corazón de los padres hacia los hijos y hará que los rebeldes acepten la sabiduría de los justos." },
      { who: "player", text: "¿Cómo puedo estar seguro de que ocurrirá esto? Ya soy muy anciano, y mi esposa también es de edad avanzada." },
    ],
    "yo-soy-gabriel": [
      { who: "gabriel", text: "¡Yo soy Gabriel! Estoy en la presencia misma de Dios. ¡Fue él quien me envió a darte esta buena noticia!" },
      { who: "gabriel", text: "Pero ahora, como no creíste lo que te dije, te quedarás mudo, sin poder hablar hasta que nazca el niño." },
      { who: "gabriel", text: "Te aseguro que mis palabras se cumplirán a su debido tiempo." },
    ],
    "sin-voz": [
      { who: "narrator", text: "El ángel ya no está. El humo del incienso sigue subiendo." },
      { who: "narrator", text: "Zacarías abre la boca para decir algo." },
      { who: "player", text: "…" },
      { who: "narrator", text: "Nada. Ni una palabra." },
    ],

    // Afuera, con señas.
    afuera: [
      { who: "narrator", text: "Afuera, la gente se preguntaba por qué tardaba tanto." },
      { who: "natan", text: "¡Ahí está! Zacarías, ya íbamos a… ¿Zacarías?" },
      { who: "player", text: "…" },
      { who: "narrator", text: "Tiene la mejor noticia de su vida y no puede decirla. Habrá que usar las manos." },
    ],
    "natan-pregunta": [{ who: "natan", text: "¿Por qué tardaste tanto? ¿Estás bien? Dime algo, lo que sea.", choices: SENAS_NATAN }],
    "natan-pez": [
      { who: "natan", text: "¿Un pez? ¿Quieres pescado? Zacarías, no es momento de pensar en el almuerzo." },
      { who: "narrator", text: "Zacarías niega con la cabeza. Hay que probar otra seña.", choices: SENAS_NATAN },
    ],
    "natan-abrazo": [
      { who: "natan", text: "Yo también te quiero, amigo. Pero sigo sin entender nada." },
      { who: "narrator", text: "El abrazo estuvo bien. La seña, no tanto. Hay que probar otra.", choices: SENAS_NATAN },
    ],
    "natan-entiende": [
      { who: "natan", text: "¿No puedes hablar? ¿Nada de nada?" },
      { who: "narrator", text: "Zacarías asiente." },
      { who: "natan", text: "Tú, callado. Entonces sí pasó algo grande ahí adentro." },
    ],
    "natan-despues": [{ who: "natan", text: "Ve tranquilo. Los de la baranda también están preocupados por ti." }],
    "eleazar-despues": [
      { who: "eleazar", text: "Dime solo una cosa: ¿el humo subió derecho?" },
      { who: "narrator", text: "Zacarías asiente." },
      { who: "eleazar", text: "¡Lo sabía!" },
    ],
    "joel-despues": [
      { who: "joel", text: "Don Zacarías, ¿está pálido o es por el humo?" },
      { who: "player", text: "…" },
      { who: "joel", text: "Le traigo agua. Usted siéntese." },
    ],
    "debora-pregunta": [{ who: "debora", text: "¡Zacarías! Nos tenías preocupados. ¿Qué pasó allá adentro?", choices: SENAS_DEBORA }],
    "debora-paloma": [
      { who: "debora", text: "¿Se metió una paloma al santuario? ¡Con razón tardaste!" },
      { who: "narrator", text: "Cerca, pero no. Hay que probar otra seña.", choices: SENAS_DEBORA },
    ],
    "debora-puerta": [
      { who: "debora", text: "Sí, de ahí saliste. Hasta ahí te voy entendiendo." },
      { who: "narrator", text: "Es verdad, pero falta lo importante. Hay que probar otra seña.", choices: SENAS_DEBORA },
    ],
    "debora-entiende": [
      { who: "debora", text: "¿Una luz? ¿Allá adentro? Pero no era la del candelabro…" },
      { who: "narrator", text: "Zacarías niega despacio, con los ojos llenos de lágrimas." },
      { who: "debora", text: "Entonces venía de Dios." },
    ],
    "debora-despues": [{ who: "debora", text: "No hace falta que digas nada. Se te ve en la cara." }],
    "benjamin-pregunta": [{ who: "benjamin", text: "¡Ya terminó! Ahora sí, mi historia. La mejor que tenga, dijo usted.", choices: SENAS_BENJAMIN }],
    "benjamin-burro": [
      { who: "benjamin", text: "No entendí nada. Pero me gustó la parte del burro." },
      { who: "narrator", text: "No había ningún burro. Hay que probar otra seña.", choices: SENAS_BENJAMIN },
    ],
    "benjamin-olvido": [
      { who: "benjamin", text: "¿Se le olvidó? ¡Pero si a usted nunca se le olvida una historia!" },
      { who: "narrator", text: "Esta tampoco se le va a olvidar. Hay que probar otra seña.", choices: SENAS_BENJAMIN },
    ],
    "benjamin-entiende": [
      { who: "benjamin", text: "¿La tiene guardada? ¿Y sí es la mejor?" },
      { who: "narrator", text: "Zacarías asiente. Es la mejor de todas." },
      { who: "benjamin", text: "Entonces la espero. Lo que haga falta." },
    ],
    "benjamin-despues": [{ who: "benjamin", text: "Sigo esperando, ¿ve? Ahora sí me está saliendo." }],
    "tobias-despues": [{ who: "tobias", text: "Caminé tres días para llegar. Y mire usted qué día me tocó." }],
    "fiel-mira": [{ who: "narrator", text: "Mira a Zacarías, mira el santuario y vuelve a mirar a Zacarías." }],
    "se-dan-cuenta": [
      { who: "narrator", text: "Entre las señas y el silencio, la gente se va dando cuenta." },
      { who: "debora", text: "Tuvo una visión. ¡Zacarías tuvo una visión en el santuario!" },
      { who: "natan", text: "Y justo él, que siempre tiene algo que decir, no puede contarla." },
    ],
    "fin-de-semana": [{ who: "narrator", text: "Zacarías termina su semana de servicio en el templo y regresa a su casa, en las montañas de Judea." }],

    // En casa.
    arcon: [{ who: "narrator", text: "Un arcón. Adentro hay una mantita de bebé: Elisabet la tejió hace muchos años, por si acaso." }],
    "elisabet-pregunta": [
      { who: "elisabet", text: "¡Zacarías! Por fin. Siéntate y cuéntamelo todo, con detalles." },
      { who: "player", text: "…" },
      { who: "elisabet", text: "¿Ni un saludo? ¿Tú? A ver, mírame. ¿Qué pasó?", choices: SENAS_ELISABET },
    ],
    "elisabet-abrazo": [
      { who: "elisabet", text: "Yo también te extrañé. Pero esa cara no es solo de extrañarme." },
      { who: "narrator", text: "Elisabet lo conoce bien. Hay que probar otra seña.", choices: SENAS_ELISABET },
    ],
    "elisabet-lluvia": [
      { who: "elisabet", text: "¿Va a llover? Una semana sin vernos, ¿y me hablas del clima?" },
      { who: "narrator", text: "La noticia viene de ahí, pero no es la lluvia. Hay que probar otra seña.", choices: SENAS_ELISABET },
    ],
    "elisabet-entiende": [
      { who: "elisabet", text: "¿Un bebé? ¿De quién?" },
      { who: "narrator", text: "Zacarías la señala a ella. Después se señala a sí mismo." },
      { who: "elisabet", text: "¿Nosotros? ¿A nuestra edad?" },
      { who: "narrator", text: "Zacarías asiente. Esta vez no tiene dudas." },
    ],
    "poco-despues": [{ who: "narrator", text: "Poco tiempo después, Elisabet queda embarazada. Durante cinco meses no sale de su casa." }],
    final: [
      { who: "narrator", text: "Una mañana, Elisabet abre el arcón y saca la mantita que tejió hace tantos años." },
      { who: "elisabet", text: "¡Qué bondadoso es el Señor! Me ha quitado la vergüenza de no tener hijos." },
      { who: "narrator", text: "Zacarías no puede decir nada. Pero nunca había sonreído tanto." },
      { who: "narrator", text: "La historia continúa en el capítulo 2: La Anunciación." },
    ],
  },

  ending: {
    verse: "¡No tengas miedo, Zacarías! Dios ha oído tu oración. Tu esposa, Elisabet, te dará un hijo, y lo llamarás Juan.",
    reference: "Lucas 1:13",
    reflection: "Zacarías esperó tanto que, cuando llegó la respuesta, le costó creerla. ¿Qué has dejado de pedirle a Dios porque la espera se hizo larga?",
  },
};

export default chapter;
