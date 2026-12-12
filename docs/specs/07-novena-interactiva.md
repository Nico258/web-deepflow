# 07 · Novena interactiva: «Camino a Belén»

Un juego en pixel art, con vista desde arriba, que acompaña la Novena de Aguinaldos (16 al 24 de diciembre). **No reemplaza la novena ni incluye sus oraciones**: es un complemento que ayuda a entender y ver de otra manera la historia que se reza esos días. Cada quien juega solo, desde su celular, durante las vacaciones del grupo.

«Camino a Belén» es un nombre provisional.

Código: página en `src/app/novena/`, motor del juego y validador en `src/game/novena/`, contenido en `src/data/novena/`, interfaz en `src/components/novena/`, guardado en `src/hooks/use-novena-progress.ts` y pruebas en `tests/novena/`. Mapas de Tiled en `public/novena/mapas/` (con sus imágenes en `public/novena/tiles/`), el script que los arma en `scripts/novena-mapas.mjs` y el material de partida para quien diseña en `docs/novena/diseno/`.

## 1. La idea

### Decidido

- **Es un solo juego, no una serie de minijuegos.** Hay un mapa pequeño de Galilea y Judea donde **cada lugar es un capítulo**. En cada capítulo se maneja a un personaje de la historia: se camina, se habla con la gente, se hacen cosas y en algún momento pasa algo especial. Los minijuegos ocurren **dentro del mundo** (reunir ovejas caminando detrás de ellas, cargar el burro), no en una pantalla aparte.
- **Unos 5 minutos por capítulo.**
- **Nada se bloquea.** Todos los capítulos se pueden jugar desde el primer día, antes del 16 incluso, y en cualquier orden. Para guiar sin obligar, **una estrella marca en el mapa el capítulo que sigue** (el primero sin completar).
- **Juegas como el personaje del capítulo**, no con el monigote del reto.
- **Tono juvenil**, con el encanto de un juego: humor ligero en los diálogos, personajes con personalidad, momentos de asombro.
- **Sin oraciones de la novena.** Al cerrar cada capítulo aparece una cita bíblica (NTV, con el mismo aviso del resto del sitio) y una pregunta corta para pensar.
- **Todo se guarda en el dispositivo**, igual que el pasaporte y el reto. No hay cuentas ni servidor. Solo se cuentan, de forma anónima, los capítulos que se empiezan y se terminan (§6, «Métricas anónimas»).
- **Lleva música y efectos de sonido** sacados de packs gratuitos (§5).

### Capítulos

| # | Lugar en el mapa | Juegas como | Historia | Momento jugable | Pasaje |
|---|---|---|---|---|---|
| 1 | Templo de Jerusalén | Zacarías | El ángel le anuncia a Juan; Zacarías queda mudo | Recorrer el templo para ofrecer el incienso. Al salir mudo, hacerse entender con gestos | Lc 1:5-25 |
| 2 | Casa de María, Nazaret | María | La Anunciación | Un día normal (el pozo, los vecinos) que se interrumpe con la visita de Gabriel | Lc 1:26-38 |
| 3 | Montañas de Judea | María | Visitación y nacimiento de Juan | Cruzar el camino de montaña. En casa de Elisabet, escribir «Su nombre es Juan» | Lc 1:39-80 |
| 4 | Taller de José, Nazaret | José | La duda y el sueño | Terminar un encargo de carpintería; después, una secuencia de sueño | Mt 1:18-25 |
| 5 | Plaza de Nazaret | José | El edicto del censo | Escuchar el pregón, conseguir provisiones y cargar el burro | Lc 2:1-4 |
| 6 | El camino | José | El viaje de unos 150 km | Elegir rutas, encontrar agua y acampar de noche | Lc 2:4-5 |
| 7 | Belén | José | No hay lugar | Tocar puertas por el pueblo hasta llegar al establo | Lc 2:6-7 |
| 8 | Campos de pastores | Un pastor joven | Los ángeles anuncian | Reunir el rebaño de noche; aparecen los ángeles | Lc 2:8-15 |
| 9 | El establo | El mismo pastor | Nochebuena | Llegar al pesebre. Escena contemplativa, casi sin «juego» | Lc 2:16-20 |
| ★ | Desde el oriente | Un mago | Los Reyes Magos | Seguir la estrella | Mt 2:1-12 |

El capítulo ★ entra, pero **con prioridad baja y al final**.

Al 9 de diciembre se pueden jugar los capítulos 1, 2, 3, 8 y 9. Faltan del 4 al 7 y el ★.

### Abierto

- El nombre definitivo del juego.
- El nombre del pastor joven de los capítulos 8 y 9 (en el prototipo se llama Eliel).

## 2. Tecnología

### Decidido

- **Phaser 3** (en el prototipo, 3.90) dentro del sitio de Next.js, como una página más (`/novena`). Se descartó Godot porque su exportación web pesa varios MB, ha dado problemas en iPhone y obligaría a aprender otro lenguaje y otra herramienta; Phaser usa TypeScript, pesa alrededor de 1 MB y comparte tipografías, colores y guardado con el sitio.
- **Reparto de responsabilidades:**
  - **Phaser** dibuja el mundo: mapa, personajes, movimiento, ovejas, luz y cámara.
  - **React** dibuja lo que va encima: diálogos, objetivo actual, menú, mapa de capítulos y cierre del capítulo. Así el texto queda nítido, es accesible y se edita como cualquier página.
  - Se comunican por un bus de eventos pequeño (`src/game/novena/bus.ts`).
- **Phaser se carga solo en el navegador** (`import()` dinámico), porque no funciona en el servidor.
- **Carga de un capítulo** (`src/game/novena/preload.ts`):
  - **Se precarga al elegir el capítulo en el mapa** (o al pasar sobre «Jugar»): el motor (Phaser, unos 300 KB comprimidos, una sola vez para todos los capítulos), el guion, sus mapas de Tiled y, con prioridad baja, las imágenes de sus tilesets. Lo ya pedido no se repite, así que pasar rápido de un capítulo a otro no descarga de más; si se cambia antes de 150 ms, solo se precarga el último.
  - Al jugar se ve la **portada del capítulo**: número, título y una frase de ambientación (`setting` en `chapters.ts`), con una barra de carga discreta. Dura lo que tarde la carga, con un mínimo de 1,2 s para que no parpadee (0,7 s al empezar de nuevo), y nunca más a propósito. **La historia empieza cuando se va la portada**: el juego avisa `ready` cuando la escena ya se dibujó una vez, React espera la fuente de los diálogos y el mínimo, saca la portada y avisa `start`.
  - Si algo no se puede descargar, la portada lo dice y ofrece «Reintentar» o «Volver al mapa».
