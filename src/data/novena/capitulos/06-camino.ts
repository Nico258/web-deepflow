import type { Actor, Chapter, Choice, Line, Tile } from "@/game/novena/types";

// Capítulo 6 · El camino (Lucas 2:4-5).
// José, María y el burro van de Nazaret a Belén con medio Galilea en el camino, porque todos van a inscribirse
// al censo. En un cruce, un mercader les explica los dos caminos y José elige uno. Dos días después, en un paraje
// seco, el odre se vacía: una pastora les cuenta dónde hay un manantial escondido. Esa tarde acampan junto a una
// familia que conocieron en el cruce, y de noche, junto al fuego, José y María hablan del bebé y de lo que los
// espera en Belén. Al día siguiente, en las colinas de Judea, los envuelve una neblina: siguen los montoncitos de
// piedras que dejaron otros viajeros, un paso a la vez, hasta que la neblina se levanta y ven Belén (capítulo 7).
// La neblina es la pieza `fog` del motor: el camino se descubre caminando.
//
// Empalma con el capítulo 5 (salen de Nazaret con agua, los higos de Noa y la manta de la abuela Raquel, y
// Jonatán pidió una piedra de Belén) y con el 7 (llegan a Belén al atardecer; José guarda el último higo para el
// burro y María se imagina una Belén grande). José, María y el burro tienen los colores de los capítulos 5, 7 y 9.
//
// Lo que se cita de la Biblia es de la Nueva Traducción Viviente (NTV): Lucas 2:3 (en la introducción), Lucas 2:5
// (junto al fuego) y Salmos 119:105 (en el cierre, por la lámpara y el camino que se ve paso a paso).
// Fuentes: NTV en Bible Gateway, revisadas el 11 de diciembre de 2026.
// https://www.biblegateway.com/passage/?search=Lucas%202%3A1-7&version=NTV
// https://www.biblegateway.com/passage/?search=Salmos%20119%3A105&version=NTV
//
// Hiram, Eliab, Rebeca, Efraín, Rut y los viajeros son inventados.

/** La pregunta del cruce, siempre con el mismo texto: «Preguntarle a María» vuelve a ella. */
const POR_DONDE: Line = {
  who: "narrator",
  text: "¿Por dónde siguen?",
  choices: [
    { text: "Por las colinas de Samaria", set: "por-las-colinas", next: "por-las-colinas" },
    { text: "Por el valle del Jordán", set: "por-el-valle", next: "por-el-valle" },
    { text: "Preguntarle a María", next: "maria-opina" },
  ] satisfies Choice[],
};

/** El consejo de Hiram para el último día, elija el camino que elija. */
const CONSEJO: Line[] = [
  { who: "hiram", text: "Un consejo para el último día: en las colinas de Judea baja neblina al amanecer." },
  { who: "hiram", text: "Si los agarra, sigan los montoncitos de piedras. Los viajeros los dejan donde el camino es bueno." },
];

/** Lo que hace falta para pasar la noche. */
const CAMPAMENTO = ["lena-junta", "manta-tendida", "burro-cenado"];

/** La familia de Eliab, de nuevo en el paraje: llega caminando y se acomoda junto al fuego. */
const FAMILIA = ["eliab-paraje", "rebeca-paraje", "efrain-paraje"];

/** Pasos que se juegan en la neblina. */
const NEBLINA = ["neblina", "salir-de-la-neblina"];

/** Un montoncito de piedras en las colinas: marca el camino bueno, justo después de cada cruce. */
const montoncito = (n: number, at: Tile): Actor => ({
  id: `montoncito${n}`,
  name: "Montoncito",
  kind: "object",
  map: "colinas",
  at,
  color: 0x9a9a8a,
  talk: [{ dialog: "montoncito" }],
});

/** Una cabra de Rut. */
const cabra = (n: number, at: Tile, color: number): Actor => ({
  id: `cabra${n}`,
  name: "Cabra",
  kind: "animal",
  map: "paraje",
  at,
  color,
  wander: 2,
  talk: [{ dialog: "cabras" }],
});

