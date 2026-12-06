# 06 · Reto de 7 días: versión local (primer lanzamiento)

El reto «Hablo con Dios todos los días» sale **sin API ni base de datos**, igual que el Pasaporte del Cielo: todo se guarda en el navegador de cada persona. Esta spec describe cómo funciona esa versión y qué pasa en cada escenario. Las specs [02](02-reto-7-dias.md), [03](03-api.md) y [04](04-base-de-datos.md) siguen siendo la referencia para cuando exista el backend (muro, río del grupo, rachas, nickname).

Código: página en `src/app/hablo-con-dios/`, lógica en `src/hooks/use-challenge-progress.ts`, contenido en `src/data/challenges/oracion-7-dias.ts`. Monigote: opciones en `src/data/avatar.ts`, dibujo en `src/components/avatar-figure.tsx` y editor en `src/components/avatar-editor.tsx`.

## 1. Qué cambia frente a la spec 02

### Decidido

| Antes (spec 02, con API) | Ahora (versión local) | Por qué |
|---|---|---|
| Firma con nickname y token de dispositivo | Campo **Nombre** como en la cédula; si ya lo escribieron allí, aparece lleno | No hay servidor que necesite identificar a nadie |
| Muro del grupo y río del grupo | No existen | Requieren juntar datos de varias personas |
| Aviso de privacidad que se acepta | Nota informativa al final de la página | No se envían datos de la persona, no hay nada que aceptar |
| Escribir era opcional | **Escribir es obligatorio**, mínimo 15 caracteres (una frase corta) | El texto es la evidencia de que hubo conversación |
| Un día por fecha del calendario | **Guía sin fechas**: cada día se hace cuando la persona quiera, en el orden que quiera | El reto del 14 al 20 de noviembre de 2026 ya pasó; queda para repetirlo a su ritmo |
| Río personal en una lista de niveles | Ilustración del monigote de la persona en el río («Mi progreso») | Ocupa menos espacio y se entiende de un vistazo |
| — | Monigote personalizable: cabello, accesorio, tronco, piernas y zapatos | Que la imagen final se sienta propia |
| — | Imagen para compartir (1080 × 1920) con la profundidad alcanzada | Cierre del reto, igual que la descarga del pasaporte |

## 2. Reglas

### Decidido

- **Sin fechas.** Es una guía de 7 días: todos los días están abiertos siempre y se pueden hacer en cualquier orden. Si hoy hace el día 1, puede seguir con el 2 en dos días o en un mes.
- **Día sugerido.** El primer día sin completar lleva la etiqueta «Sigue» y es el que se abre al entrar. Después de guardar, la página se queda en el día guardado y ofrece «Ir al día N».
- **Guardar.** Hay que escribir al menos 15 caracteres; si no, el campo se marca y aparece el aviso. Con el mínimo se guarda directo, sin confirmación (ya no hay nada que se cierre).
- **Editar.** Lo guardado se puede editar siempre, con la misma validación. Se conserva la fecha en que se completó por primera vez, que se muestra como «Completaste este día el…» (hora de Bogotá).
- **Niveles** (spec 02 §5): 1 día = hasta los tobillos, 3 = rodillas, 5 = cintura, 7 = un río para nadar. El agua del dibujo sube con cada día, no solo al cambiar de nivel.
- **Monigote.** Desde «Personalizar» en «Mi progreso» se elige solo la ropa, con unas 6 opciones por parte:
  - **Cabello** (8 estilos, 5 colores), **accesorio** (7, uno a la vez), **tronco** (7 prendas, 6 colores), **piernas** (7 prendas, 6 colores; el jean siempre es azul) y **zapatos** (7).
  - La última opción de cada parte es de playa o piscina: gorro de natación (con su propio color), gafas de natación, camisa hawaiana, pantaloneta de baño y chanclas.
  - Por defecto: pelo corto, camiseta, jean y tenis. «Al azar» arma una combinación.
  - La **pose y la cara no se eligen**: cambian con el nivel. En la orilla está quieto, en los tobillos con las manos en la cintura, en las rodillas saluda, en la cintura abre los brazos y nadando celebra con los ojos cerrados.
  - Sin tonos de piel ni expresiones elegibles: la cara es blanca, como un monigote.
  - El agua es translúcida para que la ropa se siga viendo aunque quede sumergida.
- **Imagen.** Se habilita desde el primer día completado y muestra la profundidad alcanzada hasta ese momento. Sin días completados, «Compartir» y «Descargar» se ven en gris.
- **Tarjeta del inicio.** Los círculos de la tarjeta del reto se llenan con los días que la persona completó en ese navegador, con «A tu ritmo, cuando quieras», «Vas en N de 7 días» o «¡Completaste los 7 días!».

## 3. Qué se guarda y dónde