- **Controles:**
  - En el celular: **tocar para caminar**. Se toca un punto y el personaje va hasta allá; si se toca a alguien, camina hasta su lado y le habla. **Mantener el dedo** hace que camine hacia él mientras no se suelte (sirve para arrear ovejas).
  - En el computador: flechas o WASD para caminar, y Espacio, Enter o E para hablar. Se le habla a quien tenga el «!» si está cerca; si no, a quien tenga algo que decir, buscando en la misma casilla del jugador, después enfrente y después al lado.
  - Los que flotan (`floating`, los ángeles) no tapan el paso, así que el jugador puede quedar en su misma casilla. Desde ahí se les habla igual, con el teclado o tocándolos (al tocar, sin moverse). Si en la casilla tocada hay más de uno, se le habla al que tenga algo que decir.
  - El botón «Menú» (o Escape) pausa el juego y abre el menú: objetivo actual, pista del paso, «Seguir jugando», «Empezar de nuevo» y «Salir al mapa». Es un `<dialog>` nativo.
  - **«Atrás»** (el botón del navegador o el gesto de volver del celular) no sale de la página mientras se juega: abre la pausa, y con la pausa abierta la cierra. En la portada o en el cierre del capítulo vuelve al mapa. Para eso, al jugar se agregan dos entradas al historial (sin cambiar la dirección), y al salir al mapa se sacan. Chrome salta las entradas que una página agrega sin que la persona toque nada, así que las que se usan se reponen con el próximo toque o tecla, no al volver: si alguien aprieta «atrás» tres veces seguidas sin tocar nada más, sale de la página (eso el navegador no deja evitarlo).
- **Ayudas para no perderse:**
  - Un **«!»** encima de quien hace avanzar el paso: en `talk`, la persona de la meta; en `flags`, quienes marcan una bandera que falta. Sale solo, del guion. Se va apenas se cumple el paso, así que no se ve durante la escena de su `onDone`.
  - Si quien tiene el «!» o la zona de una meta `reach` no se ve en pantalla, una **flecha amarilla en el borde** apunta hacia allá (como las flechas blancas de las ovejas en el capítulo 8). Si está en otro mapa, apunta a la salida que lleva a él. No se ve durante diálogos ni escenas.
  - Al tocar un punto del mapa, una **marca en la casilla de destino** se queda mientras el jugador camina hacia ella.
  - La **pista** (`hint`) del paso: se puede pedir desde el menú y aparece sola debajo del objetivo si el paso lleva más de un minuto de juego sin cumplirse (los diálogos, las escenas y la pausa no cuentan). Si el paso se juega en más de un mapa, puede tener una pista por mapa: al cambiar de mapa, cambia el texto.
  - El objetivo se anuncia en una región viva fija (`role="status"`), así el lector de pantalla lee cada objetivo nuevo aunque la caja visible se oculte durante los diálogos.
- **Diálogos:**
  - El texto aparece letra por letra, con una pausa corta después de la puntuación (más larga tras `.`, `!`, `?` y `…`; más corta tras `,`, `;`, `:` y `—`), como al leer en voz alta.
  - Las letras siguen el reloj (un cálculo por cuadro de pantalla), no un temporizador por letra: si el celular se traba un momento, el texto se pone al día solo y cada línea dura siempre lo mismo.
  - El lector de pantalla lee cada línea completa una vez, con quién la dice, no letra por letra. El foco va al botón ▼ («Siguiente», «Cerrar») o a la primera respuesta, así se avanza con el teclado o el lector sin buscar dónde.
- **Reducir movimiento** (preferencia del sistema): el texto de los diálogos aparece de una vez, no hay destellos, la cámara salta en vez de deslizarse (`pan`, `follow`, `zoom`) y no rebotan ni laten los ángeles, el «!», el «…» de quienes conversan, las flechas del borde, la marca del destino, las fogatas ni el animal cansado que jadea. Las animaciones de la interfaz se apagan con la regla general del sitio.
- **Mapas: letras para jugar, Tiled para dibujar** (§4). El mapa en letras del capítulo manda en lo que se pisa; el dibujo es siempre un mapa de Tiled: el del arte o uno de bloques de colores armado con las letras.
- **Movimiento por casillas** de 16 px. Es más simple de programar y de diseñar, y basta para este juego.
- **Zoom entero** según la pantalla (×2 en el celular, ×3 o más en el computador), para que el pixel art se vea nítido.
- **Nada queda debajo de la barra y el objetivo de arriba.** React le avisa al juego cuánto ocupan, y la cámara deja ese espacio libre: cerca del borde superior del mapa se ve una franja oscura en vez de esconder al jugador o las primeras filas del mapa.

### Recomendado

- Quedarse en Phaser 3 mientras dure este proyecto. Ya salió Phaser 4, pero casi toda la documentación y los ejemplos son de la 3.

## 3. Cómo funciona un capítulo

Un capítulo es **un archivo de datos**, sin lógica de juego. El motor (`src/game/novena/chapter-scene.ts`) es el mismo para todos, y el formato completo, con un comentario en cada campo, está en `src/game/novena/types.ts`.

- `_plantilla.ts` es el punto de partida y trae **un ejemplo de cada pieza** del motor. Se juega en `/novena?cap=plantilla` (en desarrollo), así se ve cómo funciona cada una antes de usarla.
- `08-pastores.ts` es un capítulo real completo.
- `02-anunciacion.ts` usa un barrio con vida (vecinos con rutina, animales que pasean y una gallina que huye) y un salto de tiempo con `fade`.

**¿Qué necesito para…?**

| Para… | Se usa | Dónde se explica |
|---|---|---|
| Hablar con alguien para avanzar | Meta `talk` | «Metas de un paso» |
| Llegar a un lugar | Meta `reach` | «Metas de un paso» |
| Hacer varias cosas en cualquier orden (tocar tres puertas) | Banderas y meta `flags` | «Banderas» |
| Que alguien diga otra cosa según lo que pasó | `talk` por casos con `when` | «Banderas» |
| Elegir una respuesta | `choices` en la última línea de un diálogo | «Elegir una respuesta» |
| Recoger o usar una cosa | `kind: "object"`, `do` e `items` | «Objetos» |
| Entrar a una casa, pasar a otra parte | `maps`, `exits` y `travel` | «Varios mapas» |
| Que alguien camine, acompañe o la cámara se acerque | `move`, `join` / `leave` y `zoom` | «Acciones» |
| Una escena (luz, destello, ángeles que aparecen) | Acciones en `onStart` / `onDone` | «Acciones» |
| Que el mapa tenga vida: vecinos que pasean o van de un lugar a otro, animales | `wander`, `routine` y `kind: "animal"` | «Personajes con vida» |
| Perseguir a alguien que huye y se cansa (una gallina) | `flee` y la meta `talk` | «Personajes con vida» |
| Reunir animales | Meta `herd` | «Reunir ovejas» |
| Un camino que se descubre caminando (neblina, un laberinto) | `fog` en el mapa y la acción `fog` | «Neblina» |
| Ayudar a quien se traba | `hint` en el paso (el «!» sale solo) | «Escribir un capítulo nuevo» |
| Pasarle el mapa a quien diseña o usar su arte | `art` en el mapa y `pnpm novena:mapas` | §4, «Mapa de Tiled» |

