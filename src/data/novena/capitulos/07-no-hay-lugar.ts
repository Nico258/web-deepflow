import type { Action, Actor, Chapter, Choice, Tile } from "@/game/novena/types";

// Capítulo 7 · No hay lugar (Lucas 2:6-7).
// José llega a Belén al atardecer con María y el burro. El pueblo está lleno por el censo: toca la puerta de
// Joel, la de Ester y la de la posada, y nadie tiene lugar. Anochece y a María le llega el momento. Vuelven a
// la posada y la posadera les deja el establo. José lo prepara (arregla el pesebre, junta heno, descarga al
// burro) y allí nace Jesús.
//
// Empalma con el capítulo 9 (Nochebuena), que pasa esa misma noche: el mapa de Belén y el del establo son los
// mismos, y se repiten los ids y colores de José, María, el burro, Joel, Natán, Débora, Baruc, los viajeros
// del patio y el perro. Al terminar, José, María, el pesebre, el burro y el buey quedan donde Eliel los
// encuentra en el capítulo 9. Allá, Natán cuenta que su mamá, la posadera, «les dijo que no había lugar» pero
// les dejó el establo, y José dice que lo primero que hizo fue arreglar una tabla floja del pesebre.
//
// La narración del nacimiento (versículos 6 y 7) y el versículo del cierre son de la Nueva Traducción
// Viviente (NTV).
// Fuente: NTV, Lucas 2:1-7, Bible Gateway, revisada el 10 de diciembre de 2026.
// https://www.biblegateway.com/passage/?search=Lucas%202%3A1-7&version=NTV
//
// Ester, Simón y la posadera (sin nombre, como en el capítulo 9) son inventados, igual que los personajes del
// pueblo que vienen del capítulo 9.

/** Viajeros que ya se acomodan para dormir en el patio de la posada (los mismos del capítulo 9). No hablan. */
const durmiente = (n: number, at: Tile, color: number): Actor => ({ id: `durmiente${n}`, name: "", at, color });

/**
 * Una puerta que se toca. La primera vez marca su bandera, sale quien vive ahí, dice que no hay lugar y vuelve
 * a entrar. Las siguientes, contesta desde adentro.
 */
const puerta = (casa: string, at: Tile, vecino: string): Actor => ({
  id: `puerta-${casa}`,
  name: "Puerta",
  kind: "object",
  at,
  color: 0x7a5230,
  talk: [
    {
      when: { not: [`toco-casa-${casa}`] },
      dialog: `toc-${casa}`,
      set: `toco-casa-${casa}`,
      do: [
        { type: "show", actor: vecino },
        { type: "say", dialog: `${vecino}-no-hay-lugar` },
        { type: "hide", actor: vecino },
      ] satisfies Action[],
    },
    { dialog: `puerta-${casa}-otra-vez` },
  ],
});

/** Lo que hace José frente al pesebre. Las dos respuestas siguen: no hay una correcta. */
const FRENTE_AL_PESEBRE: Choice[] = [
  { text: "Cantarle bajito", next: "le-canta" },
  { text: "Tomarle la manito", next: "le-toma-la-mano" },
];

/** Pasos que se juegan con el establo abierto. */
const EN_EL_ESTABLO = ["ir-al-establo", "preparar-establo", "con-el-nino"];

