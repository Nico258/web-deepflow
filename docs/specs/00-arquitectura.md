# 00 · Arquitectura

Visión general, decisiones transversales y despliegue. Las demás specs remiten aquí para identidad, privacidad y operación.

> Cómo leer esto: cada sección separa lo **Decidido** (con su razón), lo **Recomendado** (se puede cambiar con criterio) y lo **Abierto** (falta decidir). Si encuentras algo mejor que lo recomendado, apártate y deja anotado por qué.

## 1. Punto de partida (lo que hay hoy en el repo)

| Aspecto | Hoy |
|---|---|
| Framework | Next.js 16 (App Router) + React 19 + TypeScript + Tailwind 4, gestionado con pnpm |
| Rutas | Solo `/` (`src/app/page.tsx`), que monta `PassportApp` (la actividad «Cédula del Cielo») |
| Estado | Solo en el dispositivo: IndexedDB mediante `src/hooks/use-passport-storage.ts`. Sin cuentas, sin servidor, sin cookies |
| Estilo | CSS escrito a mano en `src/app/globals.css` (clases como `.topbar`, `.brand`, `.primary-btn`, `.secondary-btn`); Tailwind está importado pero casi no se usa. Fuentes `Playfair Display` (`--font-display`), `Caveat Brush` (`--font-script`) y `Nunito` (`--font-ui`). Colores base: `--navy #173b5c`, `--sky #5b91b8`, `--gold #c69a4a` |
| Contenido | Datos estáticos en `src/data/` (`stamps.ts`, `themes.ts`, `badges.ts`) |
| Documentación | `README.md` y `pasaporte-specs.md` en la raíz (no existía carpeta `docs/`; se creó `docs/specs/`) |

Dos consecuencias que conviene tener presentes:

- El front **no es React «puro»** sino Next.js. No cambia la arquitectura (sigue siendo un front que consume una API), pero sí el despliegue: Vercel lo soporta de forma nativa, sin necesidad de exportarlo a HTML estático. Ver §5.
- El `README.md` actual dice «No hay base de datos ni cuentas en esta versión» y la sección de privacidad del pasaporte afirma que no se envía nada a ningún servidor. Eso seguirá siendo cierto **para el pasaporte** (sigue siendo local), pero habrá que actualizar ambos textos cuando se implemente esta etapa. El propio README ya advierte que una capa remota requiere revisar la política de datos.

## 2. Visión general

Flujo: **Front (Next.js) → API en Go → Postgres en Supabase**.

```mermaid
flowchart LR
  subgraph Cliente
    F["Front Next.js<br/>Vercel (Hobby) + CDN"]
    N["Navegador<br/>localStorage / IndexedDB<br/>token y diario privado"]
  end
  L["Líderes<br/>moderan con clave admin"]

  subgraph API["API Go · /v1 (HTTPS + JSON)"]
    M["Middleware<br/>CORS, rate limit, token"]
    H["Handlers REST<br/>identidad, reto y check-ins"]
    D["Lógica de dominio<br/>rachas y día en Bogotá"]
    M --> H --> D
  end

  P[("Postgres (Supabase)<br/>pooler, migraciones, backups")]
  G["GitHub Actions<br/>ping de salud + pg_dump"]

  F --> N
  F -->|"fetch + Bearer token"| M
  L -->|"Bearer clave admin"| M
  D --> P
  G -->|"GET /v1/health"| M
  G -->|"pg_dump"| P
```

El diagrama es el del primer lanzamiento: identidad y reto de 7 días. Las **peticiones de oración** son una funcionalidad completamente distinta y posterior ([05](05-peticiones-de-oracion.md)); cuando existan, serán un módulo aparte dentro de la misma API que solo comparte la identidad.

### Decidido

- **La API en Go es el único acceso a la base.** El front nunca habla con Supabase; Supabase es solo Postgres. *Razón:* validación, rate limit y reglas de rachas viven en un solo lugar.
- **API versionada bajo `/v1`**, JSON sobre HTTPS, con tres capas: middleware (CORS con lista de orígenes, rate limit, validación del token), handlers REST y lógica de dominio (rachas, cálculo del día). Detalle en [03-api.md](03-api.md).
- **El servidor define «hoy»**, en `America/Bogota`. No se confía en el reloj del dispositivo. *Razón:* si el cliente decide el día, cualquiera puede marcar días futuros o cambiar el reloj.
- **Muro del grupo por consulta periódica** (cada 30–60 s), sin websockets. *Razón:* con ~50 personas no justifica la complejidad ni el costo de conexiones persistentes.
- **Los líderes moderan por la misma API**, con una clave de administrador.
- **Migraciones versionadas en el repositorio.**
- **Desarrollo con Postgres local**, no con un segundo proyecto de Supabase.

