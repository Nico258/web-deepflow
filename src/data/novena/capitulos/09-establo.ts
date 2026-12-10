import type { Actor, Chapter, Choice, Tile } from "@/game/novena/types";

// Capítulo 9 · Nochebuena (Lucas 2:16-20).
// Eliel, el pastor del capítulo 8, llega corriendo a Belén a buscar la señal que dio el ángel. Natán, el hijo de
// la posadera, le dice dónde está el establo. Adentro no hay nada que resolver: mirar al niño y conversar con
// María y José. Después llegan Rubén y Tamar, salen los tres a contarlo por el pueblo y, al amanecer, vuelven
// al rebaño.
//
// Es el capítulo más tranquilo de la novena (spec 07 §1: «escena contemplativa, casi sin juego»). No hay
// minijuego: caminar, buscar y conversar.
//
// Lo que se cita de la Biblia es de la Nueva Traducción Viviente (NTV): el canto de los ángeles (v. 14), que Eliel
// le repite a María, y la narración de los versículos 16 a 20. La señal del ángel (v. 12), Eliel la cuenta con sus
// palabras.
// Fuente: NTV, Lucas 2:1-20, Bible Gateway, revisada el 8 de diciembre de 2026.
// https://www.biblegateway.com/passage/?search=Lucas%202%3A1-20&version=NTV
//
// Natán, Joel, Débora, Baruc y el perro son inventados. En este capítulo, la que les dejó el establo a María y
// José es la mamá de Natán, la posadera: si el capítulo 7 cuenta quién se lo ofreció, conviene que calcen.

/** Viajeros que duermen en el patio de la posada, porque adentro no cabe nadie. Sin nombre: no hablan. */
const durmiente = (n: number, at: Tile, color: number): Actor => ({ id: `durmiente${n}`, name: "", at, color });

/** Lo que hace Eliel frente al pesebre. Las dos respuestas siguen: no hay una correcta. */
const FRENTE_AL_PESEBRE: Choice[] = [
  { text: "Tocarle la mano", next: "toca-la-mano" },
  { text: "Quedarse mirándolo", next: "lo-mira" },
];

/** Después de la escena del establo, el paso en que se recorre el pueblo para contarlo y el de volver. */
const CONTAR = "contar-a-todos";
const DESPUES = [CONTAR, "volver-al-rebano"];