Un capítulo tiene:

| Parte | Qué es |
|---|---|
| `map` | El mapa principal como filas de texto (§4), si es de día o de noche, sus salidas y, cuando hay arte, el nombre de su mapa de Tiled (`art`) |
| `maps` | (Opcional) otros mapas: el interior de una casa, otra parte del camino (ver «Varios mapas») |
| `player` | Nombre, color y casilla de inicio del personaje que se maneja |
| `actors` | Las demás personas (y ángeles, animales…) y los objetos: casilla, color, si empiezan ocultos, si pasean y qué dicen en cada paso |
| `dialogs` | Todas las conversaciones, cada una como una lista de líneas `{ who, text }` |
| `steps` | **Los pasos del capítulo, en orden.** Cada paso tiene un objetivo visible (`objective`), una meta (`goal`) y, si puede trabar, una pista (`hint`) |
| `items` | (Opcional) lo que se puede llevar: se ve a la derecha, debajo del objetivo, mientras se tiene (ver «Objetos») |
| `herd` | (Opcional) la configuración del minijuego de reunir ovejas |
| `ending` | Versículo, referencia y pregunta del cierre |

### Metas de un paso

| Meta | Se cumple cuando… |
|---|---|
| `auto` | Apenas terminan sus acciones de inicio (para introducciones) |
| `talk` | Se habla con cierto personaje |
| `reach` | El jugador llega a cierta zona (`zone`) del mapa; `map` dice de cuál, si no es el principal |
| `herd` | Todas las ovejas están en el corral y la puerta se cerró |
| `flags` | Están marcadas todas las banderas de `all`, en cualquier orden (ver «Banderas») |

En `herd` y `flags`, el `objective` puede llevar `{n}` y `{total}` para mostrar cuánto va: «Toca las puertas ({n}/{total})».

### Acciones (en `onStart` y `onDone`)

`say` (abre un diálogo), `show` / `hide` (aparece o desaparece un personaje), `flash` (destello de luz), `lighting` (cambia la luz: `day`, `night`, `glory`; con `ms`, más despacio: `{ type: "lighting", mode: "glory", ms: 2500 }`), `pan` / `follow` (mueve la cámara a un punto y vuelve al jugador), `wait` (pausa), `sfx` (efecto de sonido), `set` / `unset` (marca o desmarca banderas) y `travel` (lleva al jugador a otro mapa o casilla, con un fundido: `{ type: "travel", map: "casa", at: [4, 3] }`).

Para que la escena se mueva:

| Acción | Qué hace |
|---|---|
| `move` | Un personaje (o `"player"`) camina hasta una casilla de su mapa y se espera a que llegue: `{ type: "move", actor: "posadero", to: [12, 6] }`. `ms` es lo que tarda cada paso (por defecto 220). Los que flotan van en línea recta. Si estaba acompañando al jugador, deja de hacerlo |
| `join` / `leave` | Alguien empieza o deja de **acompañar** al jugador: camina detrás de él, no le tapa el paso y pasa con él a otros mapas (María con José, el burro): llega a su lado, nunca sobre una salida. Se le puede hablar como siempre, salvo si quedó sobre una salida: tocar la puerta la cruza |
| `zoom` | Acerca (más de 1) o aleja (menos de 1) la cámara respecto de lo normal; `1` la deja como estaba. Por ejemplo, `{ type: "zoom", to: 0.5, ms: 1200 }` para ver el cielo lleno de ángeles |
| `fade` | Funde la pantalla a oscuras (`mode: "out"`) o la vuelve a mostrar (`"in"`), en `ms` (por defecto 800). Sirve para un salto de tiempo: a oscuras se dice «Pocos días después…» y se lleva al jugador a otro lugar con `travel`, que así no hace su propio fundido. El validador avisa si una lista de acciones termina a oscuras |
| `fog` | Levanta (`on: false`) o pone (`on: true`) la neblina del mapa donde está el jugador, de a poco en `ms` (por defecto 1500). Al ponerla, el mapa vuelve a quedar tapado entero. Ver «Neblina» |

Cualquier acción puede llevar `when` (la misma condición de «Banderas», más abajo): solo se hace si se cumple. Por ejemplo, `{ type: "say", dialog: "nos-vemos", when: { flags: ["va-a-la-fiesta"] } }`.

### Banderas y diálogos según lo que pasó

Una **bandera** es un nombre que el capítulo marca para recordar algo: «toco-casa-1», «tiene-pan», «hablo-con-el-posadero». Empiezan sin marcar y se olvidan al salir del capítulo. Se marcan con las acciones `set` / `unset` (una o varias: `{ type: "set", flag: ["a", "b"] }`), al terminar un diálogo (`set` en un caso de `talk`) o al elegir una respuesta.

`talk` de un personaje tiene dos formas:

- **Simple**, como en el capítulo 8: `{ idDelPaso: "dialogo", default: "otro" }`, según el paso actual.
- **Por casos**: una lista; se usa **el primer caso cuya condición se cumpla**. Cada caso tiene `dialog` y, si se quiere, `when` (la condición), `set` / `unset` (banderas que se marcan o desmarcan al terminar ese diálogo) y `do` (acciones que se hacen después, como `hide`). Por eso el orden importa: **primero los casos más específicos** (los que piden banderas) y al final uno sin `when`, que sirve siempre.

| `when` | Se cumple si… |
|---|---|
| `step` | El paso actual es este (o uno de una lista) |
| `flags` | Están marcadas todas estas banderas |
| `not` | No está marcada ninguna de estas |

Ejemplo, tocar puertas en Belén (capítulo 7): cada posadero dice que no hay lugar y marca su bandera; si se le vuelve a tocar, dice otra cosa. El paso termina con la meta `flags` cuando se tocaron las tres, en cualquier orden.

```ts
// En actors:
{ id: "posadero1", name: "Posadero", at: [10, 4], color: 0x8a5a3c, talk: [
  { when: { not: ["toco-casa-1"] }, dialog: "no-hay-lugar-1", set: "toco-casa-1" },
  { dialog: "ya-te-dije" },
] },
// En steps:
{ id: "puertas", objective: "Busca dónde pasar la noche ({n}/{total})",
  goal: { type: "flags", all: ["toco-casa-1", "toco-casa-2", "toco-casa-3"] } },
```

El validador avisa:
- si una meta o un `when` usa una bandera que nada marca (casi siempre es un error de escritura);
- si una meta `flags` pide una bandera que en ese paso nadie a quien se pueda llegar marca;
- si se marca una bandera que nada usa;
- si un caso de `talk` nunca se usa porque otro anterior vale en los mismos pasos.

`_plantilla.ts` trae las dos formas: el vecino (simple) y la vecina (por casos).

### Varios mapas