### Recomendado

- Mantener Next.js (no migrar a Vite/SPA): ya existe, hay una ruta funcionando y Vercel lo despliega sin configuración. Las páginas nuevas pueden ser Server Components estáticos con «islas» de cliente (`"use client"`) para lo que habla con la API.
- Configurar la URL de la API con una variable pública (`NEXT_PUBLIC_API_URL`) para poder apuntar a local, preview o producción.
- Añadir una cabecera de seguridad básica (CSP) en el front: el token vive en `localStorage` y la defensa contra XSS es no cargar scripts de terceros (hoy solo los de métricas, Vercel y Umami: §3, «Métricas anónimas»; la CSP tendría que permitirlos).

### Abierto

- Rutas definitivas del sitio (el pasaporte hoy vive en `/`; la nueva página principal lo desplaza). Propuesta y pregunta en [01-pagina-principal.md](01-pagina-principal.md).

## 3. Identidad y privacidad (transversal)

Las demás specs se refieren a esta sección.

### Decidido

| Tema | Decisión | Razón |
|---|---|---|
| Identidad | Sin login tradicional, sin contraseña y con el mínimo de datos. Cada persona tiene solo un **nickname único**. **No se guarda nombre de pila ni ningún otro dato personal** | Mínimo de datos necesario para que el muro tenga sentido, y la menor fricción posible para entrar |
| Registro = compromiso | En la página del reto, **«firmar» el compromiso es escribir el nickname**. No hay firma aparte | Un solo paso para entrar |
| Formato del nickname | **3 a 7 caracteres**: letras minúsculas sin tilde, números y guion bajo (`a-z`, `0-9`, `_`). La API lo pasa a minúsculas antes de validarlo | Tan corto que no cabe un nombre completo, lo que protege la identidad (también la de los menores) |
| Nicknames vulgares | La API **rechaza nicknames con contenido vulgar u ofensivo** con una lista de palabras bloqueadas (detalle en [03 §5](03-api.md)). Lo que se cuele lo quita un líder | Que el muro, que lo ve todo el grupo, no muestre nada ofensivo |
| Autenticación | Al registrarse la API genera un **token aleatorio** que se guarda en el dispositivo (`localStorage`); en la base solo queda su **hash** | El dispositivo queda identificado sin pedir contraseña |
| Acceso al grupo | **Entrada libre, sin código de invitación.** Hay una sola comunidad y no existe el concepto de grupo en la base | Simplicidad: una tabla de grupos con una sola fila no aporta nada. Si algún día hay varios, se agrega de forma aditiva |
| Sin código de recuperación | **No se implementa por ahora** | La menor fricción posible: sin contraseñas ni códigos que guardar |
| Liberar nicknames | **Permitido:** un líder puede borrar una cuenta para liberar su nickname | Salida para quien perdió el celular o para quitar un nickname inapropiado |
| Datos y menores | En el grupo **hay menores de edad**. El servidor guarda solo el nickname (máx. 7 caracteres) y la participación en el reto: ni nombres, ni respuestas, ni contacto. Con eso el dato no permite saber quién es la persona fuera del grupo | Reducir al mínimo lo que se guarda |
| Aceptación del aviso | **Cada persona acepta el aviso de privacidad al completar su primer día** (que es cuando queda inscrita en el reto, [02 §3](02-reto-7-dias.md)) | Aceptar en el mismo momento en que empieza a participar, sin pasos extra |
| Contenido íntimo | El texto de «Mi conversación con Dios» **se guarda solo en el dispositivo**. El servidor guarda únicamente que el día se completó y si la persona escribió o no | Es lo más íntimo del reto |
| Transparencia | Debe haber un **aviso corto** de qué se guarda y para qué, y una **forma de pedir el borrado** de la cuenta | Buena práctica, y necesaria para que la aceptación tenga sentido |
| Responsable de los datos | **Los líderes del grupo DeepFlow.** El aviso no da nombres ni teléfonos: dice que, para borrar la cuenta o resolver dudas, se escriba a un líder del grupo por el grupo de WhatsApp | En un grupo de ~50 personas todos saben quiénes son los líderes; así queda claro a quién acudir sin publicar datos de nadie |
| Métricas anónimas | El sitio cuenta visitas por página (**Vercel Web Analytics**) y algunos eventos de la novena y el reto (**Umami**, `src/lib/metricas.ts`). Ninguno usa cookies ni `localStorage`, así que **no hace falta banner de consentimiento**. **Nunca** se envía texto escrito por la persona (nombre, lo que escribe) ni un identificador propio que una sus visitas. Umami solo mide en el dominio real. Los eventos de la novena están en [07 §6](07-novena-interactiva.md) y el del reto en [06 §3](06-reto-version-local.md). Las notas de privacidad no las anuncian (son anónimas y solo harían ruido), pero tampoco deben decir que no se envía nada. Vercel y Umami reciben la IP pero no la guardan, así que **nada de esto son datos personales**: da igual si quien juega es menor (el sitio también se comparte fuera del grupo), y no hace falta autorización ni política de datos. Si un evento llegara a identificar a alguien, esto se revisa | Saber cuánta gente juega y termina, y dónde se traba, sin tratar datos personales |
| Dónde va el aviso | **Solo en la página del reto**, que es la única que envía datos al servidor: visible al escribir el nickname y en el momento de aceptarlo al completar el primer día. La página principal no guarda nada, y el pasaporte guarda todo en el celular y ya tiene su propio aviso | Mostrarlo donde y cuando se recogen los datos |

