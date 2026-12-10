import type { Action, Chapter } from "@/game/novena/types";

// Capítulo 2 · La Anunciación (Lucas 1:26-38).
// Un día normal en el barrio de María: tres vecinas le piden ayuda, una a la vez (el agua de Miriam,
// las granadas de Noa y la gallina de Hana). De vuelta en casa, la visita Gabriel.
//
// Las palabras de Gabriel y de María son de la Nueva Traducción Viviente (NTV).
// Fuente: NTV, Lucas 1:26-38, Bible Gateway, revisada el 30 de noviembre de 2026.
// https://www.biblegateway.com/passage/?search=Lucas%201%3A26-38&version=NTV

/**
 * Una de las granadas que rodaron: oculta hasta que Noa pide ayuda. Al tocarla se recoge: marca su
 * bandera (y la de llevar granadas) y desaparece.
 */
const pickGranada = (n: number): Action[] => [{ type: "hide", actor: `granada${n}` }];
const granada = (n: number, at: [number, number]) => ({
  id: `granada${n}`,
  name: "Granada",
  kind: "object" as const,
  map: "barrio",
  at,
  color: 0xb3263a,
  hidden: true,
  talk: [{ dialog: `granada-${n}`, set: [`granada-${n}`, "tiene-granadas"], do: pickGranada(n) }],
});

/** Pasos en los que María todavía está ayudando a otra vecina (ver los casos «ocupada»). */
const BEFORE_NOA = ["intro", "miriam", "pozo", "agua"];
const BEFORE_HANA = [...BEFORE_NOA, "noa", "granadas", "entregar"];