Además del mapa principal (`map`, cuyo id es `"main"`), un capítulo puede tener otros en `maps`, cada uno con sus filas, su luz y sus salidas. Una **salida** (`exits`) es una casilla: al pisarla, el jugador pasa a otro mapa con un fundido.

| Campo de la salida | Qué es |
|---|---|
| `at` | La casilla que se pisa. Lo normal es una puerta (`d`) o el borde del camino |
| `to` | El id del mapa al que lleva (`"main"` para volver al principal) |
| `arrive` | Dónde aparece el jugador en ese mapa. Mejor **al lado** de la salida de vuelta, no encima |
| `when` | (Opcional) solo se puede pasar si se cumple (por ejemplo, después de hablar con alguien) |
| `closed` | (Opcional) diálogo que se abre al pisarla mientras `when` no se cumple («La puerta está cerrada») |

Cada personaje dice en qué mapa está con `map` (por defecto, el principal) y solo se ve cuando el jugador está ahí. Una meta `reach` en otro mapa lleva `map`. Las ovejas van siempre en el mapa principal. Un mapa más chico que la pantalla, como una casa, se ve centrado. `_plantilla.ts` trae una casa con su puerta.

```ts
map: { lighting: "day", rows: [/* … */], exits: [{ at: [10, 0], to: "casa", arrive: [4, 3] }] },
maps: {
  casa: { lighting: "day", rows: [/* … */], exits: [{ at: [4, 4], to: "main", arrive: [10, 1] }] },
},
```

El validador sigue las salidas para saber a qué se puede llegar. Avisa si una lleva a un mapa que no existe o a una casilla que no se puede pisar, si se llega justo encima de otra salida o si tiene `closed` sin `when`. Ningún mapa de `maps` puede llamarse `main`.

### Objetos

Un personaje con `kind: "object"` es una cosa del mapa: un cántaro, una canasta, la carga del burro. Se dibuja como una caja, se toca y se «habla» con él igual que con una persona (el texto lo dice `narrator`), y bloquea el paso. Sin `talk`, es solo decoración y no lleva nombre encima.

No hay inventario (§9): **tener algo es una bandera**. Recoger es marcarla y ocultar el objeto; usarlo es un caso de `talk` que pide esa bandera.

Para que se note lo que se lleva, el capítulo lo declara en `items`: mientras la bandera esté marcada, el objeto se ve como un ícono a la derecha, debajo del objetivo. Al tocarlo aparece su nombre y `hint`, que recuerda para qué sirve. Es solo informativo: no se abre nada ni se usa desde ahí. Al desmarcar la bandera (por ejemplo, al entregarlo), desaparece.

```ts
items: [{ flag: "tiene-pan", name: "Pan", color: 0xc9a25a, hint: "Para cargarlo en el burro." }],
```

```ts
// Recoger: marca la bandera y desaparece.
{ id: "pan", name: "Pan", kind: "object", at: [12, 5], color: 0xc9a25a, talk: [
  { dialog: "recoges-el-pan", set: "tiene-pan", do: [{ type: "hide", actor: "pan" }] },
] },
// Usar: el burro dice otra cosa si llevas el pan.
{ id: "burro", name: "Burro", at: [20, 8], color: 0x8b7d6b, talk: [
  { when: { flags: ["tiene-pan"] }, dialog: "cargas-el-pan", set: "burro-cargado", unset: "tiene-pan" },
  { dialog: "burro-espera" },
] },
```

### Personajes con vida

Para que el mapa no se sienta quieto, las personas y los animales pueden moverse solos mientras no hay una escena. Un animal es un personaje con `kind: "animal"`: se dibuja más chico y, como los objetos, solo lleva nombre encima si tiene `talk`.

| Campo | Qué hace |
|---|---|
| `wander` | Pasea al azar, con pausas, a no más de esas casillas de `at`. Para animales o alguien que barre su patio |
| `routine` | Camina por una lista de paradas, en orden y en bucle: de su casa a la plaza, de la plaza al huerto. Cada parada tiene `at`, `wait` (cuánto se queda, en ms; por defecto 2500, con algo de azar) y, si se quiere, `chat`: si al llegar hay alguien al lado, se ve «…» y parece que conversan |
| `pace` | Cuánto tarda cada paso al pasear o en la rutina, en ms. Por defecto 340 (220 los animales). Un niño que corre: 200 |
| `flee` | Huye del jugador y se cansa (ver abajo) |

`wander` y `routine` no van juntos, y ninguno sirve para objetos ni para los que flotan. Para que nadie se quede trabado, quien pasea o tiene rutina **se detiene** mientras tiene el «!», mientras el jugador va a hablarle o está quieto a su lado, y durante las escenas. Nunca pisa una salida entre mapas ni la casilla adonde el jugador va a dar su próximo paso, y solo se mueve si está en el mapa del jugador.

```ts
// La abuela va de su casa a la plaza, donde conversa con Esdras, y vuelve.
{ id: "raquel", name: "Abuela Raquel", at: [8, 12], color: 0x6f5a8a, routine: [
  { at: [14, 6], wait: 7000, chat: true },
  { at: [8, 12], wait: 4000 },
] },
{ id: "cabra", name: "Cabra", kind: "animal", at: [10, 13], color: 0x8b7d6b, wander: 2 },
```

**Huir (`flee`).** Mientras `when` se cumple (sin `when`, siempre), si el jugador se acerca a `radius` casillas o menos (por defecto 3), se aleja, al principio más rápido de lo que camina el jugador. Mientras lo persiguen se va cansando: más o menos a los dos tercios de `tireMs` (por defecto 15 000, 15 s) ya se lo alcanza, y al llegar a `tireMs` se queda quieto, jadeando. Al huir elige el lado con más espacio para seguir escapando, no solo el más lejano, así que no se mete solo en un rincón; aun así, si se lo acorrala contra un muro se lo atrapa antes. **Ubícalo en un lugar abierto, con algo alrededor de lo que dar vueltas (un árbol, un pozo)**: en un patio sin salida se lo atrapa enseguida. Se atrapa hablándole, así que va con la meta `talk` y un caso de `talk` que lo recoge:

```ts
{ id: "pinta", name: "Pinta", kind: "animal", at: [25, 6], color: 0xd9c9a8, wander: 2,
  flee: { when: { step: "gallina" } },
  talk: [
    { when: { step: "gallina" }, dialog: "atrapa-gallina", set: "tiene-gallina", do: [{ type: "hide", actor: "pinta" }] },
    { dialog: "pinta-cloc" },
  ] },
```

El validador revisa que cada parada se pueda pisar, que se llegue caminando desde `at` y que no sea una salida, y avisa si alguien huye pero no tiene `talk`.

### Elegir una respuesta

La **última línea** de un diálogo puede traer `choices`: respuestas que se muestran como botones. Cada una tiene `text` y, si se quiere, `set` / `unset` (banderas que marca o desmarca al elegirla) y `next` (el diálogo que se abre después). `next` puede apuntar al mismo diálogo que pregunta, para volver a preguntar hasta acertar.