const chapter: Chapter = {
  // Belén, el mismo mapa del capítulo 9. El camino entra por la izquierda. La casa de Joel está arriba a la
  // izquierda y la de Ester, abajo a la izquierda; las dos tienen la puerta hacia el camino. La posada es el
  // edificio grande de arriba, con el patio y la fogata de los viajeros. El establo es una cueva en la roca de
  // abajo a la derecha, al final del callejón.
  map: {
    lighting: "day",
    rows: [
      "##################################",
      "#..T.....b.....#############..T..#",
      "#..............#___________#.....#",
      "#.######.......#___________#..b..#",
      "#.######..T....#____*______#.....#",
      "#.######.......#___________#.....#",
      "#.##d###.......#___________#..T..#",
      "#...,..........#####__######.....#",
      "#...,..............,,,...........#",
      ",,,,,,,,,,,,,,,,,,,,,,,,,,,......#",
      ",,,,,,,,,,,,,,,,,,,,,,,,,,,......#",
      "#..b.........T..........,,...b...#",
      "#.##d###................,,.......#",
      "#.######.....b..........,,....T..#",
      "#.######................,,.......#",
      "#.######....T.....######d#########",
      "#...........b.....################",
      "#..T.....b...T....################",
      "##################################",
    ],
    // Al establo se entra cuando la posadera lo ofrece.
    exits: [{ at: [24, 15], to: "establo", arrive: [6, 5], when: { step: EN_EL_ESTABLO }, closed: "establo-cerrado" }],
  },

  maps: {
    // La cueva que hace de establo, igual que en el capítulo 9. Una fogata chica junto a la entrada y el
    // pesebre al fondo, al centro.
    establo: {
      lighting: "night",
      rows: [
        "#############",
        "#,,,,,,,,,,,#",
        "#,,,,,,,,,,,#",
        "#,,,,,,,,,,,#",
        "#,,,,,,,,,,,#",
        "#*,,,,,,,,,,#",
        "######d######",
      ],
      exits: [{ at: [6, 6], to: "main", arrive: [24, 14] }],
    },
  },

  player: { name: "José", color: 0x5f7a4a, at: [3, 9] },

  actors: [
    // ── Los que llegan con José ──
    {
      id: "maria",
      name: "María",
      at: [2, 9],
      color: 0xb5487a,
      talk: [
        { when: { step: "con-el-nino", not: ["hablo-con-maria"] }, dialog: "maria-nino", set: "hablo-con-maria" },
        { when: { step: "con-el-nino" }, dialog: "maria-despues" },
        { when: { step: "preparar-establo" }, dialog: "maria-espera" },
        { when: { step: ["volver-a-la-posada", "ir-al-establo"] }, dialog: "maria-apura" },
        { dialog: "maria-puertas" },
      ],
    },
    {
      id: "burro",
      name: "Burro",
      kind: "animal",
      at: [1, 9],
      color: 0x8b7d6b,
      talk: [
        {
          when: { step: "preparar-establo", not: ["burro-descansa"] },
          dialog: "descarga-burro",
          set: "burro-descansa",
          do: [{ type: "move", actor: "burro", to: [2, 2] }],
        },
        { when: { step: EN_EL_ESTABLO }, dialog: "burro" },
        { dialog: "burro-pueblo" },
      ],
    },

    // ── Las puertas ──
    // Joel y Ester salen a la puerta al tocar (ver `puerta`); después vuelven a entrar.
    puerta("joel", [4, 6], "joel"),
    puerta("ester", [4, 12], "ester"),
    { id: "joel", name: "Joel", at: [5, 7], color: 0x6f5a8a, hidden: true },
    { id: "ester", name: "Ester", at: [5, 11], color: 0x4f8a7a, hidden: true },
    // La posadera atiende en la entrada del patio y deja pasar por el otro lado.
    {
      id: "posadera",
      name: "Posadera",
      at: [21, 7],
      color: 0x9c5b3b,
      talk: [
        { when: { step: "volver-a-la-posada" }, dialog: "posadera-establo" },
        { when: { step: "tocar-puertas", not: ["toco-casa-posada"] }, dialog: "posadera-llena", set: "toco-casa-posada" },
        { when: { step: "tocar-puertas" }, dialog: "posadera-otra-vez" },
        { dialog: "posadera-despues" },
      ],
    },

    // ── El pueblo, con vida ──
    // Natán, el hijo de la posadera, da vueltas frente a la posada y se para a conversar con su mamá.
    {
      id: "natan",
      name: "Natán",
      at: [22, 8],
      color: 0xd9a441,
      pace: 220,
      routine: [
        { at: [26, 8], wait: 1500 },
        { at: [17, 8], wait: 1500 },
        { at: [21, 8], wait: 5000, chat: true },
      ],
      talk: [
        { when: { step: "volver-a-la-posada" }, dialog: "natan-insistan" },
        { when: { step: EN_EL_ESTABLO }, dialog: "natan-establo" },
        { dialog: "natan" },
      ],
    },
    // Simón también busca lugar: va y viene por el camino.
    {
      id: "simon",
      name: "Simón",
      at: [8, 10],
      color: 0x4f6f8f,
      routine: [
        { at: [16, 9], wait: 2000 },
        { at: [27, 10], wait: 2500 },
        { at: [8, 10], wait: 2000 },
      ],
      talk: [{ dialog: "simon" }],
    },
    // Débora y su papá, Baruc, ya se quedaron con un pedazo de patio, junto al fuego.
    { id: "debora", name: "Débora", at: [21, 4], color: 0x9a4f6b, talk: [{ dialog: "debora" }] },
    { id: "baruc", name: "Baruc", at: [19, 4], color: 0x8b8f99, talk: [{ dialog: "baruc" }] },
    durmiente(1, [17, 2], 0x5c6f7a),
    durmiente(2, [25, 2], 0x7f6a55),
    durmiente(3, [16, 6], 0x6a7f5c),
    durmiente(4, [24, 6], 0x8a7a66),
    { id: "perro", name: "Perro", kind: "animal", at: [10, 12], color: 0xa8743f, wander: 2, talk: [{ dialog: "perro" }] },
    { id: "gallina1", name: "Gallina", kind: "animal", at: [9, 14], color: 0xf1ece0, wander: 2 },
    { id: "gallina2", name: "Gallina", kind: "animal", at: [14, 16], color: 0xa8743f, wander: 2 },

    // ── En el establo ──
    {
      id: "pesebre",
      name: "Pesebre",
      kind: "object",
      map: "establo",
      at: [6, 2],
      color: 0xc9a25a,
      talk: [
        { when: { step: "preparar-establo", not: ["pesebre-arreglado"] }, dialog: "arregla-pesebre", set: "pesebre-arreglado" },
        { when: { step: "preparar-establo" }, dialog: "pesebre-firme" },
        { when: { not: ["miro-al-nino"] }, dialog: "mirar-al-nino", set: "miro-al-nino" },
        { dialog: "nino-duerme" },
      ],
    },
    {
      id: "heno",
      name: "Heno",
      kind: "object",
      map: "establo",
      at: [11, 5],
      color: 0xd8c27a,
      talk: [{ when: { step: "preparar-establo", not: ["heno-limpio"] }, dialog: "junta-heno", set: "heno-limpio" }, { dialog: "heno" }],
    },
    { id: "buey", name: "Buey", kind: "animal", map: "establo", at: [10, 2], color: 0x6b4a32, talk: [{ dialog: "buey" }] },
  ],

  steps: [
    {
      id: "intro",
      goal: { type: "auto" },
      onStart: [
        { type: "join", actor: "maria" },
        { type: "join", actor: "burro" },
        { type: "say", dialog: "intro" },
      ],
    },
    {
      id: "tocar-puertas",
      objective: "Busca dónde pasar la noche ({n}/{total})",
      hint: "Toca las puertas de las dos casas de la izquierda, una arriba y otra abajo del camino. La posada es el edificio grande de arriba: pregunta en la entrada del patio.",
      goal: { type: "flags", all: ["toco-casa-joel", "toco-casa-ester", "toco-casa-posada"] },
      // Sin más puertas que tocar, José y María se alejan por el camino (sea cual sea la última puerta que tocaron).
      // Anochece, y a María le llega el momento.
      onDone: [
        { type: "say", dialog: "sin-puertas" },
        { type: "move", actor: "player", to: [9, 9], ms: 380 },
        { type: "lighting", mode: "night" },
        { type: "wait", ms: 500 },
        { type: "say", dialog: "anochece" },
      ],
    },
    {
      id: "volver-a-la-posada",
      objective: "Vuelve a la posada a pedir ayuda",
      hint: "La posadera sigue en la entrada del patio, en el edificio grande de arriba.",
      goal: { type: "talk", actor: "posadera" },
    },
    {
      id: "ir-al-establo",
      objective: "Lleva a María al establo",
      hint: "Del camino sale un callejón de tierra hacia abajo, a la derecha. El establo es la cueva del final.",
      goal: { type: "reach", map: "establo", zone: { x: 5, y: 4, w: 3, h: 2 } },
      // María se sienta junto al pesebre; el burro se queda en la entrada, todavía cargado.
      onDone: [
        { type: "say", dialog: "en-el-establo" },
        { type: "move", actor: "maria", to: [5, 2] },
        { type: "leave", actor: "burro" },
      ],
    },
    {
      id: "preparar-establo",
      objective: "Prepara el establo ({n}/{total})",
      hint: {
        establo: "El pesebre está al fondo, al centro. El heno limpio, en un rincón. Y el burro sigue cargado, cerca de la entrada.",
        main: "Vuelve al establo: es la cueva al final del callejón.",
      },
      goal: { type: "flags", all: ["pesebre-arreglado", "heno-limpio", "burro-descansa"] },
      // El momento del capítulo: nace Jesús. A oscuras, José queda junto al pesebre, del otro lado de María
      // (donde lo encuentra Eliel en el capítulo 9), y al volver la luz, el niño ya está en el pesebre.
      onDone: [
        { type: "say", dialog: "ya-es-hora" },
        { type: "fade", mode: "out", ms: 1400 },
        { type: "say", dialog: "nace" },
        { type: "travel", map: "establo", at: [7, 2] },
        { type: "lighting", mode: "glory" },
        { type: "zoom", to: 1.5 },
        { type: "fade", mode: "in", ms: 1800 },
        { type: "wait", ms: 600 },
        { type: "say", dialog: "nacimiento" },
        { type: "wait", ms: 800 },
        { type: "lighting", mode: "night" },
        { type: "zoom", to: 1, ms: 1200 },
      ],
    },
    {
      id: "con-el-nino",
      objective: "Quédate un rato con María y el niño ({n}/{total})",
      hint: {
        establo: "No hay prisa. Mira al niño en el pesebre y conversa con María.",
        main: "Vuelve al establo: es la cueva al final del callejón.",
      },
      goal: { type: "flags", all: ["miro-al-nino", "hablo-con-maria"] },
      onDone: [{ type: "say", dialog: "final" }],
    },
  ],

  dialogs: {
    intro: [
      { who: "narrator", text: "Belén, al atardecer. José y María llegan después de muchos días de camino desde Nazaret." },
      { who: "narrator", text: "El censo llenó el pueblo de forasteros: hay gente en cada calle y en cada patio." },
      { who: "maria", text: "¿Esta es la ciudad de David? Me la imaginaba más grande." },
      { who: "player", text: "Y con más camas. Ven, voy a buscar dónde puedas descansar." },
    ],

    // Tocar puertas.
    "toc-joel": [{ who: "narrator", text: "José toca la puerta. Toc, toc." }],
    "joel-no-hay-lugar": [
      { who: "joel", text: "¿Qué pasa? ¿Más forasteros?" },
      { who: "player", text: "Buenas tardes. Somos de Nazaret y buscamos dónde pasar la noche." },
      { who: "joel", text: "Tengo a mis cuñados durmiendo hasta encima de la mesa." },
      { who: "player", text: "Somos de la familia de David, como usted…" },
      { who: "joel", text: "En Belén todos somos de la familia de David. Por eso no cabe nadie." },
    ],
    "puerta-joel-otra-vez": [{ who: "joel", text: "¡Que no hay lugar! ¡Y no me despierten a los cuñados!" }],
    "toc-ester": [{ who: "narrator", text: "José toca la puerta. Adentro se oyen niños, una cabra y alguien cantando." }],
    "ester-no-hay-lugar": [
      { who: "ester", text: "¡Bienvenidos! Pasen, pas… ay, no. No pueden pasar." },
      { who: "ester", text: "Tengo a la familia de mi esposo, a la de mi hermana y a un tío que nadie sabe de quién es." },
      { who: "player", text: "María está por tener a su bebé." },
      { who: "ester", text: "¡Ay, criatura! El único rincón libre ya lo ocupó la cabra. Lo siento mucho." },
    ],
    "puerta-ester-otra-vez": [{ who: "ester", text: "¿Otra vez? Si quieren, les presto un tío. Lugar, no tengo." }],
    "posadera-llena": [
      { who: "posadera", text: "¿Un cuarto? Ni uno. Hasta en el patio duerme gente." },
      { who: "player", text: "No necesitamos mucho. Con un rincón nos basta." },
      { who: "posadera", text: "Los rincones se acabaron ayer. Lo siento, de verdad." },
      { who: "narrator", text: "La posadera se queda mirando a María un momento antes de volver a sus ollas." },
    ],
    "posadera-otra-vez": [{ who: "posadera", text: "Ya le dije, buen hombre: no hay. Ojalá hubiera." }],
    "maria-puertas": [{ who: "maria", text: "Estoy bien, José. Cansada, pero bien. Sigue tocando." }],
    "burro-pueblo": [{ who: "narrator", text: "El burro mira cada puerta con esperanza. Él también quiere su heno." }],
    natan: [
      { who: "natan", text: "¿Ustedes también buscan cuarto? Mi mamá ya les dijo que no a como veinte personas." },
      { who: "natan", text: "Las conté yo. Me aburro." },
    ],
    debora: [
      { who: "debora", text: "Llegamos al mediodía y ya no quedaban cuartos. Nos tocó el patio." },
      { who: "debora", text: "Mi papá dice que es dormir bajo las estrellas. Yo digo que es dormir afuera." },
    ],
    baruc: [{ who: "baruc", text: "Llevo todo el día en Belén. Ya conozco todas las puertas. Ninguna se abre." }],
    simon: [
      { who: "simon", text: "¿Buscan lugar? Yo también. Ya le di tres vueltas al pueblo." },
      { who: "simon", text: "A la tercera, hasta los perros me saludaban." },
    ],
    perro: [{ who: "narrator", text: "El perro olfatea al burro. El burro lo ignora con mucha dignidad." }],
    "establo-cerrado": [
      { who: "narrator", text: "Es la entrada de una cueva. Adentro se oyen animales." },
      { who: "player", text: "Un establo. No nos vamos a meter sin permiso del dueño." },
    ],

    // Anochece.
    "sin-puertas": [{ who: "narrator", text: "No quedan puertas por tocar. José y María siguen por el camino, sin saber bien adónde ir." }],
    anochece: [
      { who: "narrator", text: "El sol se esconde. En Belén empiezan a encenderse las lámparas." },
      { who: "maria", text: "José… creo que el bebé ya viene." },
      { who: "player", text: "¿Ya? ¿Ahora? ¿Aquí?" },
      { who: "maria", text: "Los bebés no preguntan si hay lugar." },
      { who: "player", text: "La posadera se quedó mirándote. Volvamos a la posada." },
    ],
    "maria-apura": [{ who: "maria", text: "José… no quiero apurarte. Pero apúrate." }],
    "natan-insistan": [
      { who: "natan", text: "Mi mamá dice que no hay lugar. Pero cuando alguien lo necesita de verdad, siempre encuentra algo." },
      { who: "natan", text: "Insistan." },
    ],
    "posadera-establo": [
      { who: "posadera", text: "¿Otra vez ustedes? Ya les dije que no hay…" },
      { who: "narrator", text: "Mira a María, que respira hondo con una mano en la panza." },
      { who: "posadera", text: "¿El bebé? ¿Ya? Ay, Señor." },
      { who: "posadera", text: "En la casa no hay lugar. Pero tengo un establo: una cueva seca, con heno y sin viento." },
      { who: "player", text: "Es más de lo que encontramos en todo Belén. Gracias." },
      { who: "posadera", text: "Al final del callejón, bajando a la derecha. ¡Vayan, rápido!" },
    ],
    "posadera-despues": [{ who: "posadera", text: "Al establo, rápido. Yo me encargo de que nadie los moleste." }],
    "natan-establo": [{ who: "natan", text: "¿Van al establo? Saluden al buey de mi parte. Es mi mejor amigo." }],

    // En el establo.
    "en-el-establo": [
      { who: "narrator", text: "Adentro huele a heno y a animales. Un buey los mira y sigue masticando." },
      { who: "maria", text: "Tiene techo y nadie ronca. Me quedo aquí." },
      { who: "player", text: "Siéntate. Yo preparo todo." },
    ],
    "maria-espera": [{ who: "maria", text: "Estoy bien aquí. Tú prepara todo… y respira, José." }],
    "arregla-pesebre": [
      { who: "narrator", text: "El pesebre de los animales tiene una tabla floja." },
      { who: "player", text: "Un carpintero no deja nada cojeando. Ni siquiera un pesebre." },
      { who: "narrator", text: "José la ajusta con lo que tiene a mano. Ahora está firme." },
    ],
    "pesebre-firme": [{ who: "narrator", text: "Firme como una mesa. José está orgulloso, aunque sea un pesebre." }],
    "junta-heno": [
      { who: "narrator", text: "En el rincón hay heno limpio y seco." },
      { who: "player", text: "Una cama blanda para María, con la manta de la abuela Raquel encima. Y lo que sobre, al pesebre." },
    ],
    heno: [{ who: "narrator", text: "Heno seco. Pica un poco, pero abriga." }],
    "descarga-burro": [
      { who: "narrator", text: "José le quita la carga al burro, que se va derecho a su rincón." },
      { who: "player", text: "El último higo de Noa. Te lo ganaste, amigo: fue un camino largo." },
    ],
    burro: [{ who: "narrator", text: "El burro que trajo a María desde Nazaret. Por fin descansa." }],
    buey: [{ who: "narrator", text: "El buey los mira sin apuro. Parece que no le molestan las visitas." }],

    // El nacimiento.
    "ya-es-hora": [
      { who: "maria", text: "José… ya es hora." },
      { who: "player", text: "Aquí estoy, María. No me muevo de tu lado." },
    ],
    nace: [{ who: "narrator", text: "Mientras estaban allí, llegó el momento para que naciera el bebé." }],
    nacimiento: [
      { who: "narrator", text: "María dio a luz a su primer hijo varón." },
      { who: "narrator", text: "Lo envolvió en tiras de tela y lo acostó en un pesebre, porque no había alojamiento disponible para ellos." },
      { who: "narrator", text: "José arregló ese pesebre pensando en un burro. Nunca imaginó quién iba a dormir en él." },
      { who: "maria", text: "Hola, Jesús." },
    ],
    "mirar-al-nino": [
      { who: "narrator", text: "El niño duerme sobre el heno limpio, envuelto en tiras de tela." },
      { who: "player", text: "Te arreglé la cama sin saber que era para ti." },
      { who: "narrator", text: "¿Qué hace José?", choices: FRENTE_AL_PESEBRE },
    ],
    "le-canta": [{ who: "narrator", text: "José le canta una canción de Nazaret. Desafina un poco. Al niño no parece importarle." }],
    "le-toma-la-mano": [{ who: "narrator", text: "José le toca la manito y el niño le agarra un dedo. Aprieta fuerte. José no piensa soltarlo." }],
    "nino-duerme": [{ who: "narrator", text: "El niño duerme. Hasta el buey mastica más despacio." }],
    "maria-nino": [
      { who: "maria", text: "¿Te acuerdas de todas las puertas que se cerraron hoy?" },
      { who: "player", text: "Cómo olvidarlas. Sobre todo la de los cuñados." },
      { who: "maria", text: "Al final, Dios nos abrió esta." },
    ],
    "maria-despues": [{ who: "maria", text: "Descansa, José. Fue un día largo." }],
    final: [
      { who: "narrator", text: "Afuera, Belén por fin se queda en silencio." },
      { who: "narrator", text: "Pero en los campos de las afueras, unos pastores todavía no saben la noche que les espera." },
      { who: "narrator", text: "La historia continúa en el capítulo 8: Los pastores." },
    ],
  },

  ending: {
    verse:
      "María dio a luz a su primer hijo varón. Lo envolvió en tiras de tela y lo acostó en un pesebre, porque no había alojamiento disponible para ellos.",
    reference: "Lucas 2:7",
    reflection: "Belén estaba tan llena que no había lugar para Jesús. ¿Qué llena tus días, y qué lugar le puedes hacer a él esta Navidad?",
  },
};

export default chapter;