const chapter: Chapter = {
  // La casa de María. El fogón (`*`) está en la esquina; la puerta da al barrio.
  map: {
    lighting: "day",
    rows: [
      "############",
      "#*_________#",
      "#__________#",
      "#__________#",
      "#__________#",
      "#__________#",
      "#__________#",
      "#####d######",
    ],
    exits: [{ at: [5, 7], to: "barrio", arrive: [5, 5] }],

    art: "cap02-casa-maria",
  },

  maps: {
    // El barrio. Arriba a la izquierda, la casa de María; al centro, la plaza con el pozo; arriba a la
    // derecha, la casa de Hana; abajo, las casas de Noa y de Miriam, con el huerto de Miriam en medio.
    // La calle sale al este, hacia Judea.
    barrio: {
      lighting: "day",
      rows: [
        "##############################",
        "#########............#########",
        "#########.T........b.#########",
        "#########............#########",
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
      exits: [{ at: [5, 4], to: "main", arrive: [5, 6] }],

      art: "cap02-nazaret",
    },
  },

  player: { name: "María", color: 0xb5487a, at: [6, 4] },

  actors: [
    // ── En la casa ──
    { id: "telar", name: "Telar", kind: "object", at: [9, 1], color: 0x8a6a45, talk: [{ dialog: "telar" }] },
    { id: "tinaja1", name: "Tinaja", kind: "object", at: [10, 1], color: 0xb07a4f },
    { id: "tinaja2", name: "Tinaja", kind: "object", at: [10, 2], color: 0xa06c44 },
    { id: "mesa", name: "Mesa", kind: "object", at: [3, 3], color: 0x7a5230 },
    { id: "cesto", name: "Cesto", kind: "object", at: [2, 6], color: 0xc9a25a },
    { id: "gabriel", name: "Gabriel", at: [7, 3], color: 0xfffbe8, hidden: true, floating: true },

    // ── Las vecinas ──
    {
      id: "miriam",
      name: "Miriam",
      map: "barrio",
      at: [19, 14],
      color: 0x9970a1,
      talk: [
        { when: { step: "miriam" }, dialog: "miriam-pide" },
        { when: { step: "pozo" }, dialog: "miriam-espera" },
        { when: { step: "agua" }, dialog: "miriam-recibe", unset: "tiene-agua" },
        { when: { step: "viaje" }, dialog: "miriam-viaje" },
        { dialog: "miriam-gracias" },
      ],
    },
    {
      id: "noa",
      name: "Noa",
      map: "barrio",
      at: [7, 12],
      color: 0x5c8b65,
      talk: [
        { when: { step: "noa" }, dialog: "noa-pide" },
        { when: { step: "granadas" }, dialog: "noa-espera" },
        { when: { step: "entregar" }, dialog: "noa-recibe", unset: "tiene-granadas" },
        { when: { step: BEFORE_NOA }, dialog: "noa-ocupada" },
        { when: { step: "viaje" }, dialog: "noa-viaje" },
        { dialog: "noa-gracias" },
      ],
    },
    {
      id: "hana",
      name: "Hana",
      map: "barrio",
      at: [22, 6],
      color: 0xb0603a,
      // Barre su patio: se mueve un poco, sin alejarse.
      wander: 1,
      talk: [
        { when: { step: "hana" }, dialog: "hana-pide" },
        { when: { step: "gallina" }, dialog: "hana-espera" },
        { when: { step: "devolver" }, dialog: "hana-recibe", unset: "tiene-gallina" },
        { when: { step: BEFORE_HANA }, dialog: "hana-ocupada" },
        { when: { step: "viaje" }, dialog: "hana-viaje" },
        { dialog: "hana-gracias" },
      ],
    },
    // Pinta, la gallina de Hana: anda suelta en el campo de arriba de la plaza y, en su paso, huye hasta
    // cansarse. Ahí tiene árboles y la plaza para dar vueltas, sin rincones donde quedar atrapada enseguida.
    {
      id: "pinta",
      name: "Pinta",
      kind: "animal",
      map: "barrio",
      at: [14, 3],
      color: 0xd9c9a8,
      wander: 2,
      flee: { when: { step: "gallina" }, radius: 4, tireMs: 15_000 },
      talk: [
        { when: { step: "gallina" }, dialog: "atrapa-gallina", set: "tiene-gallina", do: [{ type: "hide", actor: "pinta" }] },
        { dialog: "pinta-cloc" },
      ],
    },
    granada(1, [11, 7]),
    granada(2, [14, 16]),
    granada(3, [24, 7]),
    granada(4, [4, 17]),
    { id: "pozo", name: "Pozo", kind: "object", map: "barrio", at: [15, 7], color: 0x7596a3, talk: [
      { when: { step: "pozo" }, dialog: "saca-agua", set: "tiene-agua" },
      { when: { flags: ["tiene-agua"] }, dialog: "pozo-lleno" },
      { dialog: "pozo" },
    ] },

    // ── El barrio, con vida ──
    // La abuela Raquel va de su casa a la plaza, a conversar con Esdras, y pasa a mirar el huerto.
    {
      id: "raquel",
      name: "Abuela Raquel",
      map: "barrio",
      at: [8, 12],
      color: 0x6f5a8a,
      routine: [
        { at: [14, 6], wait: 7000, chat: true },
        { at: [15, 12], wait: 2500 },
        { at: [8, 12], wait: 4000 },
      ],
      talk: { viaje: "raquel-viaje", default: "raquel" },
    },
    {
      id: "esdras",
      name: "Esdras",
      map: "barrio",
      at: [16, 3],
      color: 0x4f6f8f,
      routine: [
        { at: [14, 5], wait: 7000, chat: true },
        { at: [23, 5], wait: 3000 },
        { at: [27, 12], wait: 2500 },
      ],
      talk: { viaje: "esdras-viaje", default: "esdras" },
    },
    // Jonatán corre alrededor de la plaza.
    {
      id: "jonatan",
      name: "Jonatán",
      map: "barrio",
      at: [12, 9],
      color: 0xc77d3a,
      pace: 200,
      routine: [
        { at: [12, 5], wait: 300 },
        { at: [19, 5], wait: 300 },
        { at: [19, 9], wait: 300 },
        { at: [12, 9], wait: 1500 },
      ],
      talk: [{ when: { step: "gallina" }, dialog: "jonatan-gallina" }, { when: { step: "viaje" }, dialog: "jonatan-viaje" }, { dialog: "jonatan" }],
    },
    { id: "gallina1", name: "Gallina", kind: "animal", map: "barrio", at: [21, 8], color: 0xf1ece0, wander: 2 },
    { id: "gallina2", name: "Gallina", kind: "animal", map: "barrio", at: [27, 5], color: 0xa8743f, wander: 2 },
    { id: "cabra", name: "Cabra", kind: "animal", map: "barrio", at: [10, 13], color: 0x8b7d6b, wander: 2, pace: 300 },
  ],

  items: [
    { flag: "tiene-agua", name: "Cántaro con agua", color: 0x7596a3, hint: "Agua del pozo para las hierbas de Miriam." },
    { flag: "tiene-granadas", name: "Granadas de Noa", color: 0xb3263a, hint: "Eran cuatro. Noa las está esperando." },
    { flag: "tiene-gallina", name: "Pinta", color: 0xd9c9a8, hint: "La gallina de Hana. No la sueltes." },
  ],

  steps: [
    { id: "intro", goal: { type: "auto" }, onStart: [{ type: "say", dialog: "intro" }] },
    {
      id: "miriam",
      objective: "Ve a ver a Miriam, junto a su huerto",
      hint: {
        main: "Sal por la puerta de abajo. El huerto de Miriam está al sur de la calle, cerca de su casa.",
        barrio: "El huerto de Miriam está al sur de la calle, cerca de su casa.",
      },
      goal: { type: "talk", actor: "miriam" },
    },
    {
      id: "pozo",
      objective: "Saca agua del pozo de la plaza",
      hint: "La plaza de piedra está al centro del barrio, arriba de la calle. El pozo está en medio.",
      goal: { type: "talk", actor: "pozo" },
    },
    {
      id: "agua",
      objective: "Llévale el agua a Miriam",
      hint: "Miriam sigue junto a su huerto, al sur de la calle.",
      goal: { type: "talk", actor: "miriam" },
    },
    {
      id: "noa",
      objective: "Ve a ver qué le pasa a Noa",
      hint: "Noa está frente a su casa, al suroeste del barrio, bajando de la calle.",
      goal: { type: "talk", actor: "noa" },
      onDone: [{ type: "show", actor: ["granada1", "granada2", "granada3", "granada4"] }],
    },
    {
      id: "granadas",
      objective: "Recoge las granadas de Noa ({n}/{total})",
      hint: "Rodaron por todo el barrio: busca cerca de la plaza, en el huerto de Miriam, en el patio de Hana y detrás de la casa de Noa.",
      goal: { type: "flags", all: ["granada-1", "granada-2", "granada-3", "granada-4"] },
    },
    {
      id: "entregar",
      objective: "Llévale las granadas a Noa",
      hint: "Noa espera frente a su casa, al suroeste.",
      goal: { type: "talk", actor: "noa" },
    },
    {
      id: "hana",
      objective: "Ve a ver a Hana",
      hint: "Hana está en el patio de su casa, arriba a la derecha del barrio.",
      goal: { type: "talk", actor: "hana" },
    },
    {
      id: "gallina",
      objective: "Atrapa a Pinta, la gallina de Hana",
      hint: "Pinta anda suelta en el campo de arriba de la plaza. Corre más que tú, pero se cansa: síguela sin parar y, cuando ya no pueda más, atrápala.",
      goal: { type: "talk", actor: "pinta" },
    },
    {
      id: "devolver",
      objective: "Devuélvele la gallina a Hana",
      hint: "Hana sigue en su patio, arriba a la derecha.",
      goal: { type: "talk", actor: "hana" },
    },
    {
      id: "casa",
      objective: "Vuelve a casa",
      hint: "Tu casa está arriba a la izquierda del barrio. Se entra por la puerta que da al patio.",
      goal: { type: "reach", zone: { x: 1, y: 1, w: 10, h: 6 } },
      // Gabriel llega y habla solo. Después, un salto de tiempo: a oscuras, «pocos días después», y
      // María aparece afuera, lista para el viaje.
      onDone: [
        { type: "say", dialog: "regreso" },
        { type: "wait", ms: 400 },
        { type: "lighting", mode: "glory" },
        { type: "zoom", to: 1.4, ms: 1200 },
        { type: "flash" },
        { type: "show", actor: "gabriel" },
        { type: "wait", ms: 600 },
        { type: "say", dialog: "anuncio" },
        { type: "hide", actor: "gabriel" },
        { type: "lighting", mode: "day" },
        { type: "zoom", to: 1, ms: 900 },
        { type: "say", dialog: "despedida" },
        { type: "fade", mode: "out", ms: 900 },
        { type: "say", dialog: "dias-despues" },
        { type: "travel", map: "barrio", at: [5, 5] },
        { type: "fade", mode: "in", ms: 900 },
        { type: "say", dialog: "lista" },
      ],
    },
    {
      id: "viaje",
      objective: "Sal del barrio por el camino del este",
      hint: "La calle de tierra cruza el barrio y sale por el borde derecho.",
      goal: { type: "reach", map: "barrio", zone: { x: 29, y: 10, w: 1, h: 2 } },
      onDone: [{ type: "say", dialog: "salida" }],
    },
  ],

  dialogs: {
    intro: [
      { who: "narrator", text: "Nazaret. El sol apenas asoma y el barrio ya está despierto." },
      { who: "player", text: "Hoy no hay mucho que hacer. Un día tranquilo, por fin." },
      { who: "miriam", text: "¡Maríaaa! ¿Estás despierta?" },
      { who: "player", text: "Esa es Miriam. Ya veo lo tranquilo que va a ser el día." },
    ],
    telar: [{ who: "narrator", text: "El telar de María. La tela avanza despacio, pero avanza." }],

    // Miriam: el agua.
    "miriam-pide": [
      { who: "miriam", text: "¡María! Se me rompió el asa del cántaro, justo hoy que mis hierbas se están secando." },
      { who: "player", text: "¿Quieres que te traiga agua del pozo?" },
      { who: "miriam", text: "No es que te lo esté pidiendo. Pero si fueras para allá…" },
      { who: "player", text: "Voy para allá." },
      { who: "miriam", text: "¡Qué casualidad! Gracias, María." },
    ],
    "miriam-espera": [{ who: "miriam", text: "El pozo está en la plaza. Mis hierbas te esperan. Y yo también." }],
    "saca-agua": [
      { who: "narrator", text: "María baja el balde por la cuerda y lo sube lleno de agua fresca." },
      { who: "player", text: "Pesa más de lo que pensaba. Ánimo, brazos." },
    ],
    "pozo-lleno": [{ who: "narrator", text: "El cántaro ya está lleno. Mejor no derramarlo en el camino." }],
    pozo: [{ who: "narrator", text: "El pozo del barrio. Aquí se saca agua… y todas las noticias del día." }],
    "miriam-recibe": [
      { who: "miriam", text: "¡Agua! Mis hierbas y yo te lo agradecemos." },
      { who: "player", text: "¿Ellas también?" },
      { who: "miriam", text: "No hablan, pero se les nota." },
      { who: "miriam", text: "Oye, ¿escuchaste ese grito? Creo que fue Noa. Algo de unas granadas…" },
    ],
    "miriam-gracias": [{ who: "miriam", text: "Mis hierbas ya se ven más contentas. Gracias otra vez, María." }],

    // Noa: las granadas.
    "noa-ocupada": [
      { who: "noa", text: "¡María! ¿Tienes un momento?" },
      { who: "player", text: "Ahora estoy con un encargo. ¡Termino y vengo a ayudarte!" },
      { who: "noa", text: "Te espero. Yo y mis granadas. Bueno, las que me quedan." },
    ],
    "noa-pide": [
      { who: "noa", text: "¡María! Se me volcó la cesta y las granadas rodaron por todo el barrio." },
      { who: "player", text: "¿Por todo el barrio?" },
      { who: "noa", text: "Una se fue hacia la plaza. Otra se metió al huerto de Miriam. Las otras dos… ni idea." },
      { who: "noa", text: "Juraría que una iba más rápido que yo." },
      { who: "player", text: "Voy a buscarlas antes de que lleguen a Jerusalén." },
    ],
    "noa-espera": [{ who: "noa", text: "¿Encontraste alguna? Cuenta bien: eran cuatro." }],
    "granada-1": [{ who: "narrator", text: "Una granada, escondida junto al arbusto. Astuta, pero no tanto." }],
    "granada-2": [{ who: "narrator", text: "Una granada entre las hierbas de Miriam. Mejor que Miriam no se entere." }],
    "granada-3": [{ who: "narrator", text: "Una granada en el patio de Hana. Llegó lejos, para ser una fruta." }],
    "granada-4": [{ who: "narrator", text: "Una granada detrás de la casa de Noa. Casi ni salió de casa." }],
    "noa-recibe": [
      { who: "noa", text: "¡Las cuatro! Ni una menos. Eres mi heroína, María." },
      { who: "player", text: "Para la próxima, ¿una cesta con tapa?" },
      { who: "noa", text: "Buena idea. Oye, ¿has visto a Hana? Anda persiguiendo a su gallina desde temprano." },
    ],
    "noa-gracias": [{ who: "noa", text: "Las granadas ya no se escapan. Las tengo vigiladas." }],

    // Hana: la gallina.
    "hana-ocupada": [
      { who: "hana", text: "María, ¿no habrás visto a… olvídalo, se te ve ocupada." },
      { who: "player", text: "Termino un encargo y vengo. ¡Lo prometo!" },
    ],
    "hana-pide": [
      { who: "hana", text: "¡María! Pinta se escapó otra vez. La vi corriendo por el campo, arriba de la plaza." },
      { who: "hana", text: "Es la gallina más rápida de Nazaret." },
      { who: "player", text: "¿Más rápida que tú?" },
      { who: "hana", text: "Más rápida que todos. Pero se cansa pronto: si la sigues sin parar, al final se deja atrapar." },
      { who: "player", text: "A correr detrás de una gallina, entonces. Qué día tan tranquilo." },
    ],
    "hana-espera": [{ who: "hana", text: "¡No la dejes descansar! Bueno, solo cuando ya la tengas." }],
    "pinta-cloc": [{ who: "narrator", text: "Pinta te mira de reojo. «¡Cloc!»" }],
    "atrapa-gallina": [
      { who: "narrator", text: "Pinta ya no puede más. María la toma en brazos." },
      { who: "player", text: "Te tengo. Y no, no me mires así." },
    ],
    "hana-recibe": [
      { who: "hana", text: "¡Pinta! Ven acá, aventurera." },
      { who: "hana", text: "Gracias, María. Te debo una docena de huevos. Bueno, los que ponga." },
      { who: "player", text: "Con eso me conformo. Ahora sí, a casa. Necesito sentarme un rato." },
    ],
    "hana-gracias": [{ who: "hana", text: "Pinta está castigada: no sale del patio en toda la semana." }],

    // El resto del barrio.
    raquel: [{ who: "raquel", text: "Buenos días, María. ¿Ya te enteraste de lo último? Yo tampoco: por eso voy a la plaza." }],
    // María y José están comprometidos para casarse (Lc 1:27): todavía no viven juntos.
    esdras: [
      { who: "esdras", text: "¡Buenos días, María! Voy al taller de José. ¿Le llevo algún recado a tu prometido?" },
      { who: "player", text: "Dile que buenos días. Y que no trabaje tanto." },
      { who: "esdras", text: "¿Nada más? Ese muchacho se pasa el día hablando de la boda." },
      { who: "player", text: "Entonces dile que yo también." },
    ],
    jonatan: [{ who: "jonatan", text: "¿Jugamos a las carreras? ¿No? Bueno, le gano a la plaza." }],
    "jonatan-gallina": [{ who: "jonatan", text: "¡Vamos, María! ¡Esa gallina te está ganando!" }],

    // Gabriel.
    regreso: [
      { who: "narrator", text: "De vuelta en casa, María por fin se sienta." },
      { who: "player", text: "Agua, granadas, una gallina… Ahora sí, un día tranquilo." },
    ],
    anuncio: [
      { who: "gabriel", text: "¡Saludos, mujer favorecida! ¡El Señor está contigo!" },
      { who: "narrator", text: "María se sorprende al escuchar el saludo." },
      { who: "gabriel", text: "No tengas miedo, María, ¡porque has hallado el favor de Dios!" },
      { who: "gabriel", text: "Concebirás y darás a luz un hijo, y le pondrás por nombre Jesús." },
      { who: "gabriel", text: "Él será muy grande y lo llamarán Hijo del Altísimo." },
      { who: "gabriel", text: "El Señor Dios le dará el trono de su antepasado David." },
      { who: "gabriel", text: "Y reinará sobre Israel para siempre; ¡su reino no tendrá fin!" },
      { who: "player", text: "¿Pero cómo podrá suceder esto? Soy virgen." },
      { who: "gabriel", text: "El Espíritu Santo vendrá sobre ti, y el poder del Altísimo te cubrirá con su sombra." },
      { who: "gabriel", text: "Por lo tanto, el bebé que nacerá será santo y será llamado Hijo de Dios." },
      { who: "gabriel", text: "Además, tu parienta Elisabet, ¡quedó embarazada en su vejez!" },
      { who: "gabriel", text: "Antes la gente decía que ella era estéril, pero ha concebido un hijo y ya está en su sexto mes de embarazo." },
      { who: "gabriel", text: "Pues la palabra de Dios nunca dejará de cumplirse." },
      { who: "player", text: "Soy la sierva del Señor. Que se cumpla todo lo que has dicho acerca de mí." },
    ],
    despedida: [
      { who: "narrator", text: "Gabriel se va. La casa vuelve a estar como siempre… pero María ya no es la misma." },
      { who: "player", text: "Elisabet, en su sexto mes… Tengo que ir a verla." },
    ],
    "dias-despues": [{ who: "narrator", text: "Pocos días después…" }],
    lista: [
      { who: "narrator", text: "María sale temprano, con sus cosas listas para el viaje a las montañas de Judea." },
      { who: "player", text: "Todo listo. Elisabet, allá voy." },
    ],

    // El viaje.
    "miriam-viaje": [{ who: "miriam", text: "¿De viaje? Cuídate mucho. Mis hierbas y yo te vamos a extrañar." }],
    "noa-viaje": [{ who: "noa", text: "¡Buen viaje! Te guardo la granada más bonita. Bueno, la menos golpeada." }],
    "hana-viaje": [{ who: "hana", text: "Pinta te va a extrañar. Bueno, Pinta no. Pero yo sí." }],
    "raquel-viaje": [{ who: "raquel", text: "Saluda a tu parienta de mi parte. Y abrígate, que en las montañas hace frío." }],
    "esdras-viaje": [
      { who: "esdras", text: "¿De viaje, María? ¿Y qué le digo a José cuando pregunte por ti? Porque va a preguntar." },
      { who: "player", text: "Que fui a ver a mi parienta Elisabet. Y que lo veré a la vuelta." },
      { who: "esdras", text: "Se lo digo. Aunque ya sé lo que va a contestar: que te cuides mucho." },
    ],
    "jonatan-viaje": [{ who: "jonatan", text: "¿Puedo ir? ¿No? Bueno, me quedo cuidando a Pinta." }],
    salida: [
      { who: "narrator", text: "María deja atrás el barrio, rumbo a las montañas de Judea." },
      { who: "narrator", text: "La historia continúa en el capítulo 3: La Visitación." },
    ],
  },

  ending: {
    verse: "Soy la sierva del Señor. Que se cumpla todo lo que has dicho acerca de mí.",
    reference: "Lucas 1:38",
    reflection: "¿Qué te ayudaría a confiar cuando algo inesperado cambia tus planes?",
  },
};

export default chapter;