### Recomendado

- **Al elegir el nickname**, sugerir en pantalla que no sea el nombre real, ya que el muro lo ve todo el grupo.
- **Decir con claridad** al registrarse que las conversaciones escritas viven solo en ese celular y navegador.
- **Dónde guardar qué en el dispositivo:** el token en `localStorage` (es lo decidido; acceso síncrono y simple). Los borradores de texto pueden seguir el patrón que ya usa el pasaporte (IndexedDB, ver `use-passport-storage.ts`). Es una recomendación, no una exigencia: si todo cabe cómodamente en `localStorage`, úsese solo ese.
- **Borrado:** `DELETE /v1/me` para quien conserva su dispositivo; para quien lo perdió, que un líder lo borre (directamente en la base mientras no exista ruta de administración).
- El aviso puede cubrir: qué se guarda en el servidor (nickname, qué días se completaron, si se escribió), qué **no** se guarda (el texto ni el nombre), quién lo ve (el grupo ve nickname, nivel y racha si la persona aparece en el muro; los líderes tienen acceso técnico), cómo borrar la cuenta y a quién escribir. Texto de ejemplo:

  > «Solo guardamos tu nickname y qué días completaste; lo que escribes se queda en tu celular. El grupo ve tu nickname, tu nivel del río y tu racha. Si quieres borrar tu cuenta o tienes alguna pregunta, escríbele a un líder del grupo DeepFlow por el grupo de WhatsApp.»
- Como la API usa `Authorization: Bearer` (no cookies), no hay riesgo de CSRF; sí hay que cuidar XSS (ver §2).

### Decidido: nickname que ya existe

**El nickname va atado a su token.** Si alguien escribe un nickname que ya existe y no tiene el token de esa cuenta, la API lo **rechaza** con `409` y el mensaje «Ese nickname no está disponible». Si lo escribe desde el dispositivo que ya tiene el token de esa cuenta, simplemente sigue dentro de su cuenta.

*Razón:* el muro muestra todos los nicknames; si escribir uno existente diera acceso a la cuenta, cualquiera podría marcar días, ocultar del muro o borrar la cuenta de otra persona. A cambio, quien pierde el celular pierde su cuenta: elige otro nickname o pide a un líder que libere el suyo.


## 4. Operación en capa gratuita

### Decidido

- **Supabase pausa el proyecto tras 7 días sin peticiones a la base.** Hace falta una tarea programada que llame cada 2–3 días a `GET /v1/health`, que debe **consultar la base** (un `SELECT 1` basta).
- **Backups son responsabilidad nuestra:** un `pg_dump` programado.
- La API se conecta **por el pooler de Supabase**.
- API y base en la **misma zona geográfica**.

### Recomendado

