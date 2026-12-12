import type { Chapter, Choice, Line } from "@/game/novena/types";

// Capítulo 4 · El sueño de José (Mateo 1:18-25).
// José espera a María, que lleva tres meses en Judea. Mientras tanto, Hana le encarga un gallinero a prueba de Pinta:
// José junta las tablas, las clavijas y las medidas de la gallina, y lo arma en el banco. Justo entonces vuelve María y
// le cuenta lo del ángel y el niño que espera. José sale a caminar, decide romper el compromiso en silencio y, esa
// noche, un ángel le habla en sueños. Al despertar, va a buscar a María.
//
// El barrio es el del capítulo 2 (las mismas filas), salvo el campo de arriba de la plaza, donde María perseguía a
// Pinta: aquí están el taller de José y el corral del burro. El capítulo 5 usa este mismo taller y este barrio. Los
// vecinos tienen los ids y colores del capítulo 2; José, María y el burro, los del capítulo 9. El encargo es el
// gallinero de Hana; la mesa para la boda espera en el taller (en el capítulo 5, el encargo es el yugo de Esdras).
//
// Lo que se cita de la Biblia es de la Nueva Traducción Viviente (NTV): Mateo 1:19 (lo que decide José), las palabras
// del ángel (1:20-21) y el versículo del cierre (1:23).
// Fuente: NTV, Mateo 1:18-25, Bible Gateway, revisada el 10 de diciembre de 2026.
// https://www.biblegateway.com/passage/?search=Mateo%201%3A18-25&version=NTV

/** Lo que hace falta para el gallinero: se lleva hasta armarlo en el banco. */
const MATERIALES = ["tiene-tablas", "tiene-clavijas", "tiene-medidas"];

/**
 * Armar el gallinero: dos preguntas. Una respuesta equivocada vuelve a la misma pregunta, con el mismo texto (así se
 * nota que es la misma).
 */
const POR_DONDE: Line = {
  who: "narrator",
  text: "¿Por dónde empieza José?",
  choices: [
    { text: "Clavar todo de una vez", next: "armar-apurado" },
    { text: "Medir y marcar las tablas", next: "armar-cortar" },
  ] satisfies Choice[],
};
const LA_PUERTA: Line = {
  who: "narrator",
  text: "Las tablas ya están cortadas. ¿Y la puerta?",
  choices: [
    { text: "Dejarla sin traba", next: "armar-sin-traba" },
    { text: "Ponerle una traba doble", next: "gallinero-listo" },
  ],
};

