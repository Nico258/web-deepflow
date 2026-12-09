# Pasaporte del Cielo

Primera versión de la actividad del grupo Conexión. Aplicación web con Next.js App Router, React, TypeScript y Tailwind CSS.

## Ejecutar en desarrollo

Requiere Node.js 20.9 o posterior.

```bash
pnpm install
pnpm dev
```

Abre `http://localhost:3000`.

Para compilar una versión de producción, ejecuta `pnpm build`; para servirla, ejecuta `pnpm start`.

Si cambias algo de la novena «Camino a Belén» (`/novena`), corre también `pnpm test:novena` antes de subir el cambio: valida los capítulos y los recorre de punta a punta en escritorio y en celular. No se ejecuta solo con el build. La primera vez hay que instalar el navegador de las pruebas con `pnpm exec playwright install chromium`, o usar uno ya instalado con `PW_CHANNEL=msedge` (ver `docs/specs/07-novena-interactiva.md` §3).

Para armar los mapas de Tiled de la novena a partir de los mapas en letras, y el archivo de partida que se le pasa a quien diseña, ejecuta `pnpm novena:mapas` (requiere Node.js 22.6 o posterior; ver la spec 07 §4).

## Estructura

- `src/app`: rutas y estilos globales.
- `src/app/page.tsx`: página principal del grupo.
- `src/app/quienes-somos`: página con la identidad y el equipo de DeepFlow.
- `src/app/cedula-del-cielo`: actividad del pasaporte.
- `src/components`: interfaz del editor del pasaporte y componentes de la página principal.
- `src/data`: contenido de los doce sellos y sus versículos (Nueva Traducción Viviente, © Tyndale House Foundation; la web muestra ese aviso junto a cada versículo).
- `src/data/themes.ts`: paletas completas del pasaporte (borde, tinta, papel, líneas y acentos).
- `src/data/badges.ts` y `src/components/badge-icon.tsx`: las imágenes de «Tus gustos» (hasta 2 por pasaporte).
- `src/app/novena`, `src/components/novena`, `src/game/novena` y `src/data/novena`: la novena «Camino a Belén» (página, interfaz, motor del juego y capítulos).
- `public/novena/mapas` y `public/novena/tiles`: mapas de Tiled de la novena y las imágenes de sus tilesets.
- `scripts/novena-mapas.mjs`: arma esos mapas (`pnpm novena:mapas`). Deja en `docs/novena/diseno` el material de partida para quien diseña.
- `tests/novena`: pruebas automáticas de la novena (`pnpm test:novena`).
- `pasaporte-specs.md`: especificaciones funcionales de la actividad.
- `docs/specs/01-pagina-principal.md`: alcance de la página principal.
- `docs/specs/07-novena-interactiva.md`: la novena: motor, formato de un capítulo, mapas, arte y plan de trabajo.

La página principal vive en `/`, la presentación del grupo en `/quienes-somos` y el pasaporte en `/cedula-del-cielo`. El pasaporte se dibuja en un lienzo fijo de 750 × 1500 px (constante `PASSPORT_H` en `passport-app.tsx`) que se escala a la pantalla, así la vista previa y la imagen exportada son idénticas.

El progreso se conserva en IndexedDB en el navegador del dispositivo. Las fotos no se envían a ningún servicio. El reparto aleatorio de sobres se crea una vez y también queda guardado localmente. No hay base de datos ni cuentas en esta versión.

La interfaz y la lógica están separadas por responsabilidad para que el sitio pueda incorporar después nuevas rutas y actividades. Si en otra etapa se requiere sincronización o participación compartida, se podrá añadir una capa de almacenamiento remoto (por ejemplo, Supabase) sin convertir el estado local actual en una dependencia de ese servicio.

## Privacidad

Todo se guarda solo en el navegador del dispositivo (IndexedDB y `localStorage`). La app no usa cookies ni anuncios (las tipografías se descargan al compilar y se sirven desde el mismo sitio), y no envía nombre, foto, sellos ni lo que se escribe a ningún servidor. Esos datos solo salen del dispositivo cuando la persona descarga o comparte la imagen. Al final de cada actividad hay un aviso breve que lo explica.

### Métricas anónimas

Para saber cuánta gente usa cada actividad y cuánta termina la novena, el sitio manda métricas **anónimas y sin cookies**, por eso no hace falta banner de consentimiento:

- **Vercel Web Analytics** (`<Analytics />` en `src/app/layout.tsx`): visitas por página.
- **Umami Cloud** (el `<Script>` de `layout.tsx` y `src/lib/metricas.ts`): capítulos de la novena iniciados, completados y dejados a medias (con el paso), errores de carga y de JavaScript, y días completados del reto. Solo mide en gcdeepflow.com (`data-domains`), no en las vistas previas. En `pnpm dev` ninguno de los dos se carga.

Como cualquier sitio, Vercel y Umami reciben la IP y el navegador de cada visita. No guardan la IP: la usan para saber el país y armar un identificador anónimo que se renueva solo (cada día en Vercel, cada mes en Umami). Así nada de lo que se mide permite saber quién es la persona: no son datos personales, y por eso no importa la edad de quien juegue (el sitio también se comparte fuera del grupo, y puede haber menores) ni hace falta autorización ni política de tratamiento de datos.

Reglas para cualquier evento nuevo: **nunca** mandar texto escrito por la persona ni un identificador propio que una visitas, y agregarlo a la lista de eventos de `metricas.ts` y de la spec que corresponda. Si algún día se guarda o se envía algo que identifique a una persona, esto cambia: hace falta política de tratamiento de datos y autorización, la de los padres en el caso de los menores.
