import type { Chapter } from "@/game/novena/types";

// Fuente: NTV, Lucas 1:26-38, Bible Gateway, revisada el 30 de noviembre de 2026.
// https://www.biblegateway.com/passage/?search=Lucas%201%3A26-38&version=NTV
const chapter: Chapter = {
  map: {
    lighting: "day",
    rows: [
      "##########################",
      "#______#.................#",
      "#______#..T..............#",
      "#______#..............T..#",
      "#______#.......b.........#",
      "#______,,,,,,,,,,,,......#",
      "#______#.................#",
      "#______#...T.............#",
      "#______#.................#",
      "#______#.............b...#",
      "##########################",
    ],
  },

  player: { name: "María", color: 0xb5487a, at: [3, 5] },

  actors: [
    {
      id: "pozo",
      name: "Pozo",
      kind: "object",
      at: [18, 5],
      color: 0x7596a3,
      talk: [
        { when: { not: ["tiene-agua", "agua-miriam"] }, dialog: "llena-cantaro", set: "tiene-agua" },
        { dialog: "pozo-otra-vez" },
      ],
    },
    {
      id: "hana",
      name: "Hana",
      at: [11, 2],
      color: 0xb0603a,
      talk: [
        { when: { not: ["saludo-hana"] }, dialog: "hana", set: "saludo-hana" },
        { dialog: "hana-otra-vez" },
      ],
    },
    {
      id: "noa",
      name: "Noa",
      at: [14, 8],
      color: 0x5c8b65,
      talk: [
        { when: { not: ["ayuda-noa"] }, dialog: "noa", set: "ayuda-noa" },
        { dialog: "noa-otra-vez" },
      ],
    },
    {
      id: "miriam",
      name: "Miriam",
      at: [22, 7],
      color: 0x9970a1,
      talk: [
        { when: { flags: ["tiene-agua"], not: ["agua-miriam"] }, dialog: "miriam-agua", set: "agua-miriam", unset: "tiene-agua" },
        { when: { not: ["agua-miriam"] }, dialog: "miriam-sin-agua" },
        { dialog: "miriam-otra-vez" },
      ],
    },
    {
      id: "gabriel",
      name: "Gabriel",
      at: [13, 6],
      color: 0xfffbe8,
      hidden: true,
      floating: true,
      talk: { mensaje: "anuncio", default: "despedida" },
    },
  ],

  items: [{ flag: "tiene-agua", name: "Cántaro con agua", color: 0x7596a3, hint: "Llevas agua para Miriam." }],

  steps: [
    { id: "intro", goal: { type: "auto" }, onStart: [{ type: "say", dialog: "intro" }] },
    {
      id: "agua",
      objective: "Llena el cántaro en el pozo",
      hint: "El pozo está al otro lado del patio, junto al camino.",
      goal: { type: "talk", actor: "pozo" },
    },
    {
      id: "vecinos",
      objective: "Saluda y ayuda a tus vecinos ({n}/{total})",
      hint: "Hana y Noa están entre la casa y el pozo: Hana arriba del camino y Noa abajo. Miriam está al este del pozo.",
      goal: { type: "flags", all: ["saludo-hana", "ayuda-noa", "agua-miriam"] },
    },
    {
      id: "casa",
      objective: "Vuelve a casa",
      hint: "Regresa por la abertura del muro, al oeste del patio.",
      goal: { type: "reach", zone: { x: 2, y: 4, w: 3, h: 3 } },
      onDone: [
        { type: "say", dialog: "regreso" },
        { type: "lighting", mode: "glory" },
        // Gabriel aparece cerca del umbral, así la cámara ve la aparición y el camino hasta la puerta.
        { type: "pan", to: [11, 5], ms: 700 },
        { type: "flash" },
        { type: "show", actor: "gabriel" },
        { type: "move", actor: "gabriel", to: [8, 5], ms: 220 },
        { type: "follow" },
      ],
    },
    {
      id: "mensaje",
      objective: "Escucha a Gabriel",
      hint: "Gabriel llegó al umbral de la casa.",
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
      { who: "narrator", text: "Nazaret despierta. María ya piensa en el agua, el pan y todo lo que quiere resolver antes del calor." },
      { who: "player", text: "Primero el pozo. Después puedo ayudar a Noa con su cesta." },
      { who: "narrator", text: "El cántaro vacío espera junto a la puerta." },
      { who: "narrator", text: "El patio conecta la casa con el camino al pozo." },
    ],
    "llena-cantaro": [
      { who: "narrator", text: "María baja el cántaro vacío por la cuerda." },
      { who: "narrator", text: "La cuerda cruje al subirlo, lleno de agua fresca." },
      { who: "player", text: "Listo. Ahora puedo llevarle un poco a Miriam." },
    ],
    "pozo-otra-vez": [{ who: "narrator", text: "El cántaro ya está lleno. Mejor no derramarlo en el camino." }],
    hana: [
      { who: "hana", text: "María, ¿vas al pozo? Después de barrer, el polvo siempre encuentra el camino de vuelta." },
      { who: "player", text: "Y yo creía que barrer era la parte rápida." },
      { who: "hana", text: "Yo también, hasta que conocí el viento de Nazaret." },
      { who: "player", text: "Si encuentro al viento, le pediré que devuelva la escoba." },
    ],
    "hana-otra-vez": [{ who: "hana", text: "Gracias por saludar, María. Voy a ganarle al polvo esta vez." }],
    noa: [
      { who: "noa", text: "¡María! ¿Me ayudas con esta cesta? Las granadas no quieren quedarse quietas." },
      { who: "player", text: "¿Cómo se escapa una granada?" },
      { who: "noa", text: "Mira: ruedan justo cuando termino de acomodarlas." },
      { who: "player", text: "La atrapo. Ahora sí, cesta derecha y granadas quietas." },
      { who: "noa", text: "¡Gracias! Así llegarán al mercado sin escaparse por el camino." },
    ],
    "noa-otra-vez": [{ who: "noa", text: "La cesta sigue derecha. Las granadas, por ahora, también." }],
    "miriam-agua": [
      { who: "miriam", text: "Qué bueno verte, María. Se rompió el asa de mi cántaro." },
      { who: "player", text: "Traje agua del pozo. Toma un poco." },
      { who: "miriam", text: "Gracias. Ya puedo regar mis hierbas sin volver al pozo." },
      { who: "player", text: "Yo regreso a casa antes de que el camino se caliente." },
      { who: "miriam", text: "Que llegues pronto. El sol ya está subiendo." },
    ],
    "miriam-sin-agua": [{ who: "miriam", text: "Se me rompió el asa del cántaro. ¿Vas al pozo?" }],
    "miriam-otra-vez": [{ who: "miriam", text: "Gracias por el agua, María. Mis hierbas ya no tienen sed." }],
    regreso: [
      { who: "narrator", text: "De vuelta en casa, María deja las cosas en su sitio." },
      { who: "player", text: "Por fin un momento para respirar." },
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
      { who: "narrator", text: "La visita termina. María se queda pensando en todo lo que acaba de escuchar." },
      { who: "narrator", text: "Sabe que pronto tendrá que viajar a las montañas para visitar a Elisabet." },
    ],
  },

  ending: {
    verse: "Soy la sierva del Señor. Que se cumpla todo lo que has dicho acerca de mí.",
    reference: "Lucas 1:38",
    reflection: "¿Qué te ayudaría a confiar cuando algo inesperado cambia tus planes?",
  },
};

export default chapter;