| Tema | Propuesta y razón |
|---|---|
| Tarea programada | GitHub Action con `schedule` (cron) que hace `curl` al health. Ojo: en repos con 60 días sin actividad, GitHub desactiva los cron; conviene un aviso o revisar de vez en cuando |
| Pooler | La conexión directa de Supabase suele ser solo IPv6 en el plan gratis, así que el pooler no es solo buena práctica sino necesidad práctica (verificarlo al configurar). Con el pooler en modo transacción, el driver de Go no debe usar sentencias preparadas persistentes (en `pgx`: modo de ejecución simple). Para migraciones y `pg_dump` conviene el pooler en modo sesión |
| Backups | `pg_dump` en otro cron de GitHub Actions. **El volcado contiene nicknames (e historial de participación):** no subirlo como artefacto público; guardarlo en un lugar privado con retención corta. Probar una restauración al menos una vez |
| Seguridad en Supabase | Las tablas del esquema `public` quedan expuestas por la API automática de Supabase (PostgREST). Como nadie debe usarla: activar **RLS en todas las tablas sin políticas** y/o desactivar esa API, y conectar la API Go con un rol dedicado |
| Secretos | Cadena de conexión y clave de administrador, solo como variables de entorno del hosting y secretos de GitHub; nunca en el repo (`.env*` ya está en `.gitignore`) |
| Desarrollo | Postgres local (por ejemplo con Docker Compose en el repo) y las mismas migraciones |

### Abierto

- Dónde se guardan los volcados (ver arriba) y por cuánto tiempo.
- Región concreta (ver §5).

## 5. Despliegue

### Front

**Decidido:** Vercel, plan Hobby (válido porque el uso es no comercial).

**Recomendado:** desplegar el proyecto Next.js tal cual. Para páginas que dependen de la API, el contenido dinámico se pide desde el navegador. Si algún día se quisiera un sitio 100 % estático, `output: "export"` es posible porque el front no necesita servidor propio, pero hoy no aporta nada.

### API

| | Google Cloud Run (recomendada) | Render (plan gratis) |
|---|---|---|
| Capa gratuita | Amplia; escala a cero (verificar cifras vigentes antes de decidir) | Gratis, pero el servicio **duerme tras 15 min sin tráfico** y tarda cerca de un minuto en despertar |
| Arranque | Go arranca rápido; el primer request tras dormir es tolerable | Un minuto de espera es mala experiencia para quien abre el reto por la mañana |
| Requisitos | **Cuenta de facturación con tarjeta**; la capa gratuita aplica a ciertas regiones de EE. UU. | Sin tarjeta |
| Riesgo | Si se excede la capa, se cobra: conviene **alerta de presupuesto** y limitar el máximo de instancias | Casi ninguno de costo; el costo es la espera |
| Empaquetado | Contenedor (Dockerfile mínimo con binario estático de Go) | Contenedor o build desde el repo |
| Rate limit en memoria | Es por instancia: limitar `max-instances` (1–3) mantiene el límite útil | Una sola instancia: sin problema |

**Recomendado:** Cloud Run en una región EE. UU. de capa gratuita, con Supabase en una región cercana de EE. UU. (la costa este es la más próxima a Colombia en latencia razonable); `min-instances: 0`; alerta de presupuesto.

**Delegado:** la elección final entre Cloud Run y Render la toma quien tiene a cargo el despliegue. Si el grupo no tiene a quién dejar una tarjeta registrada, Render es la salida sencilla; el costo es el arranque en frío. Esta decisión no cambia el código, solo el despliegue. Con Render, conviene despertar el servicio antes de la reunión del sábado 14, cuando todos se registrarán a la vez.

Nota técnica independiente del hosting: la API debe calcular fechas con `America/Bogota`. En contenedores mínimos puede faltar la base de zonas horarias; en Go se resuelve incrustándola (`import _ "time/tzdata"`).

## 6. Fuera de alcance por ahora

- **Peticiones de oración** (funcionalidad aparte y posterior; [05](05-peticiones-de-oracion.md)).
- Código de recuperación de cuenta.
- Notificaciones push y correo.
- Websockets o tiempo real.
- Login con correo, redes sociales o contraseña.
- Segundo entorno de Supabase, staging separado, observabilidad avanzada.
- Panel visual para líderes (se moderará con la clave de administrador; ver [03-api.md](03-api.md)).
- Soporte sin conexión (PWA) y sincronización del pasaporte entre dispositivos.