Ejemplo, el nombre del niño (capítulo 3):

```ts
"que-nombre": [
  { who: "vecina", text: "¿Y cómo se va a llamar? ¿Zacarías, como su papá?" },
  { who: "narrator", text: "Zacarías pide una tablilla y escribe…", choices: [
    { text: "«Su nombre es Juan»", set: "nombre-juan", next: "se-llama-juan" },
    { text: "«Zacarías»", next: "no-ese-no" },
  ] },
],
"no-ese-no": [{ who: "narrator", text: "Zacarías borra la tablilla. Eso no fue lo que dijo el ángel." }],
```

Una pregunta se repite cada vez que se abre su diálogo. Si no debe repetirse, el personaje dice otra cosa después: en la forma simple, la pregunta va solo en su paso y `default` dice otra cosa (como el vecino de `_plantilla.ts`); por casos, un caso con `not` sobre la bandera de la respuesta.

La elección se combina con lo demás: una meta `flags` se cumple si una respuesta marca su bandera, y un caso de `talk` o una acción con `when` dicen otra cosa según lo elegido. En el celular se toca la respuesta; en el computador se elige con las flechas y Enter, o con su número.

Cuidado con los bucles: si **todas** las respuestas vuelven a preguntar, no hay forma de salir del diálogo. Siempre tiene que haber al menos una que siga.

### Reunir ovejas (`herd`)

Las ovejas huyen del jugador: hay que ponerse detrás de ellas para empujarlas hacia la puerta del corral. Cuando todas están adentro y el jugador sale, la puerta se cierra. Mientras faltan ovejas, unas flechas en el borde de la pantalla apuntan a las que no se ven.

| Campo | Qué es |
|---|---|
| `sheep` | Casilla de inicio de cada oveja |
| `pen` | Interior del corral (zona) |
| `gate` | Casillas de la puerta: deben ser `g` en el mapa |
| `fleeRadius` | A cuántas casillas del jugador se asustan. Recomendado: 3 |
| `paceMs` | (Opcional) cada cuántos ms decide una oveja si da un paso. Más alto, más lentas. Por defecto 320 |
| `homing` | (Opcional) de 0 a 1: al huir, cuánto prefieren el lado del corral al principio. Por defecto 0,2 |
| `wander` | (Opcional) de 0 a 1: cuánto pastan las ovejas tranquilas (probabilidad de dar un paso cada `paceMs`). Por defecto 0,2 |
| `helpAfterMs` | (Opcional) desde cuándo empieza a crecer la ayuda. Por defecto 45 000 (45 s); 0 la desactiva |
| `helpRampMs` | (Opcional) cuánto tarda la ayuda en llegar al máximo. Por defecto 60 000 (1 min) |
| `helpDialog` | (Opcional) diálogo que se abre una vez cuando empieza la ayuda |

Al huir, una oveja prefiere alejarse en línea recta, evita pegarse a muros y cercas (si no, se desliza por el borde hasta una esquina) y, entre caminos parecidos, elige el lado del corral. Tranquila (con el jugador lejos), pasta: da pasitos al azar a no más de 2 casillas de donde la dejaron, sin acercarse al jugador, así que ni se pierde ni vuelve sola al corral.

La **ayuda** existe para que nadie se quede trabado: es un juego para acompañar la novena, no para frustrarse. Desde `helpAfterMs` (tiempo de juego: los diálogos y la pausa no cuentan), la preferencia por el corral crece poco a poco durante `helpRampMs`; al máximo, una oveja va hacia el corral aunque tenga que pasar cerca del jugador (por ejemplo, para salir de un muro). Solo actúa cuando el jugador se acerca a la oveja.

### Neblina

Un mapa con `fog` empieza tapado por una neblina y el jugador ve solo a su alrededor, como con una lámpara. Lo que ya vio queda a la vista detrás de una bruma suave, así el camino recorrido no se olvida y el mapa se va dibujando a medida que se camina. Sirve para un laberinto o para cualquier lugar que se descubre de a poco.

```ts
maps: {
  colinas: { lighting: "day", fog: { radius: 2.5 }, rows: [/* … */] },
},
```

| Campo | Qué es |
|---|---|
| `radius` | (Opcional) cuántas casillas se ven alrededor del jugador. Por defecto 2,5; recomendado de 2 a 3 |
| `color` | (Opcional) el color de la neblina. Por defecto, gris claro de amanecer. De noche la oscurece la luz del mapa y las fogatas brillan a través |

- Lo que está bajo la neblina no se ve: ni los personajes, ni su «!», ni su nombre.
- **Tocar el mapa lleva solo por lo ya visto.** Si se toca bajo la neblina, el jugador camina hasta lo visto más cerca de ese punto; más allá se sigue con las flechas o manteniendo el dedo. Así tocar la salida no resuelve el laberinto.
- Las flechas amarillas del borde siguen apuntando a la meta: dan la dirección, no el camino.
- La acción `fog` la levanta al final (`{ type: "fog", on: false }`) o la pone a mitad del capítulo, también en un mapa sin `fog`.

El validador avisa si `radius` es muy chico (casi no se ve) o muy grande (no tapa nada). `_plantilla.ts` trae un bosque con neblina, a la izquierda del mapa.

Para un momento jugable nuevo (cargar el burro, tocar puertas…), primero hay que preguntarse si se arma con estas piezas. Si no, se agrega una meta nueva al motor, como se hizo con `herd`, para que quede disponible para los demás capítulos.

### Probar un capítulo

> **Recomendado:** antes de subir cualquier cambio a un capítulo, al motor (`src/game/novena/`) o a la interfaz de la novena (`src/components/novena/`), corre `pnpm test:novena` y revisa que pase. No corre solo: ni `pnpm build` ni GitHub lo ejecutan, así que depende de quien hace el cambio (persona o agente). Si alguna prueba falla, el mensaje dice en qué capítulo y en qué paso.

