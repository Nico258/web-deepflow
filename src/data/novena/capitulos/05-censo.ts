import type { Actor, Chapter, Choice, Tile } from "@/game/novena/types";

// Capítulo 5 · El edicto (Lucas 2:1-4).
// José está terminando un encargo en su taller cuando Jonatán llega corriendo: hay un romano en la plaza. El heraldo
// lee el edicto del censo y José entiende que tiene que ir a Belén, la ciudad de David, con María a punto de dar a
// luz. Con María a su lado, consigue agua, comida y una manta, y convence al burro (que no quiere moverse). Esa
// noche José sale a mirar las estrellas, María sale a buscarlo y los dos caen en la cuenta de que el emperador los
// está mandando justo a la ciudad de David. Al amanecer, salen por el camino de Judea.
//
// El barrio es el del capítulo 2, salvo las filas de arriba: en el campo sobre la plaza, donde corría Pinta, ahora
// están el taller de José y el corral del burro. Los vecinos son los mismos (Miriam, Noa, Hana y Pinta, la abuela Raquel,
// Esdras y Jonatán), con sus colores y sus casas. José, María y el burro tienen los colores del capítulo 9.
// El capítulo 4 usa el mismo taller, con los mismos muebles e ids, y el mismo barrio. Cada capítulo suma solo su
// encargo: allí, el gallinero de Hana; aquí, el yugo de Esdras.
//
// Lo que se cita de la Biblia es de la Nueva Traducción Viviente (NTV): Lucas 2:1 (en el pregón) y 2:4 (en el
// cierre), las palabras del ángel a José en Mateo 1:20 («José, hijo de David») y la primera oración de Miqueas 5:2,
// que María recuerda.
// Fuente: NTV, Bible Gateway, revisada el 10 de diciembre de 2026.
// https://www.biblegateway.com/passage/?search=Lucas%202%3A1-7&version=NTV

/** El burro no se mueve: se le pregunta lo mismo hasta que José da con la respuesta (la última). */
const BURRO_TERCO: Choice[] = [
  { text: "Empujarlo", next: "burro-empujar" },
  { text: "Pedírselo por favor", next: "burro-por-favor" },
  { text: "Darle un higo", next: "burro-higo" },
];
/** La misma pregunta en todos los intentos, con el mismo texto (así se nota que es la misma). */
const BURRO_PREGUNTA = { who: "narrator", text: "El burro no da ni un paso. ¿Qué hace José?", choices: BURRO_TERCO };

/** Lo que José consigue para el viaje: lo lleva hasta cargarlo en el burro. */
const PROVISIONES = ["tiene-agua", "tiene-comida", "tiene-manta"];

/** La gente que escucha el pregón. Sin nombre: no hablan, y se van cuando el heraldo termina. */
const vecino = (n: number, at: Tile, color: number): Actor => ({ id: `vecino${n}`, name: "", map: "plaza", at, color });
const VECINOS = ["vecino1", "vecino2", "vecino3", "vecino4"];
/** Los del barrio que andan por la plaza de día. De noche, cada uno en su casa. */
const BARRIO = ["miriam", "hana", "pinta", "esdras", "jonatan", "raquel", "noa", "cabra", "gallina1", "gallina2"];