const chapter: Chapter = {
  // El cruce. El camino llega desde Nazaret por la izquierda y se separa: hacia el este baja al valle del Jordán y
  // hacia el sur sube a las colinas de Samaria. En la esquina, un mojón y el mercader con su camello.
  map: {
    lighting: "day",
    rows: [
      "##############################",
      "#..T.....T......b.....T....T.#",
      "#......b...........T.........#",
      "#.T.........T.........b......#",
      "#.....b..........T......T....#",
      "#..T.........b.........b.....#",
      "#.......T....................#",
      ",,,,,,,,,,,,,,,,,,,,,,,,,,,,,,",
      ",,,,,,,,,,,,,,,,,,,,,,,,,,,,,,",
      "#....b.........,,......T.....#",
      "#..T...........,,..b.........#",
      "#.......T......,,........T...#",
      "#...b..........,,...T........#",
      "#..........T...,,.......b....#",
      "#..T...........,,..T.........#",
      "###############,,#############",
    ],
  },

  maps: {
    // Un paraje seco, a un día de Belén. El camino entra por la izquierda y baja hacia el sur. Un cauce seco
    // de piedras cruza en diagonal; abajo a la derecha, las palmeras esconden el manantial. Junto al camino, un
    // pozo seco y un círculo de piedras para hacer fuego, que dejaron otros viajeros.
    paraje: {
      lighting: "day",
      rows: [
        "##################################",
        "#..T.....b......######.....T.....#",
        "#.......T.......#####......b.....#",
        ",,,,,,,,,.........##.............#",
        "#.......,,,..............T.......#",
        "#..b......,,,....................#",
        "#...........,,,,.......b.....T...#",
        "#..T............,,...............#",
        "#.......b........,,..............#",
        "#..........*.....,,......_____...#",
        "#................,,.....____.....#",
        "#...T............,,....____......#",
        "#......b.........,,...____...T.T.#",
        "#................,,..____...T...T#",
        "#..T......b......,,.____....T...T#",
        "#................,,____......T.T.#",
        "#....T...........,,..............#",
        "#.........b......,,..............#",
        "#..T.............,,.......b...T..#",
        "#################,,###############",
      ],
    },
    // Las colinas de Judea, con neblina: un camino entre rocas, arbustos y olivos, con desvíos que no llevan a
    // ninguna parte. Se entra abajo a la izquierda y se sale arriba a la derecha; al medio hay un claro. Los
    // montoncitos de piedras están en un hueco al lado del camino bueno, después de cada cruce.
    colinas: {
      lighting: "day",
      fog: { radius: 2.5 },
      rows: [
        "##Tb###b#Tbbb#bT#bT##b####",
        "bbbb#b#Tb#bTbTb##bbb#.....",
        "T###bb##bb#....####b..##bb",
        "bb#TT####b####.bb#.##.bT#T",
        "b#bT##T#bT#T.#..........bT",
        "##bbbTTb####.b#b#.#Tb#b.T#",
        "Tb#TbTT#bTT...bb..#Tb#b.bT",
        "Tb#b###T##........T####.##",
        "T#T#T##bb#.b##b##bb#b...TT",
        "b#.#b#.##..bbbTTb#b##TTTT#",
        "bT.##..........TT....###b#",
        "#b.b#.b##b#bTb.#b.#T.#TbTb",
        "##....##b##.......#b.b#Tb#",
        "b###..T#bT#.#T##b#b#....bb",
        "#...........##bb##bb#####T",
        "##bb#T#b###bT##b##b#bbTbbb",
      ],
    },
  },

  player: { name: "José", color: 0x5f7a4a, at: [3, 7] },

  actors: [
    // ── Los que viajan con José ──
    {
      id: "maria",
      name: "María",
      at: [2, 7],
      color: 0xb5487a,
      talk: [
        { when: { step: NEBLINA }, dialog: "maria-neblina" },
        { when: { step: "acampar", not: ["manta-tendida"] }, dialog: "tiende-manta", set: "manta-tendida" },
        { when: { step: "acampar" }, dialog: "maria-fuego" },
        { when: { step: "buscar-agua" }, dialog: "maria-agua" },
        { when: { step: "elegir-camino" }, dialog: "maria-cruce" },
        { dialog: "maria" },
      ],
    },
    {
      id: "burro",
      name: "Burro",
      kind: "animal",
      at: [1, 7],
      color: 0x8b7d6b,
      talk: [
        { when: { step: NEBLINA }, dialog: "burro-neblina" },
        { when: { step: "acampar", not: ["burro-cenado"], flags: ["higos"] }, dialog: "burro-cena", set: "burro-cenado" },
        { when: { step: "acampar" }, dialog: "burro-satisfecho" },
        { when: { step: "buscar-agua" }, dialog: "burro-sed" },
        { when: { step: "elegir-camino" }, dialog: "burro-cruce" },
        { dialog: "burro" },
      ],
    },

    // ── El cruce ──
    { id: "mojon", name: "Mojón", kind: "object", at: [14, 6], color: 0x9a9a8a, talk: [{ dialog: "mojon" }] },
    { id: "hiram", name: "Hiram", at: [17, 6], color: 0x7a4f8a, talk: { "elegir-camino": "hiram-caminos" } },
    { id: "camello", name: "Camello", kind: "animal", at: [19, 5], color: 0xc2a06a, talk: [{ dialog: "camello" }] },
    // La familia de Eliab va a Hebrón, a inscribirse. Efraín no se queda quieto.
    { id: "eliab", name: "Eliab", at: [12, 10], color: 0x6a7f5c, talk: { default: "eliab" } },
    { id: "rebeca", name: "Rebeca", at: [13, 10], color: 0xa3624f, talk: { default: "rebeca" } },
    { id: "efrain", name: "Efraín", at: [11, 11], color: 0xd9a441, pace: 200, wander: 2, talk: { default: "efrain" } },
    // Otros que van al censo, de un lado a otro del camino.
    {
      id: "viajero",
      name: "Viajero",
      at: [25, 8],
      color: 0x5c6f7a,
      routine: [
        { at: [6, 8], wait: 3000 },
        { at: [25, 8], wait: 3000 },
      ],
      talk: [{ dialog: "viajero" }],
    },
    {
      id: "viajera",
      name: "Viajera",
      at: [16, 13],
      color: 0x8a7a66,
      routine: [
        { at: [16, 9], wait: 2500 },
        { at: [16, 13], wait: 2500 },
      ],
      talk: [{ dialog: "viajera" }],
    },

    // ── El paraje ──
    {
      id: "pozo",
      name: "Pozo",
      kind: "object",
      map: "paraje",
      at: [9, 6],
      color: 0x7596a3,
      talk: [{ when: { step: "buscar-agua" }, dialog: "pozo-seco" }, { dialog: "pozo-despues" }],
    },
    // Rut cuida sus cabras en el paraje. Sabe dónde está el manantial.
    {
      id: "rut",
      name: "Rut",
      map: "paraje",
      at: [22, 8],
      color: 0x4f8a7a,
      talk: [
        { when: { step: "buscar-agua", not: ["sabe-del-manantial"] }, dialog: "rut-manantial", set: "sabe-del-manantial" },
        { when: { step: "buscar-agua" }, dialog: "rut-ya" },
        { dialog: "rut" },
      ],
    },
    cabra(1, [23, 9], 0xe8e0d0),
    cabra(2, [21, 7], 0x3a3530),
    // El manantial: debajo de una piedra grande, entre las palmeras. Sin saberlo, solo se ve el suelo húmedo.
    {
      id: "piedra",
      name: "Piedra grande",
      kind: "object",
      map: "paraje",
      at: [30, 14],
      color: 0x8a8578,
      talk: [
        { when: { step: "buscar-agua", flags: ["sabe-del-manantial"] }, dialog: "llena-odre", set: "odre-lleno", unset: "odre-vacio" },
        { when: { step: "buscar-agua" }, dialog: "piedra-humeda" },
        { dialog: "manantial" },
      ],
    },
    {
      id: "ramas",
      name: "Ramas secas",
      kind: "object",
      map: "paraje",
      at: [4, 12],
      color: 0x8a6a45,
      talk: [{ when: { step: "acampar" }, dialog: "junta-lena", set: "lena-junta", do: [{ type: "hide", actor: "ramas" }] }],
    },
    // La familia de Eliab, que tomó el otro camino, acampa junto al mismo fuego.
    {
      id: "eliab-paraje",
      name: "Eliab",
      map: "paraje",
      at: [12, 8],
      color: 0x6a7f5c,
      hidden: true,
      talk: [
        { when: { flags: ["por-el-valle"] }, dialog: "eliab-colinas" },
        { when: { flags: ["por-las-colinas"] }, dialog: "eliab-valle" },
        { dialog: "eliab-otra-vez" },
      ],
    },
    { id: "rebeca-paraje", name: "Rebeca", map: "paraje", at: [12, 9], color: 0xa3624f, hidden: true, talk: [{ dialog: "rebeca-paraje" }] },
    { id: "efrain-paraje", name: "Efraín", map: "paraje", at: [12, 10], color: 0xd9a441, hidden: true, talk: [{ dialog: "efrain-paraje" }] },

    // ── Las colinas ──
    montoncito(1, [4, 13]),
    montoncito(2, [6, 9]),
    montoncito(3, [9, 9]),
    montoncito(4, [16, 6]),
    montoncito(5, [18, 3]),
    montoncito(6, [20, 2]),
  ],

  items: [
    { flag: "odre-vacio", name: "Odre casi vacío", color: 0x7596a3, hint: "Le quedan unos tragos. Hay que encontrar agua." },
    { flag: "odre-lleno", name: "Odre con agua", color: 0x7596a3, hint: "Agua del manantial de Rut, fresca y de sobra." },
    { flag: "higos", name: "Higos secos", color: 0xc9a25a, hint: "De Noa. Quedan pocos, y el burro lo sabe." },
  ],

  steps: [
    {
      id: "intro",
      goal: { type: "auto" },
      onStart: [
        { type: "join", actor: "maria" },
        { type: "join", actor: "burro" },
        { type: "set", flag: ["odre-vacio", "higos"] },
        { type: "say", dialog: "intro" },
      ],
    },
    {
      id: "elegir-camino",
      objective: "Pregunta por el camino a Belén",
      hint: "En el cruce, donde se separan los caminos, hay un mercader con su camello.",
      goal: { type: "talk", actor: "hiram" },
      // La familia de Eliab se va por el otro camino. Dos días después, el paraje.
      onDone: [
        { type: "say", dialog: "familia-se-va" },
        { type: "fade", mode: "out", ms: 900 },
        { type: "say", dialog: "dos-dias" },
        { type: "travel", map: "paraje", at: [1, 3] },
        { type: "fade", mode: "in", ms: 900 },
        { type: "say", dialog: "paraje" },
      ],
    },
    {
      id: "buscar-agua",
      objective: "Encuentra agua para llenar el odre",
      hint: "Alguien del lugar sabrá dónde hay agua: una pastora anda con sus cabras al centro del paraje.",
      goal: { type: "flags", all: ["odre-lleno"] },
    },
    {
      id: "acampar",
      objective: "Prepara el campamento ({n}/{total})",
      hint: "Hay ramas secas bajo los árboles de la izquierda, junto al círculo de piedras. María y el burro también necesitan lo suyo.",
      goal: { type: "flags", all: CAMPAMENTO },
      // José y María van al círculo de piedras (un fundido corto) y ahí está la familia de Eliab. María y el burro
      // se quedan junto al fuego mientras José prepara el campamento.
      onStart: [
        { type: "say", dialog: "atardece" },
        { type: "fade", mode: "out", ms: 600 },
        { type: "show", actor: FAMILIA },
        { type: "travel", map: "paraje", at: [9, 9] },
        { type: "move", actor: "maria", to: [10, 10] },
        { type: "move", actor: "burro", to: [10, 8] },
        { type: "fade", mode: "in", ms: 600 },
        { type: "say", dialog: "caras-conocidas" },
      ],
      // La noche junto al fuego; al amanecer siguen y, en las colinas, la neblina.
      onDone: [
        { type: "fade", mode: "out", ms: 1000 },
        { type: "say", dialog: "cae-la-noche" },
        { type: "lighting", mode: "night" },
        { type: "travel", map: "paraje", at: [10, 9] },
        { type: "zoom", to: 1.5, ms: 1 },
        { type: "fade", mode: "in", ms: 1400 },
        { type: "say", dialog: "junto-al-fuego" },
        { type: "fade", mode: "out", ms: 1200 },
        { type: "say", dialog: "amanecer" },
        { type: "hide", actor: FAMILIA },
        { type: "join", actor: "maria" },
        { type: "join", actor: "burro" },
        { type: "lighting", mode: "day" },
        { type: "zoom", to: 1, ms: 1 },
        { type: "fade", mode: "in", ms: 1000 },
        { type: "say", dialog: "ultimo-dia" },
        { type: "fade", mode: "out", ms: 1000 },
        { type: "say", dialog: "baja-la-neblina" },
        { type: "travel", map: "colinas", at: [2, 14] },
        { type: "fade", mode: "in", ms: 1400 },
        { type: "say", dialog: "en-la-neblina" },
      ],
    },
    // El laberinto en la neblina, en dos tramos: hasta el claro del medio (donde María habla) y hasta la salida.
    {
      id: "neblina",
      objective: "Sigue los montoncitos de piedras",
      hint: "Donde el camino se divide, un montoncito de piedras marca el bueno. Si llegas a un lugar sin salida, vuelve al último montoncito.",
      goal: { type: "reach", map: "colinas", zone: { x: 11, y: 6, w: 3, h: 2 } },
      onDone: [{ type: "say", dialog: "paso-a-paso" }],
    },
    {
      id: "salir-de-la-neblina",
      objective: "Sigue los montoncitos hasta salir de la neblina",
      hint: "Desde el claro, los montoncitos siguen hacia la derecha y después hacia arriba. Si llegas a un lugar sin salida, vuelve al último que viste.",
      goal: { type: "reach", map: "colinas", zone: { x: 24, y: 1, w: 2, h: 1 } },
      // La neblina se levanta: se ve todo el camino que hicieron y, a lo lejos, Belén.
      onDone: [
        { type: "fog", on: false, ms: 2500 },
        { type: "zoom", to: 0.6, ms: 1500 },
        { type: "say", dialog: "se-levanta" },
        { type: "zoom", to: 1, ms: 1000 },
        { type: "say", dialog: "rumbo-a-belen" },
      ],
    },
  ],

  dialogs: {
    intro: [
      { who: "narrator", text: "Todos regresaron a los pueblos de sus antepasados a fin de inscribirse para el censo." },
      { who: "narrator", text: "Por eso el camino a Judea está lleno: familias, burros, carretas y hasta un camello." },
      { who: "maria", text: "Tercer día de camino. Ya no siento los pies, y el bebé no para de moverse." },
      { who: "player", text: "Él tampoco quiere llegar tarde al censo." },
      { who: "narrator", text: "José sacude el odre. Suena a muy poquita agua." },
      { who: "player", text: "Habrá que llenarlo pronto. Pero primero, a ver por dónde seguimos." },
    ],

    // El cruce.
    mojon: [{ who: "narrator", text: "Un mojón de piedra con marcas talladas. Una apunta al sur; la otra, al este." }],
    "hiram-caminos": [
      { who: "hiram", text: "¿A Belén? Tienen dos caminos, amigo. Yo hice los dos, con este camello que se queja de ambos." },
      { who: "hiram", text: "Por las colinas de Samaria es más corto, pero es subir y bajar todo el día." },
      { who: "hiram", text: "Por el valle del Jordán es un par de días más largo, pero plano. Y va mucha gente." },
      POR_DONDE,
    ],
    "maria-opina": [
      { who: "maria", text: "Por donde el burro no se detenga cada diez pasos." },
      { who: "player", text: "Eso descarta todos los caminos del mundo." },
      { who: "maria", text: "Entonces elige tú. Yo te sigo." },
      POR_DONDE,
    ],
    "por-las-colinas": [
      { who: "player", text: "Por las colinas. Cuanto antes lleguemos, mejor." },
      { who: "hiram", text: "Buena elección. Mis rodillas no opinan lo mismo, pero buena elección." },
      ...CONSEJO,
    ],
    "por-el-valle": [
      { who: "player", text: "Por el valle. Para María, mejor un camino plano." },
      { who: "hiram", text: "Hombre prudente. Y si se cansan, el Jordán queda cerca para mojarse los pies." },
      ...CONSEJO,
    ],
    camello: [{ who: "narrator", text: "El camello de Hiram mastica despacio, con cara de saber más que todos." }],
    eliab: [
      { who: "eliab", text: "Vamos a Hebrón, a inscribirnos. Mi bisabuelo era de allá. Yo nunca he ido." },
      { who: "eliab", text: "Mi esposa dice que eso no importa: Roma igual nos cuenta." },
    ],
    rebeca: [{ who: "rebeca", text: "Llevamos tres días oyendo «¿ya llegamos?». Y faltan cuatro." }],
    efrain: [
      { who: "efrain", text: "¿Ya llegamos?" },
      { who: "player", text: "Ustedes no. Nosotros tampoco." },
    ],
    viajero: [{ who: "viajero", text: "¿También van al censo? Media Galilea anda en este camino." }],
    viajera: [{ who: "viajera", text: "Mi esposo dice que Roma nos cuenta para cobrarnos. Yo digo que es para saber cuántos somos." }],
    "maria-cruce": [{ who: "maria", text: "Pregúntale al mercader. Los mercaderes conocen todos los caminos… y el precio de cada uno." }],
    "burro-cruce": [{ who: "narrator", text: "El burro mira un camino, mira el otro… y mira la bolsa de higos." }],
    "familia-se-va": [
      { who: "eliab", text: "¿Se van por ahí? Nosotros tomamos el otro. ¡Que les vaya bien!" },
      { who: "efrain", text: "¿Ya llegamos?" },
      { who: "rebeca", text: "Efraín, todavía estamos en el cruce." },
    ],
    "dos-dias": [{ who: "narrator", text: "Dos días después…" }],
    paraje: [
      { who: "narrator", text: "Un paraje seco, a un día de Belén. El sol pega fuerte." },
      { who: "player", text: "El odre está casi vacío." },
      { who: "maria", text: "José, necesitamos agua. Yo, y el que viene en camino." },
    ],

    // El agua.
    "maria-agua": [{ who: "maria", text: "Donde hay animales pastando, alguien sabe dónde hay agua." }],
    "burro-sed": [{ who: "narrator", text: "El burro olfatea el aire. Huele a agua… o a higos. Con él, nunca se sabe." }],
    "pozo-seco": [
      { who: "narrator", text: "Un pozo de piedra. José deja caer una piedrita: toc. Ni un chapoteo." },
      { who: "player", text: "Seco como el pan de hace tres días." },
    ],
    "pozo-despues": [{ who: "narrator", text: "El pozo sigue seco. El manantial le ganó." }],
    "rut-manantial": [
      { who: "rut", text: "¿Agua? El pozo se secó hace semanas. Pero mis cabras saben dónde hay." },
      { who: "rut", text: "Abajo a la derecha, entre las palmeras, hay una piedra grande. Debajo corre un hilo de agua." },
      { who: "player", text: "¿Y tus cabras no se la toman toda?" },
      { who: "rut", text: "Lo intentan. Todos los días." },
    ],
    "rut-ya": [{ who: "rut", text: "Entre las palmeras, abajo a la derecha. La piedra más grande que veas." }],
    rut: [{ who: "rut", text: "Buen camino. Y cuidado con la cabra negra: se come las sandalias." }],
    cabras: [{ who: "narrator", text: "Una cabra de Rut. Mira las sandalias de José con demasiado interés." }],
    "piedra-humeda": [
      { who: "narrator", text: "Una piedra grande entre las palmeras. El suelo alrededor está húmedo." },
      { who: "player", text: "Por aquí hay agua. Pero ¿dónde?" },
    ],
    "llena-odre": [
      { who: "narrator", text: "José empuja la piedra, como dijo Rut. Debajo corre un hilo de agua fresca." },
      { who: "narrator", text: "Llena el odre hasta arriba. El burro mete el hocico antes que nadie." },
      { who: "maria", text: "Primero el burro y después la embarazada. Muy bien, José." },
      { who: "player", text: "¡Él no pidió permiso!" },
    ],
    manantial: [{ who: "narrator", text: "El manantial escondido. Las cabras de Rut lo vigilan como si fuera suyo." }],

    // El campamento.
    atardece: [
      { who: "maria", text: "Ya cae la tarde. Busquemos dónde pasar la noche." },
      { who: "player", text: "Ese círculo de piedras, junto al camino: otros viajeros hicieron fuego ahí." },
    ],
    "caras-conocidas": [
      { who: "narrator", text: "Junto al círculo de piedras ya hay alguien: una cara conocida. Bueno, tres." },
      { who: "player", text: "Tú descansa junto al fuego, María. Yo preparo todo." },
    ],
    "junta-lena": [
      { who: "narrator", text: "Ramas secas, de las que prenden rápido." },
      { who: "player", text: "Alcanza para toda la noche. Y para que Efraín no pregunte si ya llegamos." },
    ],
    "tiende-manta": [
      { who: "narrator", text: "José extiende la manta de la abuela Raquel junto al círculo de piedras." },
      { who: "maria", text: "Abriga más que tres fogatas. Eso dijo ella." },
      { who: "player", text: "La abuela Raquel nunca exagera. Casi nunca." },
    ],
    "maria-fuego": [{ who: "maria", text: "Fuego, agua y una manta. Esto es casi un palacio." }],
    "burro-cena": [
      { who: "narrator", text: "José le da al burro un puñado de cebada. El burro la mira. Después mira la bolsa de higos." },
      { who: "player", text: "No. Los higos son para emergencias." },
      { who: "narrator", text: "El burro suspira, como si esto fuera una emergencia." },
    ],
    "burro-satisfecho": [{ who: "narrator", text: "El burro mastica su cebada sin entusiasmo. Sigue pensando en los higos." }],
    "eliab-colinas": [
      { who: "eliab", text: "¡Ustedes otra vez! Nosotros nos fuimos por las colinas: subidas, bajadas y más subidas." },
      { who: "eliab", text: "Por un camino o por otro, terminamos junto al mismo fuego." },
    ],
    "eliab-valle": [
      { who: "eliab", text: "¡Ustedes otra vez! Nosotros bajamos por el valle. Plano, sí, pero qué calor." },
      { who: "eliab", text: "Por un camino o por otro, terminamos junto al mismo fuego." },
    ],
    "eliab-otra-vez": [{ who: "eliab", text: "¡Ustedes otra vez! Por un camino o por otro, terminamos junto al mismo fuego." }],
    "rebeca-paraje": [
      { who: "rebeca", text: "¿Para cuándo es el bebé?" },
      { who: "maria", text: "Para muy pronto." },
      { who: "rebeca", text: "Entonces apúrense. Los bebés no saben de censos." },
    ],
    "efrain-paraje": [
      { who: "efrain", text: "¿Ustedes también van a Hebrón?" },
      { who: "player", text: "A Belén. Queda antes." },
      { who: "efrain", text: "¡Qué suerte! Ustedes llegan primero." },
    ],

    // La noche.
    "cae-la-noche": [{ who: "narrator", text: "Cae la noche. El fuego crepita y la familia de Eliab ya duerme." }],
    "junto-al-fuego": [
      { who: "narrator", text: "Llevó consigo a María, su prometida, quien estaba embarazada." },
      { who: "maria", text: "José… ven. Pon la mano aquí." },
      { who: "narrator", text: "El bebé se mueve. Una vez, y otra." },
      { who: "player", text: "Patea fuerte. Va a ser carpintero." },
      { who: "maria", text: "O va a querer llegar a Belén antes que nosotros." },
      { who: "player", text: "María, ¿y si en Belén no hay dónde quedarnos? Con el censo, va a estar lleno." },
      { who: "maria", text: "Llegamos hasta aquí con un burro terco y un odre vacío. Y Dios nos mostró el agua." },
      { who: "player", text: "Apenas lleguemos, le hago una cuna. Con tablas buenas." },
      { who: "maria", text: "Con que sea firme, alcanza." },
    ],
    amanecer: [
      { who: "narrator", text: "Al amanecer, la familia de Eliab ya se fue. Junto al fuego dejaron pan, envuelto en un paño." },
      { who: "maria", text: "Y Efraín dibujó un burro en la tierra. Se parece bastante." },
    ],
    "ultimo-dia": [
      { who: "player", text: "Si no paramos, esta tarde llegamos a Belén." },
      { who: "maria", text: "La ciudad de David. ¿Será muy grande?" },
      { who: "player", text: "Ya lo veremos." },
    ],
    maria: [{ who: "maria", text: "Hoy llegamos, José. Lo presiento. Y el bebé también." }],
    burro: [{ who: "narrator", text: "El burro de José. Lleva la carga sin quejarse. Bueno, casi." }],

    // La neblina.
    "baja-la-neblina": [
      { who: "narrator", text: "Al rato, subiendo por las colinas de Judea, baja una neblina espesa." },
      { who: "narrator", text: "Tan espesa que José apenas se ve las sandalias." },
    ],
    "en-la-neblina": [
      { who: "maria", text: "José, no se ve nada. ¿Por dónde seguimos?" },
      { who: "player", text: "Hiram dijo: los montoncitos de piedras." },
      { who: "narrator", text: "José enciende la lamparita de aceite. No alumbra mucho, pero alcanza para el próximo paso." },
      { who: "player", text: "Despacio. Un paso, y otro." },
    ],
    montoncito: [{ who: "narrator", text: "Un montoncito de piedras, puesto a mano. Alguien pasó por aquí y dejó la señal para los que vienen atrás." }],
    "maria-neblina": [{ who: "maria", text: "No te apures. Yo voy detrás de ti, y el burro detrás de mí." }],
    "burro-neblina": [{ who: "narrator", text: "El burro avanza con la nariz pegada a la espalda de María. No piensa perderse." }],
    "paso-a-paso": [
      { who: "maria", text: "Anoche me preguntaste qué pasa si en Belén no hay lugar." },
      { who: "maria", text: "Mira: tampoco vemos el camino, y aquí vamos. Dios no nos muestra todo de una vez." },
      { who: "player", text: "Solo el próximo paso." },
      { who: "maria", text: "Y con eso alcanza." },
    ],
    "se-levanta": [
      { who: "narrator", text: "De a poco, la neblina se levanta." },
      { who: "narrator", text: "Abajo queda todo el camino que hicieron, vuelta por vuelta. Paso a paso, llegaron." },
      { who: "maria", text: "Mira, José. Allá, sobre la otra colina." },
      { who: "player", text: "Belén." },
    ],
    "rumbo-a-belen": [
      { who: "player", text: "Agua, el pan de Rebeca, la manta… ¿Falta algo?" },
      { who: "narrator", text: "José revisa la bolsa de Noa. Queda un solo higo." },
      { who: "maria", text: "Guárdalo. Algo me dice que el burro se lo va a ganar." },
      { who: "player", text: "Y la piedra de Belén para Jonatán. No me la puedo olvidar." },
      { who: "narrator", text: "José, María y el burro bajan hacia Belén. Esa tarde, por fin, llegan." },
      { who: "narrator", text: "La historia continúa en el capítulo 7: No hay lugar." },
    ],
  },

  ending: {
    verse: "Tu palabra es una lámpara que guía mis pies y una luz para mi camino.",
    reference: "Salmos 119:105",
    reflection:
      "José y María no veían todo el camino a Belén, pero lo siguieron un paso a la vez, confiando en Dios. ¿Cuál es el próximo paso que puedes dar tú, aunque no veas todo el camino?",
  },
};

export default chapter;