- **Empezar a medias:** en desarrollo (`pnpm dev`), `/novena?cap=8&paso=volver` abre el capítulo 8 directamente en ese paso. Los pasos anteriores se dan por hechos sin diálogos (las ovejas aparecen en el corral, los personajes ya mostrados aparecen, quedan marcadas las banderas de sus acciones, de sus metas `flags` y de los diálogos de sus metas `talk`, y si una meta era en otro mapa, el jugador queda allá). Las respuestas elegidas no se pueden adivinar, así que **sus banderas no se marcan**: si un paso depende de una respuesta, hay que empezar antes y elegirla. `/novena?cap=plantilla` juega `_plantilla.ts` (sirve para probar el motor sin tocar un capítulo; no se guarda como completada). En producción no funciona.
- **Validador** (`src/game/novena/validate.ts`): revisa el guion sin jugarlo. Encuentra lo que rompe el capítulo o lo deja trabado: un diálogo o personaje que no existe, una letra desconocida en el mapa, alguien parado sobre un árbol, hablar con alguien que está oculto o que no tiene diálogo para ese paso, una zona a la que no se puede llegar, una bandera mal escrita, una salida a un mapa que no existe, un objeto de `items` repetido… También avisa de descuidos, como un diálogo que nadie usa, un paso sin objetivo, un caso de `talk` tapado por otro o una pista en un paso `auto`. Si un mapa tiene `art`, también revisa su mapa de Tiled (§4): que el juego lo pueda leer y que lo sólido calce con las letras. En desarrollo corre solo al abrir un capítulo y escribe en la consola del navegador.
- **Pruebas automáticas** (`pnpm test:novena`, en `tests/novena/`): para **cada capítulo que tenga `load`** en `chapters.ts`, corren el validador y recorren el capítulo de punta a punta en escritorio y en celular (390 × 780, táctil). No se juega de verdad: los diálogos se cierran al instante, a quien hay que hablarle se le toca de verdad (en `flags`, a quien marca una bandera que falta, al hablarle o con una respuesta; a quien huye se lo atrapa de una vez), las respuestas se van probando en orden (si una vuelve a preguntar, la siguiente vez elige otra) y las demás metas se cumplen de una vez (llegar a la zona, meter las ovejas al corral). Pasan si la portada del capítulo aparece y se va sola, aparece el cierre con el versículo, se guarda el capítulo y no hay errores en la consola. Para los mapas con `art`, la prueba del guion también revisa su mapa de Tiled con el validador. Tardan unos 15 segundos por capítulo. **Al agregar un capítulo no hay que escribir pruebas nuevas.**
  - La primera vez hay que instalar un navegador para las pruebas: `pnpm exec playwright install chromium`. Si se prefiere usar uno ya instalado, sin descargar nada: `PW_CHANNEL=msedge pnpm test:novena` (Edge) o `PW_CHANNEL=chrome`.
  - Si ya hay un `pnpm dev` abierto en el puerto 3000, las pruebas lo usan; si no, lo abren solas.
- **Consola:** en desarrollo, `window.__novena` tiene herramientas de depuración: `state()` (paso actual, meta, mapa, posición, banderas marcadas), `completeStep()` (cumple la meta actual; si hace falta, primero pasa al jugador al mapa de la persona o de la zona, y a quien huye lo cansa), `teleport([x, y])`, `actorTile(id)` y `scene` (la escena de Phaser). Las pruebas usan solo estas funciones; si el motor cambia, se ajustan ahí (`NovenaDebug` en `chapter-scene.ts`).

### Escribir un capítulo nuevo (el estándar)

Así se arman todos los capítulos. **Primero todo funcional, con cuadros de colores; el arte se agrega y se adapta después** (§5), sin tocar los guiones.

**Cómo trabajar**

- Una rama y un PR por capítulo, desde `main` (por ejemplo `feature/novena-cap-2`). El PR toca solo `src/data/novena/capitulos/NN-nombre.ts` y, en `chapters.ts`, el `load` y la frase de la portada (`setting`).
- Se parte de `_plantilla.ts` (con un ejemplo de cada pieza, que se juega en `/novena?cap=plantilla`) y se miran los capítulos ya escritos como ejemplos completos (`01-templo.ts`, `02-anunciacion.ts`, `03-visitacion.ts`, `08-pastores.ts` y `09-establo.ts`).
- Si el capítulo continúa a otro (los mismos personajes, el mismo lugar), se mantienen los nombres, los colores y lo que ya se contó. Por ejemplo, en el 9 la posadera es quien les deja el establo a María y José, así que el 7 tiene que calzar con eso.
- Si un momento jugable no se puede armar con las metas y acciones que existen, **no se fuerza el motor dentro del capítulo**: se arma una versión simple con lo que hay y se pide la pieza nueva aparte, para que la agregue quien lleva el motor y quede para todos.
- Antes de pedir revisión: el validador sin errores en la consola y `pnpm test:novena` pasando.

**Forma del capítulo**

- **Unos 5 minutos** jugando sin apuro. Como medida, el capítulo 8 tiene 5 pasos y unas 40 líneas de diálogo.
- Un orden que funciona: un paso `auto` de introducción (dónde estamos, quién soy, qué pasa), 3 o 4 pasos con metas, **un momento especial** y el cierre.
- Cada paso con meta tiene un `objective` corto en imperativo («Habla con Rubén», «Lleva las ovejas al corral»). Nadie debería quedarse sin saber qué hacer.
- Y una `hint` que ayude a quien se trabó sin resolverlo del todo: dónde buscar o cómo se hace («Rubén está junto a la fogata, en el centro del campamento»). Se ve desde el menú y sola pasado un minuto de juego. Si el paso pasa por una puerta (hay que entrar a una casa), va una por mapa: `hint: { main: "…", casa: "…" }`. No hace falta decir con quién hablar: el «!» ya lo marca solo.
- El mapa, pequeño: lo justo para el capítulo (el del 8 es de 40 × 26 casillas). Mejor pocos lugares con algo que hacer que mucho mapa vacío. Se escribe en letras y se ve con bloques de colores; no hace falta nada de Tiled para escribir el capítulo (§4).
- `setting` en `chapters.ts`: una frase corta de ambientación para la portada, que no repita la introducción («Las colinas de Belén, en el turno de la noche»).

**Diálogos**

- Tono juvenil, con humor ligero y personajes con personalidad, sin burlarse de la historia ni de los personajes bíblicos.
- Líneas cortas: una o dos oraciones (en el celular se leen en una caja pequeña). Mejor varias líneas cortas que una larga.
- `narrator` para describir lo que pasa; `player` para el personaje que se maneja.
- Lo que se cuenta sigue el pasaje del capítulo. Se pueden inventar personajes secundarios y conversaciones del día a día (un vecino, un pastor compañero), pero no hechos que contradigan el relato.

**Citas bíblicas**

- Las palabras de la Biblia que dicen los personajes y el versículo del cierre van **tal cual en la NTV**, con la referencia exacta. Se copian del texto oficial; **nunca se citan de memoria ni se inventan**. Si no se tiene el texto a mano, se deja anotado en el PR para revisarlo.
- **Excepción en los diálogos, solo por legibilidad:** la regla general es la NTV tal cual. Solo si el versículo trae rayas, incisos u otros signos que con la letra del juego se leen mal («el Salvador—sí, el Mesías, el Señor—ha nacido»), el personaje lo dice con palabras más sencillas, **sin cambiar el sentido ni agregar ni quitar nada importante** («¡Hoy ha nacido en Belén, la ciudad de David, el Salvador, el Mesías, el Señor!»). Si el texto se lee bien, va tal cual aunque suene menos natural.
- **El versículo del cierre va siempre tal cual**, porque se muestra como cita con su referencia: se elige uno que no tenga esos signos. Si el que se quería los tiene, se elige otro del pasaje.
- Lo que cuenta el narrador de la Biblia («—dijo—», «pero el ángel los tranquilizó») no va en la boca del personaje ni en el cierre.
- El cierre (`ending`) tiene el versículo, la referencia y **una pregunta corta** para pensar, que conecte la historia con la vida de quien juega.