const chapter: Chapter = {
  // El taller de José. El banco de trabajo con el yugo de Esdras arriba a la izquierda, las tablas arriba a la
  // derecha. La puerta da a la calle.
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
    // Nazaret, el barrio del capítulo 2. Arriba, en el campo sobre la plaza, el taller de José y, al lado, el corral
    // del burro. Arriba a la izquierda, la casa donde vivía María; arriba a la derecha, la de Hana. Al centro, la
    // plaza con el pozo. Abajo, las casas de Noa (con la abuela Raquel al lado) y de Miriam, con el huerto en medio.
    // La calle sale al este, hacia Judea.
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
  },

  player: { name: "José", color: 0x5f7a4a, at: [6, 3] },

  actors: [
    // ── En el taller ──
    // Los muebles del taller, iguales que en el capítulo 4.
    { id: "banco", name: "Banco", kind: "object", at: [3, 2], color: 0x7a5230 },
    { id: "mesa", name: "Mesa", kind: "object", at: [8, 2], color: 0xa0784a },
    { id: "cajon", name: "Cajón", kind: "object", at: [1, 1], color: 0x8a6a45 },
    { id: "tablas", name: "Tablas", kind: "object", at: [11, 1], color: 0x9a7448 },
    { id: "tablas2", name: "Tablas", kind: "object", at: [12, 1], color: 0x8a6a45 },
    // El encargo de este capítulo, junto al banco. Más oscuro que la mesa, para no confundirlos.
    { id: "yugo", name: "Yugo", kind: "object", at: [4, 2], color: 0x5e4a36, talk: { default: "yugo" } },
    // Jonatán entra por la puerta a avisar y vuelve a salir corriendo.
    { id: "jonatan-taller", name: "Jonatán", at: [6, 5], color: 0xc77d3a, hidden: true },

    // ── El pregón ──
    { id: "heraldo", name: "Heraldo romano", map: "plaza", at: [15, 5], color: 0xa3242b, talk: { default: "heraldo-espera" } },
    { id: "soldado", name: "Soldado", map: "plaza", at: [17, 5], color: 0x9a9a8a, talk: { default: "soldado" } },
    vecino(1, [13, 6], 0x5c6f7a),
    vecino(2, [18, 7], 0x7f6a55),
    vecino(3, [12, 8], 0x6a7f5c),
    // No en [19, 9]: es una parada de Jonatán.
    vecino(4, [20, 9], 0x8a7a66),

    // ── María ──
    // Está en el pozo con Miriam. Desde que José le cuenta del viaje, lo acompaña.
    {
      id: "maria",
      name: "María",
      map: "plaza",
      at: [14, 7],
      color: 0xb5487a,
      talk: {
        "contarle-a-maria": "maria-belen",
        provisiones: "maria-provisiones",
        "cargar-burro": "maria-burro",
        partir: "maria-partir",
      },
    },
    // La última noche, María sale de la casa a buscar a José.
    { id: "maria-noche", name: "María", map: "plaza", at: [12, 4], color: 0xb5487a, hidden: true },

    // ── Las provisiones ──
    {
      id: "pozo",
      name: "Pozo",
      kind: "object",
      map: "plaza",
      at: [15, 7],
      color: 0x7596a3,
      talk: [
        { when: { step: "provisiones", not: ["tiene-agua"] }, dialog: "llena-odre", set: "tiene-agua" },
        { when: { step: "provisiones" }, dialog: "pozo-lleno" },
        { dialog: "pozo" },
      ],
    },
    {
      id: "noa",
      name: "Noa",
      map: "plaza",
      at: [7, 12],
      color: 0x5c8b65,
      talk: [
        { when: { step: "provisiones", not: ["tiene-comida"] }, dialog: "noa-comida", set: "tiene-comida" },
        { when: { step: ["provisiones", "cargar-burro"] }, dialog: "noa-ya" },
        { when: { step: "partir" }, dialog: "noa-adios" },
        { dialog: "noa" },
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
      talk: [
        { when: { step: "provisiones", not: ["tiene-manta"] }, dialog: "raquel-manta", set: "tiene-manta" },
        { when: { step: ["provisiones", "cargar-burro"] }, dialog: "raquel-ya" },
        { when: { step: "partir" }, dialog: "raquel-adios" },
        { dialog: "raquel" },
      ],
    },

    // ── El burro ──
    {
      id: "burro",
      name: "Burro",
      kind: "animal",
      map: "plaza",
      at: [17, 2],
      color: 0x8b7d6b,
      talk: [
        { when: { step: "cargar-burro" }, dialog: "burro-terco", unset: PROVISIONES },
        { when: { step: "provisiones" }, dialog: "burro-espera" },
        { when: { step: "partir" }, dialog: "burro-camino" },
        { dialog: "burro" },
      ],
    },

    // ── El barrio, con vida ──
    {
      id: "miriam",
      name: "Miriam",
      map: "plaza",
      at: [13, 7],
      color: 0x9970a1,
      talk: { provisiones: "miriam-provisiones", partir: "miriam-adios", default: "miriam" },
    },
    {
      id: "hana",
      name: "Hana",
      map: "plaza",
      at: [22, 6],
      color: 0xb0603a,
      talk: { provisiones: "hana-huevos", partir: "hana-adios", default: "hana" },
    },
    { id: "pinta", name: "Pinta", kind: "animal", map: "plaza", at: [24, 7], color: 0xd9c9a8, wander: 2, talk: [{ dialog: "pinta" }] },
    // Esdras va del taller (a ver si su yugo está listo) a la plaza.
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
      // Lo del viaje, recién cuando José ya habló con María.
      talk: {
        provisiones: "esdras-censo",
        "cargar-burro": "esdras-censo",
        partir: "esdras-adios",
        default: "esdras",
      },
    },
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
      talk: { partir: "jonatan-adios", default: "jonatan" },
    },
    // La cabra no lleva el color del capítulo 2, que ahora es el del burro, ni el de Reina, la cabra del capítulo 3.
    { id: "cabra", name: "Cabra", kind: "animal", map: "plaza", at: [10, 13], color: 0x6b5a48, wander: 2, pace: 300 },
    { id: "gallina1", name: "Gallina", kind: "animal", map: "plaza", at: [21, 8], color: 0xf1ece0, wander: 2 },
    { id: "gallina2", name: "Gallina", kind: "animal", map: "plaza", at: [27, 5], color: 0xa8743f, wander: 2 },
  ],

  items: [
    { flag: "tiene-agua", name: "Odre con agua", color: 0x7596a3, hint: "Agua del pozo para el camino." },
    { flag: "tiene-comida", name: "Pan e higos secos", color: 0xc9a25a, hint: "De Noa. Los higos rinden más de lo que parece." },
    { flag: "tiene-manta", name: "Manta de lana", color: 0x9a6b8a, hint: "Tejida por la abuela Raquel, para las noches frías de Judea." },
  ],

  steps: [
    {
      id: "intro",
      goal: { type: "auto" },
      onStart: [
        { type: "say", dialog: "intro" },
        { type: "show", actor: "jonatan-taller" },
        { type: "move", actor: "jonatan-taller", to: [6, 4], ms: 120 },
        { type: "say", dialog: "jonatan-avisa" },
        { type: "move", actor: "jonatan-taller", to: [6, 6], ms: 120 },
        { type: "hide", actor: "jonatan-taller" },
      ],
    },
    {
      id: "ir-a-la-plaza",
      objective: "Ve a la plaza a ver qué pasa",
      hint: "Sal por la puerta del taller, abajo. La plaza está justo enfrente.",
      // La zona empieza en la puerta del taller ([12, 4]): el pregón empieza apenas José sale, antes de que los
      // vecinos le pregunten qué dijo el romano.
      goal: { type: "reach", map: "plaza", zone: { x: 12, y: 4, w: 7, h: 6 } },
      // El pregón. Después, la gente se dispersa (a oscuras) y José se queda pensando.
      onDone: [
        { type: "pan", to: [15, 6], ms: 900 },
        { type: "say", dialog: "pregon" },
        { type: "say", dialog: "murmullo" },
        { type: "fade", mode: "out", ms: 600 },
        { type: "hide", actor: ["heraldo", "soldado", ...VECINOS] },
        { type: "follow" },
        { type: "fade", mode: "in", ms: 600 },
        { type: "say", dialog: "jose-piensa" },
      ],
    },
    {
      id: "contarle-a-maria",
      objective: "Cuéntale a María lo del censo",
      hint: { plaza: "María está junto al pozo, en medio de la plaza.", main: "María está afuera, en la plaza." },
      goal: { type: "talk", actor: "maria" },
      onDone: [
        { type: "say", dialog: "plan" },
        { type: "join", actor: "maria" },
      ],
    },
    {
      id: "provisiones",
      objective: "Consigue provisiones para el viaje ({n}/{total})",
      hint: {
        plaza:
          "El agua, en el pozo de la plaza. Noa vive abajo a la izquierda, bajando de la calle. La abuela Raquel vive al lado, aunque a veces sube a conversar a la plaza.",
        main: "Lo que falta está afuera, en el pueblo.",
      },
      goal: { type: "flags", all: PROVISIONES },
    },
    {
      id: "cargar-burro",
      objective: "Carga el burro",
      hint: {
        plaza: "El burro está en su corral, al lado del taller, arriba de la plaza. Se entra por abajo.",
        main: "El burro está afuera, en el corral junto al taller.",
      },
      goal: { type: "talk", actor: "burro" },
      // La última noche en Nazaret: José sale de la casa a mirar las estrellas, María sale a buscarlo y, al terminar
      // de conversar, los dos vuelven a entrar. Al amanecer, la partida.
      onDone: [
        { type: "fade", mode: "out", ms: 900 },
        { type: "say", dialog: "esa-noche" },
        { type: "leave", actor: "maria" },
        { type: "hide", actor: ["maria", ...BARRIO] },
        { type: "lighting", mode: "night" },
        { type: "travel", map: "plaza", at: [12, 4] },
        { type: "zoom", to: 1.5, ms: 1 },
        { type: "fade", mode: "in", ms: 1400 },
        { type: "move", actor: "player", to: [16, 4], ms: 420 },
        { type: "say", dialog: "pueblo-duerme" },
        { type: "show", actor: "maria-noche" },
        { type: "move", actor: "maria-noche", to: [15, 4], ms: 480 },
        { type: "say", dialog: "estrellas" },
        { type: "move", actor: "maria-noche", to: [12, 4], ms: 480 },
        { type: "hide", actor: "maria-noche" },
        { type: "move", actor: "player", to: [12, 4], ms: 420 },
        { type: "fade", mode: "out", ms: 1200 },
        { type: "say", dialog: "amanecer" },
        { type: "lighting", mode: "day" },
        { type: "zoom", to: 1, ms: 1 },
        { type: "show", actor: ["maria", ...BARRIO] },
        { type: "join", actor: "maria" },
        { type: "join", actor: "burro" },
        { type: "travel", map: "plaza", at: [12, 4] },
        { type: "fade", mode: "in", ms: 1000 },
        { type: "say", dialog: "listos" },
      ],
    },
    {
      id: "partir",
      objective: "Sal de Nazaret por el camino de Judea",
      hint: {
        plaza: "La calle de tierra cruza el barrio y sale por el borde derecho, hacia Judea.",
        main: "Sal del taller: la calle que va a Judea pasa debajo de la plaza.",
      },
      goal: { type: "reach", map: "plaza", zone: { x: 29, y: 10, w: 1, h: 2 } },
      onDone: [{ type: "say", dialog: "salida" }],
    },
  ],

  dialogs: {
    // El taller.
    intro: [
      { who: "narrator", text: "Nazaret. En el taller de José huele a madera recién cepillada." },
      { who: "player", text: "El yugo para los bueyes de Esdras. Un par de pasadas más y queda listo." },
    ],
    "jonatan-avisa": [
      { who: "jonatan-taller", text: "¡José! ¡José! ¡Llegó un romano a la plaza!" },
      { who: "jonatan-taller", text: "¡Con trompeta y todo!" },
      { who: "player", text: "¿Un romano? ¿En Nazaret? Eso no pasa todos los días." },
      { who: "jonatan-taller", text: "¡Dice que trae un mensaje del emperador! ¡Ven rápido!" },
      { who: "narrator", text: "Jonatán sale corriendo antes de que José alcance a dejar el cepillo." },
    ],
    yugo: [{ who: "narrator", text: "El yugo de Esdras. Casi listo. Casi." }],

    // El pregón.
    "heraldo-espera": [{ who: "heraldo", text: "¡Acércate a la plaza, ciudadano! Esto lo tiene que oír todo el pueblo." }],
    soldado: [{ who: "soldado", text: "Circula, circula." }],
    pregon: [
      { who: "heraldo", text: "¡Atención, pueblo de Nazaret! ¡Edicto de César Augusto, emperador de Roma!" },
      { who: "narrator", text: "En esos días, Augusto, el emperador de Roma, decretó que se hiciera un censo en todo el Imperio romano." },
      { who: "heraldo", text: "¡Cada uno debe inscribirse en el pueblo de sus antepasados! ¡Él y su familia!" },
      { who: "heraldo", text: "¡Sin excusas ni demoras! ¡Roma quiere saber cuántos son!" },
      { who: "soldado", text: "Y cuánto pagan." },
      { who: "heraldo", text: "…Eso también." },
    ],
    murmullo: [
      { who: "hana", text: "Si quieren contar a Pinta, que la atrapen ellos." },
      { who: "narrator", text: "Algunos se ríen. Otros ya están sacando cuentas de cuántos días de camino les tocan." },
    ],
    "jose-piensa": [
      { who: "player", text: "El pueblo de mis antepasados… Mi familia es de la casa de David." },
      { who: "player", text: "Y María, a punto de dar a luz… Tengo que hablar con ella." },
    ],

    // María.
    "maria-belen": [
      { who: "maria", text: "José, te vi la cara cuando el heraldo dijo «antepasados»." },
      { who: "player", text: "Belén, la ciudad de David. Varios días de camino hacia el sur." },
      { who: "maria", text: "Entonces nos vamos a Belén." },
      {
        who: "narrator",
        text: "José mira a María. El bebé está por nacer y el camino es largo.",
        choices: [
          { text: "«Puedo ir solo y volver pronto»", next: "maria-no-solo" },
          { text: "«Iremos juntos»", next: "maria-juntos" },
        ],
      },
    ],
    "maria-no-solo": [
      { who: "maria", text: "¿Y dejarme aquí, contando los días? Ni lo sueñes, José." },
      { who: "player", text: "Era una idea. Una mala idea, ya veo." },
      { who: "maria", text: "Desde que el ángel te habló en sueños, todo lo hemos hecho juntos. Esto también." },
    ],
    "maria-juntos": [
      { who: "maria", text: "Juntos. Desde que el ángel te habló en sueños, así lo hemos hecho todo." },
      { who: "player", text: "Entonces, a preparar el viaje." },
    ],
    plan: [
      { who: "maria", text: "Vamos a necesitar agua, comida y algo para abrigarnos en las noches." },
      { who: "maria", text: "Noa siempre tiene comida de sobra. Y la abuela Raquel teje las mantas más calientes de Nazaret." },
      { who: "player", text: "Y el agua, del pozo. Tú no cargas nada: yo voy y tú me acompañas." },
      { who: "maria", text: "Te acompaño. Pero opino." },
    ],
    "maria-provisiones": [{ who: "maria", text: "Agua, comida y una manta. Que no se nos olvide nada: Belén no queda a la vuelta." }],
    "maria-burro": [{ who: "maria", text: "Ahora, el burro. Suerte, José. La vas a necesitar." }],
    "maria-partir": [{ who: "maria", text: "Despídete de quien quieras. Yo ya lloré con Miriam." }],

    // Las provisiones.
    "llena-odre": [
      { who: "narrator", text: "José baja el balde y llena el odre hasta arriba." },
      { who: "player", text: "Agua para varios días. O para uno, si el burro tiene sed." },
    ],
    "pozo-lleno": [{ who: "narrator", text: "El odre ya está lleno." }],
    pozo: [{ who: "narrator", text: "El pozo de Nazaret: agua fresca y las noticias del día. Hoy hay una sola noticia." }],
    noa: [{ who: "noa", text: "¿Qué dijo el romano? Yo andaba buscando una granada y me lo perdí todo." }],
    "noa-comida": [
      { who: "noa", text: "¿Se van a Belén? ¡Entonces necesitan comida! Pan, higos secos…" },
      { who: "noa", text: "Granadas no les doy. Ruedan." },
      { who: "player", text: "Lo sé. María me contó." },
      { who: "noa", text: "Aquí tienes. Y cuida que María coma bien, que ahora come por dos." },
    ],
    "noa-ya": [{ who: "noa", text: "Si te sobra un higo, no se lo des al burro. Después se acostumbra." }],
    "noa-adios": [{ who: "noa", text: "¡Buen viaje! Y vuelvan con el bebé, que lo quiero conocer." }],
    raquel: [{ who: "raquel", text: "¡José! ¿Oíste al romano? Tanta trompeta para decir que nos van a contar." }],
    "raquel-manta": [
      { who: "raquel", text: "José, hijo. ¿Así que a Belén? En Judea las noches son frías." },
      { who: "raquel", text: "Toma esta manta. La tejí yo: abriga más que tres fogatas." },
      { who: "player", text: "Gracias, abuela. María se lo va a agradecer." },
      { who: "raquel", text: "Y a la vuelta me cuentas todo. Todo-todo." },
    ],
    "raquel-ya": [{ who: "raquel", text: "Esa manta abriga. Si pasan frío, es que la usaron mal." }],
    "raquel-adios": [{ who: "raquel", text: "Que Dios los acompañe. Y abrígala bien a ella." }],

    // El burro.
    burro: [{ who: "narrator", text: "El burro de José. Mastica tranquilo, sin saber lo que le espera." }],
    "burro-espera": [{ who: "narrator", text: "El burro todavía no tiene nada que cargar. Es el burro más feliz de Nazaret." }],
    "burro-terco": [
      { who: "narrator", text: "José acomoda el odre, la comida y la manta sobre el lomo del burro." },
      { who: "player", text: "Listo, amigo. Ahora, un paseíto de prueba hasta la puerta." },
      BURRO_PREGUNTA,
    ],
    "burro-empujar": [
      { who: "player", text: "Vamos… ¡vamos!" },
      { who: "narrator", text: "José empuja con todas sus fuerzas. El burro bosteza." },
      BURRO_PREGUNTA,
    ],
    "burro-por-favor": [
      { who: "player", text: "Nos espera un viaje largo, amigo. ¿Por favor?" },
      { who: "narrator", text: "El burro lo piensa. Y decide que no." },
      BURRO_PREGUNTA,
    ],
    "burro-higo": [
      { who: "narrator", text: "José saca un higo de la bolsa de Noa." },
      { who: "narrator", text: "El burro da un paso. Y otro. Y otro." },
      { who: "maria", text: "Ya ves: al burro se le convence por el estómago." },
      { who: "player", text: "Hasta Belén… Vamos a necesitar muchos higos." },
      { who: "player", text: "Y cuando te canses, María, te subes al burro. La carga la llevo yo." },
      { who: "maria", text: "Trato hecho. Pero los higos se los das tú." },
    ],
    "burro-camino": [{ who: "narrator", text: "El burro avanza con la carga. Cada tanto mira a José, por si sale otro higo." }],

    // El resto del barrio.
    miriam: [{ who: "miriam", text: "¡José! María y yo estábamos en el pozo cuando sonó la trompeta. Casi se me cae el cántaro." }],
    "miriam-provisiones": [{ who: "miriam", text: "¿Belén? Eso es lejísimos. Mis hierbas no aguantarían ni la mitad del camino." }],
    "miriam-adios": [{ who: "miriam", text: "Cuida mucho a María, José. Y tú, María, cuida a José, que se distrae." }],
    hana: [{ who: "hana", text: "Pinta anda muy tranquila hoy. Sospechoso." }],
    "hana-huevos": [
      { who: "hana", text: "¿Provisiones? Te daría huevos, pero Pinta está en huelga desde que la castigaron." },
      { who: "hana", text: "Le debo una docena a María desde hace meses. Algún día se la pago." },
    ],
    "hana-adios": [{ who: "hana", text: "¡Cuídense! Pinta les dice adiós. Bueno, dice «cloc», pero es lo mismo." }],
    pinta: [{ who: "narrator", text: "Pinta, la gallina de Hana. Por una vez, quieta." }],
    esdras: [{ who: "esdras", text: "¡José! ¿Y mi yugo? Sin apuro. Bueno, con un poquito de apuro." }],
    "esdras-censo": [
      { who: "esdras", text: "¿A Belén?" },
      { who: "esdras", text: "Yo me salvo: mi familia es de aquí de toda la vida." },
      { who: "player", text: "Y yo que te iba a pedir que nos acompañaras." },
      { who: "esdras", text: "Los acompaño… hasta la salida del pueblo." },
    ],
    "esdras-adios": [
      { who: "player", text: "Tu yugo quedó casi listo. Lo termino a la vuelta." },
      { who: "esdras", text: "Ve tranquilo. Mis bueyes esperan. Bueno, ellos no tanto, pero yo sí." },
    ],
    jonatan: [{ who: "jonatan", text: "¿Viste la espada del soldado? ¡Era así de grande!" }],
    "jonatan-adios": [{ who: "jonatan", text: "¿Me traes algo de Belén? Una piedra. Una piedra de Belén, nada más." }],

    // La última noche.
    "esa-noche": [{ who: "narrator", text: "Esa noche, la última en Nazaret, José no puede dormir y sale a mirar las estrellas." }],
    "pueblo-duerme": [{ who: "narrator", text: "Nazaret duerme. Solo se oye al burro, que ronca en su corral." }],
    estrellas: [
      { who: "maria-noche", text: "¿Tú tampoco tienes sueño?" },
      { who: "player", text: "Pensaba en el sueño. El ángel me llamó «José, hijo de David»." },
      { who: "maria-noche", text: "Y hoy un emperador que ni sabe tu nombre te manda a la ciudad de David." },
      { who: "maria-noche", text: "Lo dijo el profeta Miqueas: «Pero tú, oh Belén Efrata, eres solo una pequeña aldea entre todo el pueblo de Judá»." },
      { who: "player", text: "Y de esa aldea iba a salir un gobernante para Israel." },
      { who: "maria-noche", text: "Roma cree que está contando gente. Y Dios está acomodando el camino." },
      { who: "maria-noche", text: "Mañana, a Belén. Ahora, a dormir: el burro ya nos lleva ventaja." },
    ],
    amanecer: [{ who: "narrator", text: "Al amanecer, todo está listo para el viaje." }],
    listos: [
      { who: "player", text: "María, el burro, el agua, la comida, la manta… ¿Falta algo?" },
      { who: "maria", text: "Despedirnos. Y salir por el camino de Judea." },
    ],
    salida: [
      { who: "narrator", text: "José, María y el burro dejan Nazaret por el camino de Judea, rumbo a Belén." },
      { who: "narrator", text: "La historia continúa en el capítulo 6: El camino." },
    ],
  },

  ending: {
    verse:
      "Como José era descendiente del rey David, tuvo que ir a Belén de Judea, el antiguo hogar de David. Viajó hacia allí desde la aldea de Nazaret de Galilea.",
    reference: "Lucas 2:4",
    reflection:
      "José y María no eligieron ese viaje, pero Dios estaba en el camino. ¿Qué cambio que no elegiste podría ser parte de lo que Dios está haciendo en tu vida?",
  },
};

export default chapter;