const chapter: Chapter = {
  // El taller de José (el capítulo 5 usa el mismo). El banco de trabajo arriba a la izquierda, el cajón de las
  // clavijas en la esquina, la mesa para la boda al centro y las tablas arriba a la derecha. La puerta da a la calle.
  map: {
    lighting: "day",
    rows: [
      "##############",
      "#____________#",
      "#____________#",
      "#____________#",
      "#____________#",
      "#____________#",
      "######d#######",
    ],
    // Se sale frente a la puerta del taller, como en el capítulo 2 (en [12, 5] pasa corriendo Jonatán).
    exits: [{ at: [6, 6], to: "plaza", arrive: [12, 4] }],
  },

  maps: {
    // Nazaret: el barrio del capítulo 2, con el taller de José y el corral del burro en el campo de arriba de la plaza
    // (el capítulo 5 usa el mismo). Arriba a la izquierda, la casa de María; arriba a la derecha, la de Hana. Al centro,
    // la plaza con el pozo. Abajo, las casas de Noa (con la abuela Raquel al lado) y de Miriam, con el huerto en medio.
    // La calle sale al este, hacia las afueras.
    plaza: {
      lighting: "day",
      rows: [
        "##############################",
        "#########.#####.fffff#########",
        "#########.#####.f...f#########",
        "#########.##d##.ff.ff#########",
        "#####d###............##d######",
        "#.._____*....______..........#",
        "#..______....______..........#",
        "#T...,......b______.........T#",
        "#....,.......______.T....b...#",
        "#....,.......______..........#",
        "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,",
        "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,",
        "#............................#",
        "#.##d###....fff.fff...##d###.#",
        "#.######b...f...b.f...######.#",
        "#.######...Tfb...bf...######.#",
        "#.######....f.....f...######.#",
        "#...........fffffffb........T#",
        "#........T...........T.......#",
        "##############################",
      ],
      exits: [{ at: [12, 3], to: "main", arrive: [6, 4] }],
    },
    // Las afueras de Nazaret: un camino entre olivos, donde José camina solo mientras decide. Se llega con `travel`.
    afueras: {
      lighting: "day",
      rows: [
        "######################",
        "#T..T...T....T...T..T#",
        "#....b.........b.....#",
        ",,,,,,,,,,,,,,,,,,,,,#",
        "#.....T.......b......#",
        "#T...T....T.....T...T#",
        "######################",
      ],
    },
    // El sueño: un camino de luz entre aguas quietas. Al final, el ángel.
    sueno: {
      lighting: "glory",
      rows: [
        "#################",
        "#~~~~~~~~~~~~~~~#",
        "#~.............~#",
        "#~.,,,,,,,,,,,.~#",
        "#~.............~#",
        "#~~~~~~~~~~~~~~~#",
        "#################",
      ],
    },
  },

  player: { name: "José", color: 0x5f7a4a, at: [6, 3] },

  actors: [
    // ── En el taller ──
    {
      id: "banco",
      name: "Banco",
      kind: "object",
      at: [3, 2],
      color: 0x7a5230,
      talk: [
        { when: { step: "construir" }, dialog: "armar", unset: MATERIALES },
        { when: { step: "materiales" }, dialog: "banco-espera" },
        { dialog: "banco" },
      ],
    },
    {
      id: "mesa",
      name: "Mesa",
      kind: "object",
      at: [8, 2],
      color: 0xa0784a,
      talk: [
        { when: { step: ["caminar", "sueno"] }, dialog: "mesa-duele" },
        { when: { step: "ir-con-maria" }, dialog: "mesa-despues" },
        { dialog: "mesa" },
      ],
    },
    {
      id: "cajon",
      name: "Cajón",
      kind: "object",
      at: [1, 1],
      color: 0x8a6a45,
      talk: [
        { when: { step: "materiales", not: ["tiene-clavijas"] }, dialog: "toma-clavijas", set: "tiene-clavijas" },
        { dialog: "cajon" },
      ],
    },
    {
      id: "tablas",
      name: "Tablas",
      kind: "object",
      at: [11, 1],
      color: 0x9a7448,
      talk: [
        { when: { step: "materiales", not: ["tiene-tablas"] }, dialog: "toma-tablas", set: "tiene-tablas" },
        { dialog: "tablas" },
      ],
    },
    { id: "tablas2", name: "Tablas", kind: "object", at: [12, 1], color: 0x8a6a45 },
    // Aparece junto al banco al terminarlo, donde José no puede estar parado (para hablar con el banco hay que
    // ponerse al lado, no en diagonal).
    {
      id: "gallinero",
      name: "Gallinero",
      kind: "object",
      at: [4, 1],
      color: 0xc9a25a,
      hidden: true,
      talk: { default: "gallinero" },
    },
    // Hana entra a encargar el gallinero; después, María vuelve de Judea. Las dos entran y salen por la puerta.
    { id: "hana-taller", name: "Hana", at: [6, 5], color: 0xb0603a, hidden: true },
    // No puede empezar en la misma casilla que Hana: aparece al lado de la puerta.
    { id: "maria-taller", name: "María", at: [7, 5], color: 0xb5487a, hidden: true },
    // Al final, María ya vive con José: junto a la mesa de la boda.
    { id: "maria-casa", name: "María", at: [7, 3], color: 0xb5487a, hidden: true },

    // ── El barrio ──
    // María está en su casa, pero José va a verla recién después del sueño.
    {
      id: "maria",
      name: "María",
      map: "plaza",
      at: [5, 5],
      color: 0xb5487a,
      hidden: true,
      talk: { "ir-con-maria": "maria-sueno" },
    },
    {
      id: "hana",
      name: "Hana",
      map: "plaza",
      at: [22, 6],
      color: 0xb0603a,
      talk: [
        { when: { step: "materiales", not: ["tiene-medidas"] }, dialog: "hana-mide" },
        { when: { step: "materiales" }, dialog: "hana-medida" },
        { when: { step: "caminar" }, dialog: "hana-pinta" },
        { dialog: "hana" },
      ],
    },
    {
      id: "pinta",
      name: "Pinta",
      kind: "animal",
      map: "plaza",
      at: [24, 7],
      color: 0xd9c9a8,
      wander: 2,
      talk: [
        { when: { step: "materiales", not: ["tiene-medidas"] }, dialog: "mide-a-pinta", set: "tiene-medidas" },
        { dialog: "pinta" },
      ],
    },
    // La abuela Raquel va de su casa (al lado de la de Noa) a la plaza, a conversar con Esdras.
    {
      id: "raquel",
      name: "Abuela Raquel",
      map: "plaza",
      at: [8, 12],
      color: 0x6f5a8a,
      routine: [
        { at: [14, 6], wait: 7000, chat: true },
        { at: [8, 12], wait: 4000 },
      ],
      talk: { caminar: "raquel-boda", default: "raquel" },
    },
    // Esdras va del taller (a ver qué hace José) a la plaza.
    {
      id: "esdras",
      name: "Esdras",
      map: "plaza",
      at: [15, 6],
      color: 0x4f6f8f,
      routine: [
        { at: [11, 4], wait: 4000 },
        { at: [15, 6], wait: 6000, chat: true },
      ],
      talk: { caminar: "esdras-boda", default: "esdras" },
    },
    { id: "noa", name: "Noa", map: "plaza", at: [7, 12], color: 0x5c8b65, talk: { caminar: "noa-granada", default: "noa" } },
    { id: "miriam", name: "Miriam", map: "plaza", at: [19, 14], color: 0x9970a1, talk: { caminar: "miriam-hierbas", default: "miriam" } },
    // Jonatán corre alrededor de la plaza.
    {
      id: "jonatan",
      name: "Jonatán",
      map: "plaza",
      at: [12, 9],
      color: 0xc77d3a,
      pace: 200,
      routine: [
        { at: [12, 5], wait: 300 },
        { at: [19, 5], wait: 300 },
        { at: [19, 9], wait: 300 },
        { at: [12, 9], wait: 1500 },
      ],
      talk: { caminar: "jonatan-lento", default: "jonatan" },
    },
    { id: "pozo", name: "Pozo", kind: "object", map: "plaza", at: [15, 7], color: 0x7596a3, talk: { default: "pozo" } },
    { id: "burro", name: "Burro", kind: "animal", map: "plaza", at: [17, 2], color: 0x8b7d6b, talk: { default: "burro" } },
    // La cabra no lleva el color del capítulo 2, que ahora es el del burro, ni el de Reina, la cabra del capítulo 3.
    { id: "cabra", name: "Cabra", kind: "animal", map: "plaza", at: [10, 13], color: 0x6b5a48, wander: 2, pace: 300 },
    { id: "gallina1", name: "Gallina", kind: "animal", map: "plaza", at: [21, 8], color: 0xf1ece0, wander: 2 },
    { id: "gallina2", name: "Gallina", kind: "animal", map: "plaza", at: [27, 5], color: 0xa8743f, wander: 2 },

    // ── El sueño ──
    { id: "angel", name: "Ángel del Señor", map: "sueno", at: [14, 3], color: 0xfffbe8, floating: true, talk: { sueno: "angel" } },
  ],

  items: [
    { flag: "tiene-tablas", name: "Tablas", color: 0x9a7448, hint: "Las más derechas del taller, para el gallinero." },
    { flag: "tiene-clavijas", name: "Clavijas", color: 0x8a6a45, hint: "Clavijas de madera para encajar las tablas." },
    { flag: "tiene-medidas", name: "Medidas de Pinta", color: 0xd9c9a8, hint: "Un palmo y medio. Dos, si se enoja." },
  ],

  steps: [
    {
      id: "intro",
      goal: { type: "auto" },
      onStart: [
        { type: "say", dialog: "intro" },
        { type: "show", actor: "hana-taller" },
        { type: "move", actor: "hana-taller", to: [6, 4], ms: 200 },
        { type: "say", dialog: "hana-encargo" },
        { type: "move", actor: "hana-taller", to: [6, 6], ms: 160 },
        { type: "hide", actor: "hana-taller" },
      ],
    },
    {
      id: "materiales",
      objective: "Junta lo necesario para el gallinero ({n}/{total})",
      hint: {
        main: "Las tablas están arriba a la derecha del taller y las clavijas, en el cajón de la esquina de arriba a la izquierda. Pinta anda afuera.",
        plaza: "Pinta anda por el patio de Hana, arriba a la derecha del barrio. Las tablas y las clavijas están en el taller.",
      },
      goal: { type: "flags", all: MATERIALES },
    },
    {
      id: "construir",
      objective: "Arma el gallinero en el banco",
      hint: { main: "El banco de trabajo está arriba a la izquierda del taller.", plaza: "El banco de trabajo está dentro del taller." },
      goal: { type: "talk", actor: "banco" },
      // Vuelve María.
      onDone: [
        { type: "show", actor: "gallinero" },
        { type: "wait", ms: 500 },
        { type: "show", actor: "maria-taller" },
        { type: "move", actor: "maria-taller", to: [6, 4], ms: 260 },
        { type: "say", dialog: "maria-vuelve" },
        { type: "move", actor: "maria-taller", to: [6, 6], ms: 300 },
        { type: "hide", actor: "maria-taller" },
        { type: "say", dialog: "jose-solo" },
      ],
    },
    {
      id: "caminar",
      objective: "Sal a caminar para pensar",
      hint: {
        main: "Sal del taller y sigue la calle hacia el este, hasta las afueras.",
        plaza: "La calle de tierra cruza el barrio y sale por el borde derecho, hacia las afueras.",
      },
      goal: { type: "reach", map: "plaza", zone: { x: 29, y: 10, w: 1, h: 2 } },
      // José camina solo por las afueras mientras decide, y se hace de noche. Esa noche, el sueño.
      onDone: [
        { type: "fade", mode: "out", ms: 900 },
        { type: "travel", map: "afueras", at: [1, 3] },
        { type: "fade", mode: "in", ms: 900 },
        { type: "move", actor: "player", to: [6, 3], ms: 450 },
        { type: "say", dialog: "decide-1" },
        { type: "move", actor: "player", to: [11, 3], ms: 450 },
        { type: "say", dialog: "decide-2" },
        { type: "lighting", mode: "night" },
        { type: "move", actor: "player", to: [16, 3], ms: 450 },
        { type: "say", dialog: "decide-3" },
        { type: "move", actor: "player", to: [19, 3], ms: 450 },
        { type: "fade", mode: "out", ms: 900 },
        { type: "travel", map: "main", at: [6, 3] },
        { type: "lighting", mode: "night" },
        { type: "fade", mode: "in", ms: 900 },
        { type: "say", dialog: "a-dormir" },
        { type: "fade", mode: "out", ms: 1400 },
        { type: "travel", map: "sueno", at: [2, 3] },
        { type: "fade", mode: "in", ms: 1600 },
        { type: "say", dialog: "en-el-sueno" },
      ],
    },
    {
      id: "sueno",
      objective: "Sigue el camino de luz",
      hint: { sueno: "El camino lleva hacia la derecha. Al final, alguien te espera." },
      goal: { type: "talk", actor: "angel" },
      // José despierta y va a buscar a María.
      onDone: [
        { type: "flash" },
        { type: "fade", mode: "out", ms: 1200 },
        { type: "travel", map: "main", at: [6, 3] },
        { type: "lighting", mode: "day" },
        { type: "show", actor: "maria" },
        { type: "fade", mode: "in", ms: 1000 },
        { type: "say", dialog: "despierta" },
      ],
    },
    {
      id: "ir-con-maria",
      objective: "Ve a ver a María",
      hint: {
        main: "Sal del taller. La casa de María está arriba a la izquierda del barrio, con su patio de piedra.",
        plaza: "La casa de María está arriba a la izquierda, con su patio de piedra. María está afuera.",
      },
      goal: { type: "talk", actor: "maria" },
      // A oscuras, salto de tiempo: José y María ya viven juntos en el taller. Ahí termina el capítulo.
      onDone: [
        { type: "fade", mode: "out", ms: 1000 },
        { type: "say", dialog: "poco-despues" },
        { type: "hide", actor: ["maria", "gallinero"] },
        { type: "travel", map: "main", at: [6, 3] },
        { type: "show", actor: "maria-casa" },
        { type: "fade", mode: "in", ms: 1000 },
        { type: "say", dialog: "en-casa" },
      ],
    },
  ],

  dialogs: {
    // El taller.
    intro: [
      { who: "narrator", text: "Nazaret. Hace tres meses que María está en Judea, en casa de su parienta Elisabet." },
      { who: "player", text: "Tres meses. Y yo aquí, contando los días… y las tablas." },
    ],
    "hana-encargo": [
      { who: "hana-taller", text: "¡José! Necesito un gallinero. Uno con puerta. Con una puerta muy firme." },
      { who: "player", text: "¿Pinta otra vez?" },
      { who: "hana-taller", text: "Se escapó cuatro veces esta semana. La quinta la pasó en el techo de la abuela Raquel." },
      { who: "player", text: "Un gallinero a prueba de Pinta. Hoy mismo me pongo." },
      { who: "hana-taller", text: "Mídela bien. Anda suelta por mi patio… por ahora." },
    ],
    banco: [{ who: "narrator", text: "El banco de trabajo de José. Tiene más marcas que años." }],
    "banco-espera": [{ who: "narrator", text: "El banco está listo. Todavía falta algo para el gallinero." }],
    mesa: [{ who: "narrator", text: "La mesa para la boda. José la hace sin apuro: quiere que dure toda la vida." }],
    "mesa-duele": [{ who: "narrator", text: "La mesa para la boda. José no se anima a mirarla." }],
    "mesa-despues": [{ who: "player", text: "Hoy la termino. Y que Esdras venga a mirarla todo lo que quiera." }],
    "toma-clavijas": [{ who: "narrator", text: "Un puñado de clavijas de madera. Aquí todo se encaja, nada se fuerza." }],
    cajon: [{ who: "narrator", text: "El cajón de las clavijas. Ordenado, como todo en el taller." }],
    "toma-tablas": [{ who: "narrator", text: "José elige las tablas más derechas. Para Pinta, lo mejor." }],
    tablas: [{ who: "narrator", text: "Tablas de ciprés, esperando su turno." }],
    gallinero: [{ who: "narrator", text: "El gallinero de Hana. Con traba doble. Ni Pinta sale de aquí." }],

    // Los materiales.
    "hana-mide": [{ who: "hana", text: "¿Vienes a medir a Pinta? Cuidado, que se infla." }],
    "hana-medida": [{ who: "hana", text: "¿Ya la mediste? Ahora sabe que algo le espera. Mírala cómo me mira." }],
    "mide-a-pinta": [
      { who: "narrator", text: "José mide a Pinta con un cordel. Pinta se infla para parecer más grande." },
      { who: "player", text: "Un palmo y medio. Dos, si se enoja." },
    ],
    pinta: [{ who: "narrator", text: "Pinta mira la puerta del patio. Está planeando algo." }],

    // El gallinero.
    armar: [{ who: "narrator", text: "José pone todo sobre el banco: las tablas, las clavijas y el cordel con las medidas." }, POR_DONDE],
    "armar-apurado": [
      { who: "narrator", text: "Las tablas quedan chuecas. Por esas rendijas, Pinta saldría caminando." },
      { who: "player", text: "Mide dos veces, corta una. Eso me enseñó mi papá." },
      POR_DONDE,
    ],
    "armar-cortar": [{ who: "narrator", text: "José mide, marca y corta. Las tablas quedan justas." }, LA_PUERTA],
    "armar-sin-traba": [
      { who: "player", text: "Una puerta simple, como la de cualquier gallinero…" },
      { who: "narrator", text: "José se imagina a Pinta abriéndola con el pico. Mejor no." },
      LA_PUERTA,
    ],
    "gallinero-listo": [
      { who: "narrator", text: "Encaja la última clavija y le pone una traba doble a la puerta." },
      { who: "player", text: "Listo. Ni Pinta sale de aquí." },
    ],

    // Vuelve María.
    "maria-vuelve": [
      { who: "maria-taller", text: "¿José?" },
      { who: "player", text: "¡María! Volviste. ¿Cómo está Elisabet? ¿Y el bebé?" },
      { who: "maria-taller", text: "Ya le falta poquito. Se va a llamar Juan." },
      { who: "maria-taller", text: "José, tengo que contarte algo. Y no sé por dónde empezar." },
      { who: "narrator", text: "María le cuenta todo: la visita del ángel Gabriel, lo que le dijo y el niño que espera." },
      { who: "maria-taller", text: "Sé que es difícil de creer. No te pido que me respondas ahora." },
    ],
    "jose-solo": [
      { who: "narrator", text: "María se va. José se queda solo, junto al gallinero recién terminado." },
      { who: "player", text: "Un niño… del Espíritu Santo…" },
      { who: "player", text: "Necesito caminar." },
    ],

    // El barrio mientras José camina.
    "esdras-boda": [
      { who: "esdras", text: "¡José! ¿Cómo va esa mesa para la boda? Todo Nazaret quiere verla." },
      { who: "player", text: "…Va." },
      { who: "esdras", text: "¿«Va»? ¿Nada más? Uy. Te dejo pensar tranquilo." },
    ],
    "raquel-boda": [
      { who: "raquel", text: "¡José! ¿Ya viste a María? Volvió de Judea." },
      { who: "player", text: "La vi, abuela." },
      { who: "raquel", text: "¿Y esa cara? Los novios de ahora no saben sonreír." },
    ],
    "noa-granada": [{ who: "noa", text: "Te ves cansado, José. ¿Quieres una granada? Es buena para… bueno, para todo." }],
    "miriam-hierbas": [{ who: "miriam", text: "José, mis hierbas dicen que necesitas sentarte un rato. Y yo también lo digo." }],
    "jonatan-lento": [{ who: "jonatan", text: "¿Por qué caminas tan despacio? ¿Estás contando las piedras?" }],
    "hana-pinta": [{ who: "hana", text: "José, ¿ya está el gallin…? Perdón, se te ve ocupado. Paso a buscarlo mañana." }],

    // El barrio, el resto del tiempo.
    esdras: [{ who: "esdras", text: "¡José! ¿Mucho trabajo? Paso más tarde por el taller, a mirar." }],
    raquel: [{ who: "raquel", text: "José, hijo. Si sabes algo nuevo, me cuentas. Y si no, pasa a saludar igual." }],
    noa: [{ who: "noa", text: "¡Buenos días, José! Las granadas siguen en su cesta. Esta vez con tapa." }],
    miriam: [{ who: "miriam", text: "Mis hierbas están preciosas, José. Gracias a María, que las regó antes de irse." }],
    jonatan: [{ who: "jonatan", text: "¿Me haces una espada de madera? ¿No? ¿Y un escudo?" }],
    hana: [{ who: "hana", text: "Pinta está en el patio, mirando el cielo. Algo trama." }],
    pozo: [{ who: "narrator", text: "El pozo del barrio. Aquí se saca agua… y todas las noticias del día." }],
    burro: [{ who: "narrator", text: "El burro de José. Por ahora solo carga leña. Ya le tocarán viajes más largos." }],

    // La decisión y el sueño.
    "decide-1": [{ who: "narrator", text: "José camina hasta las afueras del pueblo, donde ya no hay nadie." }],
    "decide-2": [
      { who: "narrator", text: "No deja de pensar en María y en el niño que espera." },
      { who: "narrator", text: "José, su prometido, era un hombre justo y no quiso avergonzarla en público;" },
      { who: "narrator", text: "por lo tanto, decidió romper el compromiso en privado." },
    ],
    "decide-3": [{ who: "player", text: "Nadie tiene por qué saberlo. Se lo diré a ella sola, sin hacer ruido." }],
    "a-dormir": [
      { who: "narrator", text: "Esa noche, José tarda en dormirse." },
      { who: "player", text: "Mañana se lo digo." },
    ],
    "en-el-sueno": [{ who: "narrator", text: "Y entonces, un sueño. Un camino de luz, y alguien que lo espera al final." }],
    angel: [
      { who: "angel", text: "José, hijo de David." },
      { who: "angel", text: "No tengas miedo de recibir a María por esposa," },
      { who: "angel", text: "porque el niño que lleva dentro de ella fue concebido por el Espíritu Santo." },
      { who: "angel", text: "Y tendrá un hijo y lo llamarás Jesús, porque él salvará a su pueblo de sus pecados." },
      { who: "player", text: "Jesús…" },
    ],
    despierta: [
      { who: "narrator", text: "José despierta. Afuera ya amanece." },
      { who: "player", text: "«No tengas miedo»… Eso me dijo." },
      { who: "player", text: "María. Tengo que ir a verla ahora mismo." },
    ],

    // Con María.
    "maria-sueno": [
      { who: "player", text: "María. Anoche tuve un sueño." },
      { who: "player", text: "Un ángel me dijo que no tuviera miedo de recibirte por esposa. Y que el niño se llamará Jesús." },
      { who: "narrator", text: "María no dice nada. Solo sonríe, con los ojos llenos de lágrimas." },
      { who: "player", text: "Te creo, María. Perdóname por haber dudado." },
      { who: "maria", text: "No hay nada que perdonar. Yo también necesité que un ángel me lo explicara." },
      { who: "player", text: "Entonces termino la mesa… y nos casamos." },
      { who: "maria", text: "Que sea pronto, José." },
    ],

    // El final: los dos en casa.
    "poco-despues": [{ who: "narrator", text: "Poco tiempo después…" }],
    "en-casa": [
      { who: "narrator", text: "José recibió a María en su casa, como le había dicho el ángel." },
      { who: "maria-casa", text: "La mesa quedó preciosa, José." },
      { who: "player", text: "Tenía que durar toda la vida." },
      { who: "narrator", text: "La historia continúa en el capítulo 5: El edicto." },
    ],
  },

  ending: {
    verse: "«¡Miren! ¡La virgen concebirá un niño! Dará a luz un hijo, y lo llamarán Emanuel, que significa “Dios está con nosotros”».",
    reference: "Mateo 1:23",
    reflection:
      "José tenía un plan para salir del problema sin hacerle daño a nadie, pero Dios tenía uno mejor. ¿Qué decisión difícil te gustaría poner en manos de Dios antes de tomarla?",
  },
};

export default chapter;