**Lo que todavía no existe en el motor**

Está en el plan (§7) y llegará sin romper los capítulos ya escritos, porque son campos opcionales nuevos. Mientras tanto, se arma el capítulo con lo que hay:

- Música por momento.

## 4. Mapas: letras y Tiled

Cada mapa se escribe **en letras** dentro del capítulo: es rápido de armar y de cambiar, y es lo que **manda en el juego** (qué se pisa, la puerta del corral, las fogatas). Cómo se ve es un **mapa de Tiled**, que el motor dibuja con capas de bloques de Phaser (`src/game/novena/map-view.ts`).

### Mapa en letras

Cada letra es una casilla de 16 × 16 px:

| Letra | Casilla | ¿Se puede pisar? |
|---|---|---|
| `.` | Pasto | Sí |
| `,` | Camino de tierra | Sí |
| `_` | Suelo de piedra o de casa | Sí |
| `g` | Puerta del corral (abierta) | Sí, hasta que se cierra |
| `d` | Puerta de una casa (para las salidas entre mapas) | Sí |
| `#` | Roca o muro | No |
| `T` | Árbol | No |
| `b` | Arbusto | No |
| `f` | Cerca | No |
| `~` | Agua | No |
| `*` | Fogata | No |

Las filas pueden tener distinto largo: el motor completa con `#`. Los personajes no se marcan en el mapa sino en `actors`, con su casilla `[columna, fila]` contada desde 0 en la esquina superior izquierda.

### Mapa de Tiled (el dibujo)

- **Sin arte** (lo normal al escribir un capítulo): no hay que hacer nada. El motor arma un mapa de Tiled con **bloques de colores** («greybox», `src/game/novena/greybox.ts`) a partir de las letras.
- **Con arte:** el mapa lleva `art: "cap08-campos"` y el motor carga `public/novena/mapas/cap08-campos.json`, el JSON que exporta Tiled. Las imágenes de sus tilesets se buscan **por nombre de archivo** en `public/novena/tiles/`, sea cual sea la carpeta desde donde las usaba Tiled.
- **`pnpm novena:mapas`** (`scripts/novena-mapas.mjs`, Node 22.6 o más nuevo), para cada mapa con `art`:
  - arma `public/novena/mapas/<art>.json` con los bloques de colores, **salvo que ya tenga arte** (entonces no lo toca);
  - deja en `docs/novena/diseno/` el material de partida para quien diseña, con las mismas carpetas que la carpeta compartida: `09-mapas/<art>/<art>.tmx` (el mapa con las capas de la guía de arte y los bloques de colores) y `01-tiles/greybox.png`. Se suben tal cual.
  - Mientras el mapa sea de bloques de colores, **si se cambian las letras hay que volver a correrlo**; el validador lo recuerda.
- **Al llegar el arte:** se copia el `.json` exportado a `public/novena/mapas/` (con el mismo nombre de `art`) y los PNG de sus tilesets a `public/novena/tiles/`, y se corre `pnpm test:novena`.

Lo que lee el motor (la guía de arte §7 se lo explica a quien diseña):

| En Tiled | Qué hace el juego |
|---|---|
| Capa `suelo` (obligatoria) y `detalles` | Se dibujan debajo de todo |
| Capa `objetos` (de bloques o de objetos con imagen) | Cada pieza se ordena con los personajes según su borde de abajo, para pasar por delante o por detrás |
| Capa `encima` | Tapa a los personajes (copas, techos); queda debajo de la luz de noche |
| Capa `colision` | No se dibuja: cualquier bloque ahí cuenta como sólido |
| Propiedad `solido` en un bloque del tileset | El bloque cuenta como sólido en cualquier capa |
| Propiedad `puerta` en un bloque (`vertical` u `horizontal`, o sin valor si hay uno solo) | Es lo que se dibuja en la puerta del corral al cerrarse. Si falta, se ve la cerca de colores |
| Animación de un bloque (editor de tilesets de Tiled) | El juego la reproduce, en cualquier capa |

**Lo sólido no se lee del arte para jugar:** el validador compara las casillas sólidas del mapa de Tiled (`solido` y `colision`) con las letras y da error si no calzan, con la lista de casillas. Así, si quien diseña mueve una roca, se nota antes de publicar. La puerta del corral se dibuja abierta en el arte.

El validador también da error si el mapa no tiene el mismo tamaño que las letras, si es infinito, si sus casillas no son de 16 × 16, si un tileset no está incrustado o si una capa está comprimida (tiene que quedar en CSV, como viene el `.tmx` de partida), y avisa de capas con otros nombres.

## 5. Arte y sonido

### Decidido

- **Quien diseña tiene de 5 a 10 horas por semana**, así que solo hace piezas puntuales. Lo demás sale de packs gratuitos.
- **Lo que diseña el equipo:**
  1. Personajes para caminar: Zacarías, María, José, el pastor joven, Elisabet y el ángel. Son 4 direcciones con 2 o 3 cuadros cada una, sobre una base de 16 × 16 o 16 × 24 px.
  2. Un retrato por personaje para los diálogos (unos 48 × 48 px).
  3. El mapa general de capítulos.
  4. Las piezas de impacto: el ángel y la multitud de ángeles en el cielo, el establo y la estrella.
- **Los personajes secundarios** (vecinos, posaderos, pastores, gente del templo) salen de **recolorear una misma base**.
- **De packs:** terreno, árboles, rocas, casas, animales, objetos, música y efectos.
- **La guía de arte** (página compartida con quien diseña) fija escala, paleta, estilo, la lista de piezas y cómo entregar. Su §7 explica cómo armar los mapas en Tiled a partir del `.tmx` de partida; lo técnico de ese lado está en §4.

### Recomendado

- Elegir **una sola paleta y un solo pack base de terreno** desde el principio, para que todo se vea de una misma mano. Hace falta un estilo cálido y de Medio Oriente (arena, piedra, olivos), que es menos común que el estilo «granja verde».
- Preferir licencias **CC0**, que no exigen crédito. Si un pack pide crédito, se nombra en una sección de créditos dentro de `/novena`.
- Fuentes sugeridas para buscar: itch.io (filtrando por «top-down», «16x16» y licencia), OpenGameArt.org, Kenney.nl (todo CC0) y, para sonido, Freesound (solo CC0) y OpenGameArt.
- **Música:** una pista suave para el mapa, una por ambiente (día, noche, ciudad) y una especial para los ángeles y el establo. Es mejor repetir pistas entre capítulos que tener una por capítulo.

### Abierto

- Cuál pack base se usa. Es una decisión de diseño y hay que tomarla antes de que el diseño empiece a dibujar personajes, para que el tamaño y la paleta coincidan.

## 6. Qué se guarda

