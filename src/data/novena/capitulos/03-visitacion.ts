import type { Actor, Chapter, Choice, Tile } from "@/game/novena/types";

// Capítulo 3 · La Visitación (Lucas 1:39-80).
// María sube a las montañas de Judea a ver a Elisabet. En el camino, una cabra no la deja pasar. Se queda
// unos tres meses, ayuda a preparar la casa y vuelve a Nazaret. Después nace Juan.
//
// Como en Lucas, María regresa a su casa (v. 56) antes del nacimiento (v. 57). Por eso el último paso, el
// del nombre, no se juega: es una escena que se ve pasando los diálogos (ver «su-nombre-es-juan»).
//
// Lo que dicen Elisabet, María y Zacarías en el saludo, y lo que se dice al ponerle el nombre a Juan, es de
// la Nueva Traducción Viviente (NTV).
// Fuente: NTV, Lucas 1:39-80, Bible Gateway, revisada el 4 de diciembre de 2026.
// https://www.biblegateway.com/passage/?search=Lucas%201%3A39-80&version=NTV
//
// Dina, Reina (la cabra), Tirsa y Abner son inventados.

/** Vecinos que solo aparecen en el patio, en la escena del nombre. Sin nombre: no hablan. */
const invitado = (n: number, at: Tile, color: number): Actor => ({ id: `invitado${n}`, name: "", at, color, hidden: true });
const INVITADOS = ["invitado1", "invitado2", "invitado3", "invitado4", "invitado5", "invitado6"];

/** Las tres plantas de la ladera. María lleva una sola a la vez: al arrancar otra, suelta la que tenía. */
const PLANTAS = ["tiene-cardo", "tiene-tomillo", "tiene-romero"];
const planta = (id: string, at: Tile, color: number): Actor => ({
  id,
  name: "Planta",
  kind: "object",
  at,
  color,
  talk: [
    { when: { flags: [`tiene-${id}`] }, dialog: "ya-la-llevas" },
    { when: { step: "convencer-cabra" }, dialog: `${id}-arranca`, set: `tiene-${id}`, unset: PLANTAS.filter((f) => f !== `tiene-${id}`) },
    { dialog: id },
  ],
});

// Lo que María cree que dicen las señas de Zacarías. Si no acierta, vuelve a intentar con las mismas.
const SENAS_CUNA: Choice[] = [
  { text: "¿Un barco en el mar?", next: "cuna-barco" },
  { text: "¿La cuna cojea?", set: "cuna-lista", next: "cuna-entiende" },
  { text: "¿El bebé se va a marear?", next: "cuna-mareo" },
];

