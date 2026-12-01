import type { Chapter } from "@/game/novena/types";

const chapter: Chapter = {
  map: {
    lighting: "day",
    rows: [
      "####################",
      "#______#...........#",
      "#______#...........#",
      "#______............#",
      "#______#...........#",
      "#______#....T......#",
      "#______#...........#",
      "#______#...b.......#",
      "#______#,,,,,,,,...#",
      "####################",
    ],
  },

  player: { name: "María", color: 0xb5487a, at: [3, 5] },

  actors: [
    {
      id: "gabriel",
      name: "Gabriel",
      at: [14, 4],
      color: 0xfffbe8,
      hidden: true,
      floating: true,
      talk: { mensaje: "anuncio", respuesta: "respuesta", default: "despedida" },
    },
  ],

  steps: [
    { id: "intro", goal: { type: "auto" }, onStart: [{ type: "say", dialog: "intro" }] },
    {
      id: "patio",
      objective: "Acércate al patio",
      hint: "Cruza el umbral abierto al lado derecho de la casa.",
      goal: { type: "reach", zone: { x: 10, y: 3, w: 5, h: 3 } },
      onDone: [
        { type: "pan", to: [14, 4], ms: 900 },
        { type: "lighting", mode: "glory" },
        { type: "flash" },
        { type: "show", actor: "gabriel" },
      ],
    },
    {
      id: "mensaje",
      objective: "Escucha el mensaje de Gabriel",
      hint: "Gabriel está en el patio.",
      goal: { type: "talk", actor: "gabriel" },
    },
    {
      id: "respuesta",
      objective: "Vuelve a hablar con Gabriel",
      hint: "Se quedó en el patio contigo.",
      goal: { type: "talk", actor: "gabriel" },
      onDone: [
        { type: "hide", actor: "gabriel" },
        { type: "lighting", mode: "day" },
        { type: "say", dialog: "despedida" },
      ],
    },
  ],

  dialogs: {
    intro: [
      { who: "narrator", text: "Nazaret. Dentro de la casa de María, la mañana transcurre tranquila." },
      { who: "narrator", text: "Un patio pequeño se abre al otro lado del umbral." },
    ],
    anuncio: [
      { who: "gabriel", text: "¡Saludos, mujer favorecida! ¡El Señor está contigo!" },
      { who: "narrator", text: "María se sorprende al escuchar el saludo." },
      {
        who: "gabriel",
        text: "No tengas miedo, María —le dijo el ángel—, ¡porque has hallado el favor de Dios! Concebirás y darás a luz un hijo, y le pondrás por nombre Jesús. Él será muy grande y lo llamarán Hijo del Altísimo. El Señor Dios le dará el trono de su antepasado David. Y reinará sobre Israel para siempre; ¡su reino no tendrá fin!",
      },
    ],
    respuesta: [
      { who: "player", text: "¿Pero cómo podrá suceder esto? Soy virgen." },
      {
        who: "gabriel",
        text: "El Espíritu Santo vendrá sobre ti, y el poder del Altísimo te cubrirá con su sombra. Por lo tanto, el bebé que nacerá será santo y será llamado Hijo de Dios. Además, tu parienta Elisabet, ¡quedó embarazada en su vejez! Antes la gente decía que ella era estéril, pero ha concebido un hijo y ya está en su sexto mes de embarazo. Pues la palabra de Dios nunca dejará de cumplirse.",
      },
      { who: "player", text: "Soy la sierva del Señor. Que se cumpla todo lo que has dicho acerca de mí." },
    ],
    despedida: [
      { who: "narrator", text: "La visita termina. María queda a solas con las palabras que acaba de escuchar." },
    ],
  },

  ending: {
    verse: "Soy la sierva del Señor. Que se cumpla todo lo que has dicho acerca de mí.",
    reference: "Lucas 1:38",
    reflection: "¿Qué te ayudaría a responder con confianza cuando algo inesperado cambia tus planes?",
  },
};

export default chapter;