const chapter: Chapter = {
  // Belén de noche. El camino entra por la izquierda (viene de los campos del capítulo 8). La casa de Joel está a
  // la entrada, arriba a la izquierda. La posada es el edificio grande de arriba, con el patio y la fogata de los
  // viajeros. El establo es una cueva en la roca de abajo a la derecha, al final del callejón.
  map: {
    lighting: "night",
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
    // Al establo se entra cuando Eliel ya sabe dónde es.
    exits: [
      {
        at: [24, 15],
        to: "establo",
        arrive: [6, 5],
        when: { step: ["entrar-al-establo", "con-el-nino", ...DESPUES] },
        closed: "establo-cerrado",
      },
    ],
  },

  maps: {
    // La cueva que hace de establo. Piso de tierra, una fogata chica junto a la entrada (lejos del heno) y el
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

  player: { name: "Eliel", color: 0x3d6fb6, at: [1, 9] },

  actors: [
    // ── En el pueblo ──
    {
      id: "joel",
      name: "Joel",
      at: [5, 7],
      color: 0x6f5a8a,
      talk: [
        { when: { step: CONTAR, not: ["conto-a-joel"] }, dialog: "joel-asombrado", set: "conto-a-joel" },
        { when: { step: DESPUES }, dialog: "joel-despues" },
        { when: { step: ["entrar-al-establo", "con-el-nino"] }, dialog: "joel-a-dormir" },
        { dialog: "joel-grune" },
      ],
    },
    {
      id: "natan",
      name: "Natán",
      at: [22, 8],
      color: 0xd9a441,
      talk: [
        { when: { step: "buscar-al-nino" }, dialog: "natan-sabe" },
        { when: { step: ["entrar-al-establo", "con-el-nino"] }, dialog: "natan-espera" },
        { when: { step: CONTAR, not: ["conto-a-natan"] }, dialog: "natan-asombrado", set: "conto-a-natan" },
        { dialog: "natan-despues" },
      ],
    },
    // Débora y su papá no pueden dormir, junto al fuego del patio. A cualquiera de los dos se le cuenta.
    {
      id: "debora",
      name: "Débora",
      at: [21, 4],
      color: 0x9a4f6b,
      talk: [
        { when: { step: CONTAR, not: ["conto-a-los-viajeros"] }, dialog: "viajeros-asombrados", set: "conto-a-los-viajeros" },
        { when: { step: DESPUES }, dialog: "debora-despues" },
        { dialog: "debora-censo" },
      ],
    },
    {
      id: "baruc",
      name: "Baruc",
      at: [19, 4],
      color: 0x8b8f99,
      talk: [
        { when: { step: CONTAR, not: ["conto-a-los-viajeros"] }, dialog: "viajeros-asombrados", set: "conto-a-los-viajeros" },
        { when: { step: DESPUES }, dialog: "baruc-despues" },
        { dialog: "baruc-censo" },
      ],
    },
    durmiente(1, [17, 2], 0x5c6f7a),
    durmiente(2, [25, 2], 0x7f6a55),
    durmiente(3, [16, 6], 0x6a7f5c),
    durmiente(4, [24, 6], 0x8a7a66),
    { id: "perro", name: "Perro", kind: "animal", at: [10, 12], color: 0xa8743f, wander: 2, talk: [{ dialog: "perro" }] },

    // ── En el establo ──
    {
      id: "maria",
      name: "María",
      map: "establo",
      at: [5, 2],
      color: 0xb5487a,
      talk: [{ when: { step: "con-el-nino", not: ["hablo-con-maria"] }, dialog: "maria-canto", set: "hablo-con-maria" }, { dialog: "maria-despues" }],
    },
    {
      id: "jose",
      name: "José",
      map: "establo",
      at: [7, 2],
      color: 0x5f7a4a,
      talk: [{ when: { step: "con-el-nino", not: ["hablo-con-jose"] }, dialog: "jose-pesebre", set: "hablo-con-jose" }, { dialog: "jose-despues" }],
    },
    {
      id: "pesebre",
      name: "Pesebre",
      kind: "object",
      map: "establo",
      at: [6, 2],
      color: 0xc9a25a,
      talk: [{ when: { step: "con-el-nino", not: ["miro-al-nino"] }, dialog: "mirar-al-nino", set: "miro-al-nino" }, { dialog: "nino-duerme" }],
    },
    { id: "burro", name: "Burro", kind: "animal", map: "establo", at: [2, 2], color: 0x8b7d6b, talk: [{ dialog: "burro" }] },
    { id: "buey", name: "Buey", kind: "animal", map: "establo", at: [10, 2], color: 0x6b4a32, talk: [{ dialog: "buey" }] },
    // Rubén y Tamar llegan al establo después de Eliel. Desde ahí lo acompañan.
    {
      id: "ruben",
      name: "Abuelo Rubén",
      map: "establo",
      at: [5, 5],
      color: 0x8a5a3c,
      hidden: true,
      talk: { [CONTAR]: "ruben-contar", default: "ruben-volver" },
    },
    {
      id: "tamar",
      name: "Tamar",
      map: "establo",
      at: [7, 5],
      // En el capítulo 8 es del mismo color que María; aquí están juntas, así que va de otro.
      color: 0xc96f3b,
      hidden: true,
      talk: { [CONTAR]: "tamar-contar", default: "tamar-volver" },
    },
  ],

  steps: [
    { id: "intro", goal: { type: "auto" }, onStart: [{ type: "say", dialog: "intro" }] },
    {
      id: "buscar-al-nino",
      objective: "Busca al niño del que habló el ángel",
      hint: "Pregunta en el pueblo. En la posada, el edificio grande junto al camino, siempre hay alguien despierto.",
      goal: { type: "talk", actor: "natan" },
    },
    {
      id: "entrar-al-establo",
      objective: "Entra al establo",
      hint: "Del camino sale un callejón de tierra hacia abajo, a la derecha. El establo es la cueva que está al final.",
      goal: { type: "reach", map: "establo", zone: { x: 5, y: 4, w: 3, h: 2 } },
      // El momento del capítulo: Eliel se acerca despacio y ve al niño.
      onDone: [
        { type: "say", dialog: "adentro" },
        { type: "move", actor: "player", to: [6, 3], ms: 450 },
        { type: "lighting", mode: "glory" },
        { type: "zoom", to: 1.5, ms: 1800 },
        { type: "wait", ms: 600 },
        { type: "say", dialog: "el-nino" },
        { type: "wait", ms: 800 },
        { type: "lighting", mode: "night" },
        { type: "zoom", to: 1, ms: 1200 },
        { type: "say", dialog: "saludo" },
      ],
    },
    {
      id: "con-el-nino",
      objective: "Quédate un rato junto al pesebre ({n}/{total})",
      hint: {
        establo: "No hay prisa. Acércate al pesebre y conversa con María y con José.",
        main: "Vuelve al establo: es la cueva al final del callejón.",
      },
      goal: { type: "flags", all: ["miro-al-nino", "hablo-con-maria", "hablo-con-jose"] },
      // Llegan Rubén y Tamar. Eliel se pone junto al pesebre para dejarles lugar en la entrada. Quedan en fila
      // a su lado (Rubén junto a él, Tamar detrás de Rubén): así, al seguirlo, cada uno avanza una casilla y
      // nadie cruza la escena.
      onDone: [
        { type: "move", actor: "player", to: [6, 3], ms: 160 },
        { type: "show", actor: ["ruben", "tamar"] },
        { type: "move", actor: "ruben", to: [5, 3] },
        { type: "move", actor: "tamar", to: [4, 3] },
        { type: "say", dialog: "llegan" },
        { type: "join", actor: "ruben" },
        { type: "join", actor: "tamar" },
      ],
    },
    {
      id: CONTAR,
      objective: "Cuenta en Belén lo que viste ({n}/{total})",
      hint: {
        main: "Joel está frente a su casa, a la entrada del pueblo. Natán, en la puerta de la posada. Los viajeros, junto al fuego del patio.",
        establo: "Sal del establo: en Belén todavía nadie lo sabe.",
      },
      goal: { type: "flags", all: ["conto-a-joel", "conto-a-natan", "conto-a-los-viajeros"] },
      // Pasa la noche. A oscuras, los tres quedan en el callejón y amanece.
      onDone: [
        { type: "fade", mode: "out", ms: 900 },
        { type: "say", dialog: "esa-noche" },
        { type: "travel", map: "main", at: [24, 13] },
        { type: "lighting", mode: "day" },
        { type: "fade", mode: "in", ms: 900 },
        { type: "say", dialog: "amanece" },
      ],
    },
    {
      id: "volver-al-rebano",
      objective: "Vuelve al rebaño por el camino del oeste",
      hint: "El camino de tierra sale de Belén por el borde izquierdo, junto a la casa de Joel.",
      goal: { type: "reach", zone: { x: 0, y: 9, w: 1, h: 2 } },
      onDone: [{ type: "say", dialog: "final" }],
    },
  ],

  dialogs: {
    intro: [
      { who: "narrator", text: "Eliel llega a Belén sin aliento. Corrió todo el camino desde el campo." },
      { who: "player", text: "Rubén y Tamar… vienen atrás… creo." },
      { who: "player", text: "Un niño envuelto en tiras de tela, acostado en un pesebre. ¿Pero dónde?" },
      { who: "player", text: "Conozco Belén como a mi rebaño. Pero aquí hay un pesebre en cada casa que tenga un burro." },
    ],

    // Buscar al niño.
    "joel-grune": [
      { who: "joel", text: "¿Eliel? ¿Qué haces corriendo a estas horas? Primero los forasteros, y ahora tú." },
      { who: "player", text: "Perdón, don Joel. ¿Sabe si esta noche nació un bebé?" },
      { who: "joel", text: "¿Con todo el pueblo lleno por el censo? Seguro nacieron tres. Y lloran los tres." },
      { who: "joel", text: "Pregunta en la posada. Ahí se enteran de todo. Bueno, el hijo de la posadera se entera de más." },
    ],
    "joel-a-dormir": [{ who: "joel", text: "¿Ya sabes adónde ir? Qué bueno. Ahora déjame dormir." }],
    "debora-censo": [
      { who: "debora", text: "Vinimos por el censo, como medio mundo. Adentro no cabe nadie, así que dormimos en el patio." },
      { who: "debora", text: "Bueno, «dormir» es mucho decir." },
    ],
    "baruc-censo": [{ who: "baruc", text: "Tres días de viaje para que un romano escriba mi nombre en una lista. Y lo escribió mal." }],
    perro: [{ who: "narrator", text: "El perro le huele las sandalias a Eliel. Eliel huele a oveja: le cae bien." }],
    "establo-cerrado": [
      { who: "narrator", text: "Es la entrada de una cueva. Adentro se oyen animales y se ve una luz pequeña." },
      { who: "player", text: "¿Será aquí? Mejor pregunto antes de meterme en casa ajena." },
    ],
    "natan-sabe": [
      { who: "natan", text: "¡Shhh! Mi mamá cree que estoy durmiendo." },
      { who: "player", text: "¿Esta noche nació un bebé aquí?" },
      { who: "natan", text: "¿Cómo sabes? Llegó una pareja de Nazaret, y ella ya estaba por tenerlo." },
      { who: "natan", text: "Mi mamá les dijo que no había lugar, que hasta en el patio duerme gente. Pero les dejó el establo." },
      { who: "player", text: "¿Y dónde acostaron al bebé?" },
      { who: "natan", text: "En el pesebre. ¿Dónde más? Es un establo." },
      { who: "player", text: "Un pesebre… ¡Es él!" },
      { who: "natan", text: "¿Quién es él? Bueno, no importa. El establo es la cueva del callejón, bajando a la derecha." },
      { who: "natan", text: "Te llevaría, pero si me pillan afuera otra vez, el que duerme en el establo soy yo." },
    ],
    "natan-espera": [{ who: "natan", text: "La cueva del callejón, bajando a la derecha. ¡Y después me cuentas!" }],

    // En el establo.
    adentro: [
      { who: "narrator", text: "Adentro huele a heno y a animales. Junto a la entrada arde una fogata pequeña." },
      { who: "narrator", text: "Un burro dormita. Un buey mastica. Y al fondo, junto al pesebre, están María y José." },
    ],
    "el-nino": [
      { who: "narrator", text: "Y allí estaba el niño, acostado en el pesebre." },
      { who: "player", text: "Envuelto en tiras de tela… acostado en un pesebre." },
      { who: "narrator", text: "Eliel corrió toda la noche. Ahora no se puede mover." },
    ],
    saludo: [
      { who: "jose", text: "Buenas noches, muchacho. ¿Estás perdido?" },
      { who: "player", text: "No, creo que no. Soy Eliel. Soy pastor, y estábamos en el campo cuando se nos apareció un ángel." },
      { who: "player", text: "Nos dijo que el Salvador había nacido hoy en Belén." },
      { who: "player", text: "Y que lo reconoceríamos porque encontraríamos a un niño envuelto en tiras de tela, acostado en un pesebre." },
      { who: "narrator", text: "José y María se miran." },
      { who: "jose", text: "¿Un ángel? Este año ya no sé de qué sorprenderme." },
      { who: "maria", text: "Acércate, Eliel. No tengas miedo." },
    ],
    "mirar-al-nino": [
      { who: "narrator", text: "El niño duerme. Se le escapó una mano de las tiras de tela." },
      { who: "player", text: "El Salvador. El Mesías. El Señor. Y cabe en un pesebre." },
      { who: "narrator", text: "¿Qué hace Eliel?", choices: FRENTE_AL_PESEBRE },
    ],
    "toca-la-mano": [
      { who: "narrator", text: "Eliel le toca la mano con un dedo. El niño se lo aprieta, sin despertar." },
      { who: "player", text: "Tiene fuerza. Va a ser un buen pastor." },
    ],
    "lo-mira": [
      { who: "narrator", text: "Eliel se queda mirándolo. Afuera, Belén sigue llena de ruido. Aquí adentro, no." },
      { who: "player", text: "Duerme como cualquier bebé. Nadie diría que esta noche le cantaron los ángeles." },
    ],
    "nino-duerme": [{ who: "narrator", text: "El niño duerme. Sin darse cuenta, Eliel ya habla en voz baja." }],
    "maria-canto": [
      { who: "maria", text: "Eliel, ¿qué más dijeron los ángeles? Quiero saberlo todo." },
      { who: "player", text: "Eran muchísimos. Llenaban el cielo, y cantaban:" },
      { who: "player", text: "«Gloria a Dios en el cielo más alto y paz en la tierra para aquellos en quienes Dios se complace»." },
      { who: "narrator", text: "María no dice nada. Mira al niño, y después a Eliel, como si quisiera acordarse de cada palabra." },
      { who: "maria", text: "Gracias por venir a contárnoslo." },
    ],
    "maria-despues": [{ who: "narrator", text: "María arropa al niño. Sonríe sin dejar de mirarlo." }],
    "jose-pesebre": [
      { who: "jose", text: "¿Sabes qué fue lo primero que hice al llegar? Arreglar el pesebre. Tenía una tabla floja." },
      { who: "player", text: "¿Usted es carpintero?" },
      { who: "jose", text: "De Nazaret. Y un carpintero no deja dormir a un niño en algo que cojea." },
      { who: "jose", text: "Un ángel me dijo en un sueño cómo se iba a llamar: Jesús. Quiere decir «Dios salva»." },
      { who: "player", text: "Dios salva. Igual que dijo el ángel: el Salvador." },
    ],
    "jose-despues": [{ who: "jose", text: "Descansa un poco, muchacho. Corriste toda la noche." }],
    burro: [{ who: "narrator", text: "El burro que trajo a María desde Nazaret. Se nota que el viaje fue largo." }],
    buey: [{ who: "narrator", text: "El buey mastica despacio. Es el único a quien nada de esto le parece raro." }],
    llegan: [
      { who: "tamar", text: "¡Aquí estás! Revisamos tres establos. En uno solo había una cabra, y nos miró feo." },
      { who: "ruben", text: "Shhh, Tamar." },
      { who: "narrator", text: "Rubén ve al niño y se queda quieto. Después se arrodilla, despacio: sus rodillas ya no son lo que eran." },
      { who: "ruben", text: "Tantos siglos esperándolo. Y mírenlo: tan chiquito." },
      { who: "narrator", text: "Tamar saca una piel de oveja, todavía tibia, y se la da a María para el niño." },
      { who: "tamar", text: "Yo pedí que el Mesías trajera cobijas. Al final, las cobijas se las trajimos nosotros." },
      { who: "maria", text: "Es justo lo que hacía falta. Gracias." },
      { who: "ruben", text: "Eliel, esto no nos lo podemos guardar. Hay que contárselo a todo Belén." },
      { who: "player", text: "¿Ahora? ¿A medianoche?" },
      { who: "tamar", text: "A nosotros nos lo contaron a medianoche. Vamos." },
    ],

    // Contarlo en el pueblo.
    "ruben-contar": [{ who: "ruben", text: "Primero a los que están despiertos. Los demás, ya se van a despertar." }],
    "tamar-contar": [{ who: "tamar", text: "Tú cuéntalo. Yo hago la parte de los ángeles cantando." }],
    "joel-asombrado": [
      { who: "player", text: "¡Don Joel! ¡Lo encontramos! El niño que anunció el ángel está en el establo de la posada." },
      { who: "joel", text: "¿Qué ángel? ¿Qué niño? Muchacho, es medianoche." },
      { who: "ruben", text: "Escúchelo, vecino. Yo también lo vi. El cielo entero se llenó de luz." },
      { who: "tamar", text: "Y cantaban. Muy bien, además." },
      { who: "narrator", text: "Joel abre la boca para quejarse. La cierra. La vuelve a abrir." },
      { who: "joel", text: "¿El Mesías? ¿Aquí, en Belén? ¿Y yo quejándome del ruido?" },
    ],
    "joel-despues": [{ who: "joel", text: "Mañana bajo a verlo. Bueno, hoy. Ya es hoy." }],
    "natan-asombrado": [
      { who: "player", text: "Natán, ¡era él! El niño que nos anunció el ángel." },
      { who: "natan", text: "¿Un ángel? ¿De verdad? ¿Y yo me lo perdí por estar castigado?" },
      { who: "tamar", text: "No te lo perdiste. Sigue ahí abajo." },
      { who: "natan", text: "¡Voy a despertar a mi mamá! Bueno… primero a mi abuela. Mi mamá se enoja." },
    ],
    "natan-despues": [{ who: "natan", text: "Mi abuela ya bajó a verlo. Dice que ella siempre supo que iba a pasar algo." }],
    "viajeros-asombrados": [
      { who: "player", text: "¡Despierten! ¡Nació el Salvador! Está aquí, en el establo de la posada." },
      { who: "baruc", text: "¿Y ahora quién grita? ¿Otro censo?" },
      { who: "player", text: "Un ángel nos lo dijo en el campo. Fuimos y era tal cual: un niño envuelto en tiras de tela, en un pesebre." },
      { who: "debora", text: "¿Un ángel? ¿A unos pastores?" },
      { who: "ruben", text: "Eso mismo pensamos nosotros." },
      { who: "narrator", text: "Alrededor del fuego, uno a uno, los viajeros se despiertan para escuchar." },
      { who: "baruc", text: "Vine a Belén para que me contaran en una lista. Nunca pensé que me iban a contar esto." },
    ],
    "debora-despues": [{ who: "debora", text: "Despertamos a medio patio. Y por primera vez, nadie se quejó." }],
    "baruc-despues": [{ who: "baruc", text: "En mi pueblo no me lo van a creer. Yo tampoco me lo creería." }],

    // Al amanecer.
    "esa-noche": [
      { who: "narrator", text: "Después de verlo, los pastores contaron a todos lo que había sucedido y lo que el ángel les había dicho acerca del niño." },
      { who: "narrator", text: "Esa noche, en Belén, casi nadie volvió a dormir." },
      { who: "narrator", text: "Y en el establo, María guardaba todas estas cosas en el corazón y pensaba en ellas con frecuencia." },
    ],
    amanece: [
      { who: "narrator", text: "Empieza a clarear." },
      { who: "ruben", text: "Las ovejas no se cuidan solas, muchachos. Volvamos." },
      { who: "tamar", text: "Primo, ¿te das cuenta? Vimos lo que la gente lleva siglos esperando." },
      { who: "player", text: "Y nos lo contaron primero a nosotros." },
    ],
    "ruben-volver": [{ who: "ruben", text: "Por el camino del oeste, muchacho. El rebaño nos espera." }],
    "tamar-volver": [{ who: "tamar", text: "Yo quería quedarme a ver si sonreía. Dicen que los bebés no sonríen hasta después." }],
    final: [
      { who: "narrator", text: "Los pastores regresaron a sus rebaños, glorificando y alabando a Dios por lo que habían visto y oído." },
      { who: "narrator", text: "Todo sucedió tal como el ángel les había dicho." },
      { who: "tamar", text: "Primo, cantas peor que los ángeles." },
      { who: "player", text: "Claro. Ellos practican." },
      { who: "narrator", text: "La historia continúa en el capítulo extra: Desde el oriente." },
    ],
  },

  ending: {
    verse:
      "Todos los que escucharon el relato de los pastores quedaron asombrados, pero María guardaba todas estas cosas en el corazón y pensaba en ellas con frecuencia.",
    reference: "Lucas 2:18-19",
    reflection:
      "Los pastores salieron a contarlo; María lo guardó y siguió pensando en ello. De todo lo que viviste en esta novena, ¿qué quieres guardar en tu corazón esta Navidad?",
  },
};

export default chapter;