const chapter: Chapter = {
  // La montaña, de abajo hacia arriba: la ladera con el arroyo, el paso angosto (donde se echa la cabra),
  // la subida y el pueblo. La casa de Zacarías y Elisabet es la de la cerca, arriba al centro.
  //
  // Va todo en un solo mapa a propósito: en la escena del nombre, la cámara mira el patio y María está
  // al pie de la montaña, fuera de la vista. Entre los dos tienen que quedar unas 35 filas.
  map: {
    lighting: "day",
    rows: [
      "##############################",
      "####T..b.########..T...#######",
      "###......########.......######",
      "##..T....########...b....#####",
      "##.......####d###........#####",
      "#.....f_____________f...b...##",
      "#..b..f_____________f.......##",
      "#.....f_____________f..T....##",
      "#T....f_____________f.......##",
      "#.....f_____________f.......##",
      "#.....ffffff___ffffff...b...##",
      "#........,,,,,,,,,,,,,,,,,...#",
      "#........,,,,,,,,,,,,,,,,,...#",
      "#.###d##....,,,....###d###...#",
      "#.######..b.,,,.T..#######...#",
      "#.######....,,,....#######.b.#",
      "##..........,,,.............##",
      "###.....T...,,,..b........####",
      "######......,,,.......########",
      "##########..,,,...############",
      "###########.,,,..#############",
      "#####......,,,..##############",
      "####..,,,,,,,,..##############",
      "####..,,,,,,,..###############",
      "####..,,...b..################",
      "#####.,,..####################",
      "#######,######################",
      "#######,######################",
      "####...,,....######.....######",
      "###....,,,......###..b....####",
      "##..b....,,,................##",
      "##.........,,,......T.......##",
      "#....T.......,,,............##",
      "#..............,,,.....##...##",
      "#.##.............,,,...###...#",
      "#.##....b..........,,,.......#",
      "#....................,,......#",
      "~~~~~~~~~~~~~~~~~~~~~__~~~~~~~",
      "#....................,,......#",
      "#..T......b.........,,,...T..#",
      "#..................,,,.......#",
      "##......#.........,,,....b..##",
      "####..............,,......####",
      "#######...........,,....######",
      "##########........,,..########",
      "##################,,##########",
    ],
    // Se entra a la casa mientras María está de visita.
    exits: [{ at: [13, 4], to: "casa", arrive: [4, 5], when: { step: ["saludar-elisabet", "preparar-casa"] }, closed: "puerta-casa" }],
    art: "cap03-montana",
  },

  maps: {
    // La casa de Zacarías y Elisabet, la misma del capítulo 1. El fogón (`*`) está en la esquina.
    casa: {
      lighting: "day",
      rows: [
        "##########",
        "#*_______#",
        "#________#",
        "#________#",
        "#________#",
        "#________#",
        "####d#####",
      ],
      exits: [{ at: [4, 6], to: "main", arrive: [13, 5] }],
      // El mismo mapa con arte que en el capítulo 1.
      art: "cap01-casa-zacarias",
    },
  },

  player: { name: "María", color: 0xb5487a, at: [18, 44] },

  actors: [
    // ── En el camino ──
    {
      id: "dina",
      name: "Dina",
      at: [9, 28],
      color: 0xe0b84a,
      talk: [
        { when: { step: "cabra-en-el-paso" }, dialog: "dina-paso" },
        { when: { step: "convencer-cabra" }, dialog: "dina-espera" },
        { when: { step: "llegar-al-pueblo" }, dialog: "dina-camino" },
        { when: { step: "preparar-casa", not: ["leche-lista"] }, dialog: "dina-leche", set: "leche-lista" },
        { when: { step: "preparar-casa" }, dialog: "dina-leche-lista" },
        { when: { step: ["despedida", "volver-a-nazaret"] }, dialog: "dina-adios" },
        { dialog: "dina-pueblo" },
      ],
    },
    // Reina, echada en el paso: no hay por dónde rodearla.
    {
      id: "reina",
      name: "Reina",
      kind: "animal",
      at: [7, 27],
      color: 0xe3d5b8,
      talk: [
        { when: { step: "convencer-cabra", flags: ["tiene-romero"] }, dialog: "reina-romero", set: "reina-contenta", unset: "tiene-romero" },
        { when: { step: "convencer-cabra", flags: ["tiene-cardo"] }, dialog: "reina-cardo", unset: "tiene-cardo" },
        { when: { step: "convencer-cabra", flags: ["tiene-tomillo"] }, dialog: "reina-tomillo", unset: "tiene-tomillo" },
        { when: { step: ["intro", "cabra-en-el-paso", "convencer-cabra"] }, dialog: "reina-echada" },
        { when: { step: "llegar-al-pueblo" }, dialog: "reina-camina" },
        { dialog: "reina-pasta" },
      ],
    },
    planta("cardo", [11, 35], 0x8a6fa8),
    planta("tomillo", [4, 33], 0x8f9a4e),
    planta("romero", [23, 29], 0x4f7f7a),

    // ── El pueblo ──
    // Tirsa va de su casa a la calle, a conversar con Abner, que siempre está en el mismo sitio.
    {
      id: "tirsa",
      name: "Tirsa",
      at: [6, 11],
      color: 0xb0603a,
      routine: [
        { at: [11, 12], wait: 2500 },
        { at: [19, 11], wait: 7000, chat: true },
        { at: [6, 11], wait: 3500 },
      ],
      talk: [
        { when: { step: "preparar-casa" }, dialog: "tirsa-nombre" },
        { when: { step: ["despedida", "volver-a-nazaret"] }, dialog: "tirsa-adios" },
        { dialog: "tirsa" },
      ],
    },
    {
      id: "abner",
      name: "Abner",
      at: [20, 11],
      color: 0x6f5a8a,
      talk: [
        { when: { step: "preparar-casa" }, dialog: "abner-nombre" },
        { when: { step: ["despedida", "volver-a-nazaret"] }, dialog: "abner-adios" },
        { dialog: "abner" },
      ],
    },
    { id: "gallina1", name: "Gallina", kind: "animal", at: [4, 7], color: 0xf1ece0, wander: 2 },
    { id: "gallina2", name: "Gallina", kind: "animal", at: [16, 17], color: 0xa8743f, wander: 2 },

    // ── En la casa ──
    {
      id: "elisabet",
      name: "Elisabet",
      map: "casa",
      at: [3, 2],
      color: 0xa8577e,
      talk: [
        { when: { step: "saludar-elisabet" }, dialog: "saludo" },
        { when: { step: "preparar-casa" }, dialog: "elisabet-animo" },
        { when: { step: "despedida" }, dialog: "despedida" },
        { dialog: "elisabet-adios" },
      ],
    },
    {
      id: "zacarias",
      name: "Zacarías",
      map: "casa",
      at: [6, 5],
      color: 0x2f6f73,
      talk: [
        { when: { step: "saludar-elisabet" }, dialog: "zacarias-espera" },
        { when: { step: "preparar-casa", not: ["cuna-lista"] }, dialog: "cuna-senas" },
        { when: { step: "preparar-casa" }, dialog: "zacarias-cuna" },
        { dialog: "zacarias-adios" },
      ],
    },
    {
      id: "arcon",
      name: "Arcón",
      kind: "object",
      map: "casa",
      at: [8, 2],
      color: 0x7a5230,
      talk: [{ when: { step: "preparar-casa", not: ["mantita-lista"] }, dialog: "mantita", set: "mantita-lista" }, { dialog: "arcon" }],
    },
    { id: "cuna", name: "Cuna", kind: "object", map: "casa", at: [7, 5], color: 0xc9a25a },
    { id: "mesa", name: "Mesa", kind: "object", map: "casa", at: [5, 3], color: 0x8a6a45 },
    { id: "tinaja", name: "Tinaja", kind: "object", map: "casa", at: [1, 5], color: 0xb07a4f },

    // ── En el patio, en la escena del nombre ──
    { id: "cuna-patio", name: "Cuna", kind: "object", at: [13, 6], color: 0xc9a25a, hidden: true },
    invitado(1, [9, 6], 0x7f9a6a),
    invitado(2, [18, 6], 0x5f7f99),
    invitado(3, [8, 8], 0x8b8f99),
    invitado(4, [11, 9], 0x5c8b65),
    invitado(5, [17, 9], 0x8b7d6b),
    invitado(6, [19, 8], 0x4a5f7a),
  ],

  items: [
    { flag: "tiene-cardo", name: "Planta con espinas", color: 0x8a6fa8, hint: "¿Le gustará a Reina?" },
    { flag: "tiene-tomillo", name: "Planta de hojas redondas", color: 0x8f9a4e, hint: "¿Le gustará a Reina?" },
    { flag: "tiene-romero", name: "Planta de hojas finitas", color: 0x4f7f7a, hint: "¿Le gustará a Reina?" },
  ],

  steps: [
    { id: "intro", goal: { type: "auto" }, onStart: [{ type: "say", dialog: "intro" }] },
    {
      id: "cabra-en-el-paso",
      objective: "Sube por el camino de la montaña",
      hint: "Cruza el arroyo por las piedras y sigue el camino de tierra hacia arriba. Antes del paso angosto hay alguien.",
      goal: { type: "talk", actor: "dina" },
    },
    {
      // Aquí el «!» no señala las plantas: la gracia es buscar la que describió Dina. Solo sale sobre Reina
      // cuando María ya lleva la correcta.
      id: "convencer-cabra",
      objective: "Tráele a Reina la planta que le gusta",
      hint: "Hojas finitas, como agujas, y un olor que se siente desde lejos. Crece entre las piedras: mira en la ladera, hacia la derecha.",
      goal: { type: "flags", all: ["reina-contenta"] },
      // María se aparta, Reina sale del paso y las dos la acompañan.
      onDone: [
        { type: "move", actor: "player", to: [6, 29], ms: 160 },
        { type: "move", actor: "reina", to: [8, 28] },
        { type: "say", dialog: "paso-libre" },
        { type: "join", actor: "dina" },
        { type: "join", actor: "reina" },
      ],
    },
    {
      id: "llegar-al-pueblo",
      objective: "Sube con Dina hasta el pueblo",
      hint: "El paso angosto está libre, arriba a la izquierda de la ladera. Después, sigue el camino de tierra.",
      goal: { type: "reach", zone: { x: 1, y: 11, w: 28, h: 2 } },
      onDone: [
        { type: "say", dialog: "llegada" },
        { type: "move", actor: "reina", to: [24, 8], ms: 100 },
        { type: "say", dialog: "reina-corre" },
        { type: "move", actor: "dina", to: [22, 8], ms: 120 },
      ],
    },
    {
      id: "saludar-elisabet",
      objective: "Entra a la casa y saluda a Elisabet",
      hint: {
        main: "La casa está arriba, al centro, detrás del patio de piedra con cerca. La puerta da al patio.",
        casa: "Elisabet está junto al fogón, arriba a la izquierda.",
      },
      goal: { type: "talk", actor: "elisabet" },
      // El saludo y el canto de María. Después, un salto de tiempo: pasan las semanas.
      onDone: [
        { type: "lighting", mode: "glory" },
        { type: "zoom", to: 1.4, ms: 1200 },
        { type: "flash", color: 0xfff1c4 },
        { type: "say", dialog: "elisabet-exclama" },
        { type: "wait", ms: 400 },
        { type: "say", dialog: "canto-de-maria" },
        { type: "wait", ms: 400 },
        { type: "lighting", mode: "day" },
        { type: "zoom", to: 1, ms: 900 },
        { type: "say", dialog: "bienvenida" },
        { type: "fade", mode: "out", ms: 900 },
        { type: "say", dialog: "pasan-semanas" },
        { type: "travel", map: "casa", at: [4, 4] },
        { type: "fade", mode: "in", ms: 900 },
        { type: "say", dialog: "que-falta" },
      ],
    },
    {
      id: "preparar-casa",
      objective: "Ayuda a preparar la casa para el bebé ({n}/{total})",
      hint: "En la casa, abre el arcón y mira qué necesita Zacarías. La leche la tiene Dina: está afuera, en el pasto a la derecha del patio.",
      goal: { type: "flags", all: ["mantita-lista", "cuna-lista", "leche-lista"] },
      // Otro salto de tiempo. Elisabet y Zacarías salen con María al patio, a despedirla.
      onDone: [
        { type: "fade", mode: "out", ms: 900 },
        { type: "say", dialog: "tres-meses" },
        { type: "join", actor: "elisabet" },
        { type: "join", actor: "zacarias" },
        { type: "travel", map: "main", at: [13, 8] },
        { type: "move", actor: "elisabet", to: [12, 7], ms: 20 },
        { type: "move", actor: "zacarias", to: [14, 7], ms: 20 },
        { type: "fade", mode: "in", ms: 900 },
      ],
    },
    {
      id: "despedida",
      objective: "Despídete de Elisabet",
      hint: "Elisabet y Zacarías están contigo en el patio.",
      goal: { type: "talk", actor: "elisabet" },
    },
    {
      id: "volver-a-nazaret",
      objective: "Toma el camino de regreso",
      hint: "Sal del patio y baja por el camino de tierra, entre las dos casas del sur.",
      goal: { type: "reach", zone: { x: 2, y: 16, w: 26, h: 1 } },
      onDone: [{ type: "say", dialog: "salida" }],
    },
    {
      // El nombre de Juan, sin María: no se juega, se ve pasando los diálogos. A oscuras, ella queda al pie de
      // la montaña y los demás se acomodan en el patio; la cámara va al patio y no vuelve.
      id: "su-nombre-es-juan",
      goal: { type: "auto" },
      onStart: [
        { type: "fade", mode: "out", ms: 900 },
        { type: "say", dialog: "nace-juan" },
        { type: "travel", map: "main", at: [18, 45] },
        { type: "move", actor: "elisabet", to: [12, 6], ms: 20 },
        { type: "move", actor: "zacarias", to: [14, 6], ms: 20 },
        { type: "move", actor: "tirsa", to: [10, 7], ms: 20 },
        { type: "move", actor: "abner", to: [16, 8], ms: 20 },
        { type: "move", actor: "dina", to: [17, 7], ms: 20 },
        { type: "move", actor: "reina", to: [18, 7], ms: 20 },
        { type: "show", actor: ["cuna-patio", ...INVITADOS] },
        { type: "pan", to: [13, 8], ms: 50 },
        { type: "fade", mode: "in", ms: 900 },
        { type: "wait", ms: 500 },
        { type: "say", dialog: "como-se-llama" },
        { type: "move", actor: "abner", to: [14, 8] },
        { type: "say", dialog: "preguntan-a-zacarias" },
        // Dina entra por la tablilla y se la lleva a Zacarías.
        { type: "move", actor: "dina", to: [13, 4], ms: 110 },
        { type: "hide", actor: "dina" },
        { type: "wait", ms: 500 },
        { type: "show", actor: "dina" },
        { type: "move", actor: "dina", to: [15, 6], ms: 110 },
        { type: "say", dialog: "escribe" },
        { type: "wait", ms: 900 },
        { type: "say", dialog: "el-nombre" },
        { type: "lighting", mode: "glory" },
        { type: "zoom", to: 1.3, ms: 1200 },
        { type: "flash", color: 0xfff1c4 },
        { type: "say", dialog: "canto-de-zacarias" },
        { type: "wait", ms: 400 },
        { type: "lighting", mode: "day" },
        { type: "zoom", to: 1, ms: 900 },
        { type: "say", dialog: "con-voz" },
        { type: "wait", ms: 400 },
        { type: "say", dialog: "final" },
      ],
    },
  ],

  dialogs: {
    intro: [
      { who: "narrator", text: "Pocos días después de la visita de Gabriel, María va de prisa a la zona montañosa de Judea." },
      { who: "player", text: "La abuela Raquel tenía razón: en las montañas hace frío." },
      { who: "player", text: "Lo que no me dijo es que todo era de subida." },
      { who: "player", text: "Elisabet, ya casi llego. Ánimo, piernas." },
    ],

    // El paso: Dina y su cabra.
    "dina-paso": [
      { who: "dina", text: "¡Hola! Si vas para arriba, vas a tener que esperar. No es por mí. Es por ella." },
      { who: "narrator", text: "En la parte más angosta del camino hay una cabra echada. No hay por dónde rodearla." },
      { who: "player", text: "¿Es terca?" },
      { who: "dina", text: "No es terca. Tiene convicciones." },
      { who: "dina", text: "Se llama Reina. Cuando se echa, solo se para por una planta que le encanta." },
      { who: "player", text: "¿Cuál planta?" },
      { who: "dina", text: "El nombre no me lo sé. Tiene hojas finitas, como agujas, y se huele desde lejos. Crece entre las piedras." },
      { who: "dina", text: "Yo iría, pero si la dejo sola se le ocurren ideas." },
      { who: "player", text: "Voy yo. Una de las dos tiene prisa, y no es ella." },
    ],
    "dina-espera": [{ who: "dina", text: "Hojas como agujas y olor fuerte. Aquí te esperamos, sin movernos. Sobre todo Reina." }],
    "reina-echada": [{ who: "narrator", text: "La cabra mira a María. Mastica. No se mueve." }],
    cardo: [{ who: "narrator", text: "Una planta de flores moradas, llena de espinas." }],
    "cardo-arranca": [
      { who: "narrator", text: "Una planta de flores moradas, llena de espinas. María arranca una rama." },
      { who: "player", text: "¡Ay! Ojalá le guste, porque a mí no." },
    ],
    tomillo: [{ who: "narrator", text: "Una planta bajita, de hojas redondas y pequeñas. Huele suave." }],
    "tomillo-arranca": [
      { who: "narrator", text: "Una planta bajita, de hojas redondas y pequeñas. María arranca una rama." },
      { who: "player", text: "Huele rico. Si Reina no la quiere, me la llevo para la sopa." },
    ],
    romero: [{ who: "narrator", text: "Una planta de hojas finitas, como agujas, entre las piedras. Se huele desde lejos." }],
    "romero-arranca": [
      { who: "narrator", text: "Entre las piedras hay una planta de hojas finitas, como agujas. María la olió antes de verla." },
      { who: "player", text: "Esta sí huele fuerte. Vamos a ver qué opina Reina." },
    ],
    "ya-la-llevas": [{ who: "narrator", text: "María ya lleva una rama de esta planta." }],
    "reina-cardo": [
      { who: "narrator", text: "Reina huele la rama. Mira a María. Vuelve a mirar la rama." },
      { who: "dina", text: "Las cabras comen de todo. Reina no." },
    ],
    "reina-tomillo": [
      { who: "narrator", text: "Reina le da una sola mordida y vuelve a apoyar la cabeza en el suelo." },
      { who: "dina", text: "¡Casi! Pero la que le gusta tiene las hojas como agujas." },
    ],
    "reina-romero": [
      { who: "narrator", text: "Reina levanta las orejas. Después, la cabeza. Después, todo lo demás." },
      { who: "player", text: "¿Esto era? ¿Romero?" },
      { who: "dina", text: "¡Romero! Ese era el nombre." },
    ],
    "paso-libre": [
      { who: "player", text: "Voy al pueblo, a la casa de Zacarías y Elisabet. ¿Los conoces?" },
      { who: "dina", text: "¡Son mis vecinos! Vamos, te llevo. Reina ya decidió que también viene." },
      { who: "dina", text: "A doña Elisabet casi no la vemos desde hace meses. Y don Zacarías volvió de Jerusalén sin voz." },
      { who: "player", text: "¿Sin voz?" },
      { who: "dina", text: "Ni una palabra. Y eso que antes no había quien lo callara." },
    ],
    "dina-camino": [{ who: "dina", text: "¿Que si falta mucho? Según yo, no. Según Reina, siempre." }],
    "reina-camina": [{ who: "narrator", text: "Reina camina como si subir hubiera sido idea suya." }],

    // El pueblo.
    llegada: [
      { who: "dina", text: "¡Llegamos! La casa de ellos es la del patio con cerca, arriba al centro." },
      { who: "narrator", text: "Reina ve pasto fresco al otro lado de la calle." },
    ],
    "reina-corre": [{ who: "dina", text: "¡Reina! ¡Ese pasto es de don Abner! Ve tú, María, yo me encargo." }],
    "dina-pueblo": [{ who: "dina", text: "La casa es la del patio con cerca. Yo me quedo negociando con Reina." }],
    "reina-pasta": [{ who: "narrator", text: "Reina come pasto. De vez en cuando levanta la cabeza, por si alguien trae romero." }],
    tirsa: [
      { who: "tirsa", text: "¿Y tú de quién eres, muchacha?" },
      { who: "player", text: "Soy María, parienta de Elisabet. Vengo de Nazaret." },
      { who: "tirsa", text: "¿De Nazaret? ¿Con esas subidas? Entra, entra, que allá te dan algo caliente." },
    ],
    abner: [{ who: "abner", text: "Esa cabra se está comiendo mi pasto. La miro, me mira, y sigue comiendo." }],
    "puerta-casa": [{ who: "narrator", text: "Adentro no queda nadie: todos salieron al patio a despedir a María." }],

    // El saludo.
    saludo: [
      { who: "narrator", text: "Elisabet está junto al fogón, de espaldas a la puerta." },
      { who: "player", text: "¡Elisabet! ¡Soy yo, María!" },
    ],
    "elisabet-exclama": [
      { who: "narrator", text: "Al escuchar el saludo de María, el bebé de Elisabet salta en su vientre, y Elisabet se llena del Espíritu Santo." },
      { who: "elisabet", text: "Dios te ha bendecido más que a todas las mujeres, y tu hijo es bendito." },
      { who: "elisabet", text: "¿Por qué tengo este honor, que la madre de mi Señor venga a visitarme?" },
      { who: "elisabet", text: "Cuando escuché tu saludo, el bebé saltó de alegría en mi vientre." },
      { who: "elisabet", text: "Eres bendita porque creíste que el Señor haría lo que te dijo." },
    ],
    "canto-de-maria": [
      { who: "player", text: "Oh, cuánto alaba mi alma al Señor. ¡Cuánto mi espíritu se alegra en Dios mi Salvador!" },
      { who: "player", text: "Pues se fijó en su humilde sierva, y de ahora en adelante todas las generaciones me llamarán bendita." },
      { who: "player", text: "Pues el Poderoso es santo y ha hecho grandes cosas por mí." },
    ],
    bienvenida: [
      { who: "narrator", text: "Se abrazan. Ríen y lloran, un poco de cada cosa." },
      { who: "elisabet", text: "Y ahora siéntate, que vienes de lejos. ¿Tienes hambre? ¿Tienes frío?" },
      { who: "player", text: "Un poco de las dos cosas. Y mi vecina Raquel te manda saludos." },
      { who: "narrator", text: "Desde su rincón, Zacarías saluda con las dos manos. Se nota que tiene muchísimo que decir." },
    ],
    "zacarias-espera": [{ who: "narrator", text: "Zacarías se lleva un dedo a los labios y señala a Elisabet. Quiere ver su cara cuando sepa quién llegó." }],
    "pasan-semanas": [{ who: "narrator", text: "María se queda con Elisabet. Pasan los días, y después las semanas." }],

    // Preparar la casa.
    "que-falta": [
      { who: "elisabet", text: "Ya falta poco para que nazca. A ver: la mantita del arcón, un poco de leche y…" },
      { who: "narrator", text: "Se oye un golpe. A la cuna se le acaba de caer una tabla." },
      { who: "elisabet", text: "…y la cuna." },
      { who: "player", text: "Tú quédate sentada. Yo me encargo." },
    ],
    "elisabet-animo": [{ who: "elisabet", text: "Te ayudaría, pero pararme ya me toma media mañana." }],
    arcon: [{ who: "narrator", text: "Un arcón de madera, con la ropa de la casa bien doblada." }],
    mantita: [
      { who: "narrator", text: "En el arcón hay una mantita de bebé, muy bien doblada." },
      { who: "player", text: "Qué linda. ¿La acabas de tejer?" },
      { who: "elisabet", text: "La tejí hace muchos años, por si acaso. La saco, la miro y la vuelvo a guardar." },
      { who: "elisabet", text: "Esta vez déjala afuera." },
    ],
    "cuna-senas": [
      { who: "narrator", text: "Zacarías es sacerdote, no carpintero. Se nota." },
      { who: "narrator", text: "Señala la cuna, estira la mano y la inclina de un lado al otro. ¿Qué querrá decir?", choices: SENAS_CUNA },
    ],
    "cuna-barco": [{ who: "narrator", text: "Zacarías lo piensa. La idea le gusta, pero niega con la cabeza.", choices: SENAS_CUNA }],
    "cuna-mareo": [{ who: "narrator", text: "Zacarías abre mucho los ojos: en eso no había pensado. Pero no, tampoco es eso.", choices: SENAS_CUNA }],
    "cuna-entiende": [
      { who: "narrator", text: "¡Eso! Zacarías aplaude. María sostiene la cuna mientras él arregla la pata más corta." },
      { who: "player", text: "José la habría arreglado en un momento. Pero a esta se le nota el cariño." },
    ],
    "zacarias-cuna": [{ who: "narrator", text: "Zacarías empuja la cuna con un dedo. No cojea. La empuja otra vez, solo por el gusto." }],
    "dina-leche": [
      { who: "player", text: "Dina, ¿tendrás un poco de leche para Elisabet?" },
      { who: "dina", text: "¡Para doña Elisabet, toda! Reina, colabora, que esto es importante." },
      { who: "narrator", text: "Reina colabora. Una ramita de romero ayudó a convencerla." },
      { who: "dina", text: "Ya mismo se la llevo. Tú sigue con lo tuyo." },
    ],
    "dina-leche-lista": [{ who: "dina", text: "La leche ya está en camino. Reina pide que le reconozcan el trabajo." }],
    "tirsa-nombre": [{ who: "tirsa", text: "¡Un bebé en esa casa, después de tantos años! Yo ya le preparé tres regalos." }],
    "abner-nombre": [
      { who: "abner", text: "Si es niño, se va a llamar Zacarías, como el papá." },
      { who: "player", text: "¿Ya lo decidieron ellos?" },
      { who: "abner", text: "No hace falta. Eso se sabe." },
    ],

    // La despedida.
    "tres-meses": [{ who: "narrator", text: "Así pasan unos tres meses. A María le llega la hora de volver a su casa." }],
    despedida: [
      { who: "elisabet", text: "Tres meses, y se me fueron volando." },
      { who: "player", text: "A mí también. Prométeme que vas a descansar." },
      { who: "elisabet", text: "Te prometo que lo voy a intentar. ¿Y tú? ¿Cómo estás?" },
      { who: "player", text: "Contenta. Y un poco nerviosa. En Nazaret me espera José, y tengo mucho que contarle." },
      { who: "elisabet", text: "Dios no te ha soltado hasta ahora. Tampoco te va a soltar en el camino." },
      { who: "narrator", text: "Zacarías se pone una mano en el corazón y con la otra señala al cielo." },
      { who: "player", text: "Esa la entendí a la primera. Gracias, Zacarías." },
    ],
    "elisabet-adios": [{ who: "elisabet", text: "Ve con Dios, María. Y abrígate." }],
    "zacarias-adios": [{ who: "narrator", text: "Zacarías le da pan para el camino. Alcanza para ir a Nazaret y volver dos veces." }],
    "dina-adios": [{ who: "dina", text: "¿Ya te vas? ¿Y ahora quién le va a traer romero a Reina?" }],
    "tirsa-adios": [{ who: "tirsa", text: "¡Buen viaje, María! Ahora las subidas te tocan de bajada." }],
    "abner-adios": [{ who: "abner", text: "Buen viaje, muchacha. Apenas nazca, te mandamos noticias del pequeño Zacarías." }],
    salida: [{ who: "narrator", text: "María deja atrás el pueblo y baja por la montaña, de regreso a Nazaret." }],

    // La escena del nombre, sin María.
    "nace-juan": [
      { who: "narrator", text: "Se cumple el tiempo, y Elisabet da a luz un hijo varón." },
      { who: "narrator", text: "Cuando el bebé cumple ocho días, vecinos y parientes se reúnen para la ceremonia." },
    ],
    "como-se-llama": [
      { who: "narrator", text: "La casa no alcanza para tanta gente. El patio, casi tampoco." },
      { who: "tirsa", text: "¡Miren esa carita! Es igualito al papá." },
      { who: "abner", text: "Entonces no hay nada que pensar: se llama Zacarías." },
      { who: "tirsa", text: "Yo ya le digo Zacaritas." },
      { who: "elisabet", text: "¡No! ¡Su nombre es Juan!" },
      { who: "narrator", text: "Todos se quedan callados. Hasta Reina deja de masticar." },
      { who: "abner", text: "¿Cómo? No hay nadie en tu familia con ese nombre." },
      { who: "tirsa", text: "Que lo diga el papá." },
    ],
    "preguntan-a-zacarias": [
      { who: "narrator", text: "Le preguntan por gestos a Zacarías cómo quiere que se llame." },
      { who: "narrator", text: "Abner señala al bebé, se señala la boca y levanta los hombros, todo a la vez." },
      { who: "narrator", text: "Zacarías lleva meses haciendo señas. Reconoce el esfuerzo." },
      { who: "narrator", text: "Después estira una mano y, con la otra, escribe en el aire." },
      { who: "dina", text: "¡Esa la entendí! ¡Quiere una tablilla para escribir!" },
    ],
    escribe: [
      { who: "dina", text: "Aquí está, don Zacarías." },
      { who: "narrator", text: "El patio entero se inclina para mirar. Zacarías escribe despacio." },
    ],
    "el-nombre": [
      { who: "narrator", text: "«Su nombre es Juan»." },
      { who: "narrator", text: "Al instante, Zacarías puede hablar de nuevo y comienza a alabar a Dios." },
    ],
    "canto-de-zacarias": [
      { who: "zacarias", text: "Alaben al Señor, el Dios de Israel, porque ha visitado y redimido a su pueblo." },
      { who: "zacarias", text: "Y tú, mi pequeño hijo, serás llamado profeta del Altísimo, porque prepararás el camino para el Señor." },
      { who: "zacarias", text: "Gracias a la tierna misericordia de Dios, la luz matinal del cielo está a punto de brillar entre nosotros," },
      { who: "zacarias", text: "para dar luz a los que están en oscuridad y en sombra de muerte, y para guiarnos al camino de la paz." },
    ],
    "con-voz": [
      { who: "zacarias", text: "¡Elisabet! ¡Estoy hablando! ¿Me oyes? ¡Estoy hablando!" },
      { who: "elisabet", text: "Te oigo. Te oye todo el pueblo." },
      { who: "zacarias", text: "Tengo meses enteros de cosas que decirte." },
      { who: "elisabet", text: "Entonces siéntate y cuéntamelo todo, con detalles." },
      { who: "zacarias", text: "Y en Jerusalén hay un niño al que le debo una historia. La mejor que tengo." },
    ],
    final: [
      { who: "narrator", text: "La noticia corre por todas las colinas de Judea. Los que la oyen se preguntan: «¿Qué llegará a ser este niño?»." },
      { who: "narrator", text: "La historia continúa en el capítulo 4: El sueño de José." },
    ],
  },

  ending: {
    verse: "Oh, cuánto alaba mi alma al Señor. ¡Cuánto mi espíritu se alegra en Dios mi Salvador!",
    reference: "Lucas 1:46-47",
    reflection: "María no se guardó la alegría: fue a compartirla. ¿A quién le quieres contar algo bueno que Dios ha hecho por ti?",
  },
};

export default chapter;