### Decidido

- `localStorage`, clave `deepflow:novena:v1`: los capítulos completados, con su fecha. Nada más: no hay nombre ni textos.
- No se guarda el avance **dentro** de un capítulo: si se sale a la mitad, se empieza de nuevo. Con 5 minutos por capítulo no vale la pena la complejidad. Por eso salir es desde el menú de pausa, que lo avisa, y el juego se detiene mientras está abierto.
- Si `localStorage` no está disponible (modo privado estricto), el juego funciona igual, pero no recuerda qué se completó.

### Métricas anónimas

Para saber cuánta gente juega, cuánta termina cada capítulo y dónde se deja, el sitio manda eventos anónimos a Umami (`src/lib/metricas.ts`). Umami no usa cookies ni `localStorage`, así que no hace falta pedir permiso. Solo mide en el dominio real, no en local ni en las vistas previas.

| Evento | Cuándo | Datos |
|---|---|---|
| `novena_capitulo_iniciado` | Se quita la portada y empieza la historia | Capítulo |
| `novena_capitulo_completado` | Se llega al cierre | Capítulo |
| `novena_salida` | Se deja el capítulo sin terminar | Capítulo, id del paso donde iba y cómo: `mapa` (volvió al mapa), `reinicio` (empezó de nuevo) o `fuera` (salió de la novena sin pasar por el mapa: cerró o recargó la pestaña, o se fue a otra página) |
| `novena_error_carga` | No se pudo cargar el capítulo (falló la descarga o algo al prepararlo) | Capítulo |
| `error_js` | Un error del juego que nadie atrapó | Mensaje, página, capítulo y paso |

- **Nunca** se manda texto escrito por la persona ni un identificador que una sus visitas.
- Para quien escribe capítulos: el `id` de cada paso aparece en los reportes de dónde se deja el juego, así que conviene que diga qué pasa en él (`buscar-agua`, no `paso3`).
- `novena_error_carga` no llega sin conexión (Umami no reintenta el envío).
- `novena_salida` sirve para ver **dónde** se deja, no **cuántos**: en el celular, cerrar la app desde el selector a veces no avisa a la página, y quien vuelve con «adelante» sigue la misma partida.
- Cuántas partidas se abandonan: iniciados − completados − salidas con `como: reinicio` (cada «Empezar de nuevo» cuenta otro iniciado, pero la persona sigue jugando). El porcentaje que termina es completados ÷ (iniciados − salidas con `como: reinicio`).
- Son **partidas, no personas**: quien sale al mapa y vuelve a entrar, o juega de nuevo un capítulo terminado, cuenta otra vez.

## 7. Plan de trabajo

El primer capítulo (el 8) queda como **molde**: quien lleva el motor lo pule y suma las piezas que faltan, y otras dos personas escriben el resto de los capítulos siguiendo el estándar de §3.

| Fase | Fecha objetivo | Qué sale |
|---|---|---|
| 1. Prototipo | ~1 de dic | Motor, mapa de capítulos y **capítulo 8 completo con cuadros de colores**. Lista de piezas de arte. *(hecho)* |
| 2. Molde | ~4 de dic | Ajustar controles y ritmo del capítulo 8 y elegir el arte. *(hecho)* |
| 3. Capítulos | ~5 al 12 de dic | Capítulos 1 a 7 y 9 con cuadros de colores, entre dos personas, siguiendo el estándar de §3. *(1, 2, 3 y 9 hechos; faltan del 4 al 7)* |
| 4. Pulir | Mientras salen los capítulos | Que todos funcionen bien y sin errores, probándolos también en celulares reales |
| 5. Arte y sonido | Al final | Integrar los sprites, el mapa general, la música y los efectos |
| 6. Lanzamiento | 15 de dic | Tarjeta en la página principal (cuando estén todos los capítulos) y pruebas finales |
| Después | Antes del 6 de ene | Capítulo ★ |

**Primero funcional, después el arte y el sonido.** Los capítulos se escriben, se prueban y se pulen con cuadros de colores; el arte y el sonido entran al final. El arte entra después sin cambiar los guiones: los mapas ya se dibujan con Tiled (§4) y solo falta reemplazar los mapas de bloques de colores por los del diseño; los personajes esperan su capa de sprites. Mientras tanto, el capítulo 8 se sigue puliendo como molde y el motor suma piezas en etapas pequeñas:

1. Indicadores: «!» sobre quien tiene algo que decir, marca del destino al tocar, menú de pausa y pistas (`hint`) por paso. *(hecho)*
2. Diálogos más accesibles (lector de pantalla, menos movimiento) y con pausas en la puntuación. *(hecho)*
3. Escena de los ángeles del capítulo 8: la cámara se acerca al ángel y se aleja para mostrar la multitud, y la luz sube de a poco. *(hecho)*
4. Motor: banderas, diálogos según banderas, elecciones, objetos, personajes que caminan o acompañan, acercar la cámara y varios mapas. *(hecho)* Después: personajes con vida (pasear, rutinas, animales y huir). *(hecho)*
5. Arte: mapas de Tiled (con bloques de colores mientras no hay arte), precarga y portada del capítulo. *(hecho)* Después: sprites de personajes y su manifiesto.
6. Sonido: música por momento y botón para silenciar.

**Plan B:** si no alcanza, los capítulos se publican de a poco (por ejemplo, del 1 al 4 el 16 de diciembre y uno nuevo cada día). Los capítulos que aún no existen se ven en el mapa como «Próximamente».

## 8. Pendientes

- Guion de los capítulos 4 a 7 y ★: diálogos y pasos, siguiendo el estándar de §3. El 7 tiene que calzar con el 9 (la posadera les deja el establo).
- Probar todos los capítulos en iPhone y Android: comodidad de tocar para caminar, tamaño del texto, duración real y que no vaya lento en un celular de gama baja.
- Tarjeta de la actividad en la página principal, cuando estén todos los capítulos (cerca del lanzamiento).
- Botón para silenciar el sonido, cuando haya sonido.
- Subir a la carpeta compartida el material de partida del mapa del capítulo 8 (`docs/novena/diseno/`: `01-tiles/greybox.png` y `09-mapas/cap08-campos/cap08-campos.tmx`).
- Carga, etapas siguientes: caché largo para `public/novena/` (archivos con versión en el nombre y cabeceras en `next.config.ts`), atlas de sprites por capítulo, aviso de peso en el validador y sonido comprimido que se carga por capítulo. Después, medir en celulares reales (tiempo hasta el primer diálogo, FPS al arrear ovejas, kB descargados).

## 9. Fuera de alcance por ahora

- Las oraciones de la novena.
- Guardar el avance dentro de un capítulo.
- Jugar en grupo, puntajes o cualquier cosa que necesite servidor.
- Inventario, dinero, combate o cualquier sistema que no sirva directamente a contar la historia.
- Imagen para compartir al terminar (se puede agregar después, como en el pasaporte y el reto).