| Dato | Dónde | Clave |
|---|---|---|
| Días completados (fecha y texto) | `localStorage` | `deepflow:reto:oracion-7-dias:v3` → `entries` |
| Borradores sin guardar | `localStorage` | misma clave → `drafts` |
| Nombre escrito en el reto | `localStorage` | misma clave → `name` (`null` si nunca se escribió aquí) |
| Ropa del monigote | `localStorage` | misma clave → `avatar` (si falta o tiene valores desconocidos, se usa la básica) |
| Nombre de la cédula (solo lectura) | IndexedDB del pasaporte | `conexion-pasaporte` / `pasaporte-del-cielo-v1` |

No se usan cookies ni se envían datos de la persona. La imagen se genera en el navegador y solo sale si la persona la comparte o la descarga.

Lo único que sale son métricas anónimas: la visita a la página, los errores de JavaScript y un evento al completar un día (`reto_dia_completado`: qué día y cuántos lleva), para saber cómo se usa el reto. No lleva el nombre, el texto ni nada que una las visitas de una persona. Detalle en [00 §3](00-arquitectura.md), «Métricas anónimas».

## 4. Escenarios

| # | Escenario | Qué pasa |
|---|---|---|
| 1 | Entra por primera vez | Se abre el día 1 con «Sigue». Todos los días se pueden abrir y completar |
| 2 | Escribe y guarda un día | El óvalo se llena, el agua sube, el texto queda visible con «Editar» y aparece «Ir al día N» con el siguiente sin completar |
| 3 | Escribe pero no guarda y vuelve más tarde | El borrador sigue ahí (se guarda mientras escribe), sin importar cuántos días pasen |
| 4 | Hace los días en desorden | Funciona igual; «Sigue» marca siempre el primer día sin completar |
| 5 | Deja de entrar unos días | No pierde nada: retoma donde iba |
| 6 | Edita un día ya completado | Guarda los cambios y conserva la fecha original |
| 7 | Completa los 7 días | «Mi progreso» llega a «Un río para nadar» y ya no hay día sugerido |
| 8 | Aún no completa ningún día | No hay imagen; se explica que necesita al menos un día |
| 9 | Hizo el reto en noviembre (con fechas) | En el mismo navegador y la misma dirección, su progreso sigue igual (misma clave) y puede completar los días que le faltaron. En gcdeepflow.com empieza de cero: lo de web-deepflow.vercel.app no se trae |
| 10 | Abre el reto en otro navegador o celular | Empieza de cero: el progreso no se comparte entre navegadores |
| 11 | Abre el enlace desde WhatsApp o Instagram | Algunos navegadores internos de apps guardan aparte del navegador normal. Recomendación: abrirlo siempre en el mismo navegador |
| 12 | Usa una ventana de incógnito | Funciona, pero se pierde al cerrarla. Si el navegador no deja guardar, aparece un aviso en rojo |
| 13 | Borra los datos del navegador | Se pierde el progreso; no hay copia en ningún servidor |
| 14 | Usa Safari (iPhone) | Safari puede borrar datos de sitios que no se visitan en 7 días. La imagen descargada es la copia |
| 15 | Tiene el reto abierto en dos pestañas | Se sincronizan: lo que guarda una aparece en la otra, sin pisarse |
| 16 | Escribió su nombre en la cédula | Aparece en el reto. Si lo cambia aquí, queda propio del reto y la cédula no cambia. Si no lo toca, sigue el de la cédula |
| 17 | No escribe nombre | La imagen sale sin nombre |
| 18 | Nombre muy largo | En la imagen el tamaño de letra se reduce para que quepa |
| 19 | Comparte desde un celular | Se abre el menú de compartir del celular. Si el navegador no puede compartir archivos, la imagen se descarga |
| 20 | Pulsa «Borrar mi progreso» | Se borran días, textos y borradores de ese navegador; el nombre y la ropa del monigote se conservan |
| 21 | Datos guardados dañados o editados a mano | Se ignoran las partes que no tienen la forma esperada; el resto sigue funcionando |
| 22 | Sin internet | La página necesita conexión para abrirse; una vez abierta, guardar funciona sin internet |
| 23 | Nunca personaliza el monigote | Aparece con la ropa básica en la página y en la imagen |
| 24 | Ya había empezado antes de que existiera el monigote | Su progreso sigue igual; el monigote aparece con la ropa básica hasta que lo cambie |

## 5. Probar en local

Con `pnpm dev`, el botón «Borrar mi progreso» en «Mi progreso» deja el reto como nuevo. Ya no hay panel de fecha simulada: sin fechas, no hace falta.

## 6. Pendientes

- Las preguntas de los días 2 a 7 son una propuesta; deben confirmarse contra el PDF de diseño.
- Confirmar los textos de los versículos en la versión que use la iglesia (están en Reina-Valera 1960).
- La página está hecha para un solo reto. Para el siguiente, se agrega otro archivo en `src/data/challenges/` y su página.

## 7. Fuera de alcance por ahora

- Muro y río del grupo, rachas y nickname: llegan con la API (specs 02 a 04).
- Copia de seguridad o pasar el progreso a otro celular.
