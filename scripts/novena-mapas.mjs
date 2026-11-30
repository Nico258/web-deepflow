// Arma los mapas de Tiled de la novena a partir de los mapas en letras (spec 07 §4).
//
//   pnpm novena:mapas
//
// Para cada mapa de un capítulo que tenga `art: "nombre"`:
// - public/novena/mapas/<nombre>.json: el mapa que carga el juego, con los bloques de colores (greybox).
//   Si ese archivo ya tiene arte (usa otro tileset), no se toca.
// - docs/novena/diseno/09-mapas/<nombre>/<nombre>.tmx: el mapa de partida para quien diseña, con las
//   capas de la guía de arte y los bloques de colores. Se abre en Tiled. Si ya usa otro tileset, tampoco se toca.
// - docs/novena/diseno/01-tiles/greybox.png: los bloques de colores, para que el .tmx los encuentre.
// Las carpetas de docs/novena/diseno/ son las mismas de la carpeta compartida con quien diseña: se suben tal cual.
//
// Necesita Node 22.6 o más nuevo (lee los capítulos en TypeScript directamente).

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { deflateSync } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// Node 22.6 a 22.17 leen TypeScript solo con una opción: se vuelve a correr con ella.
if (!process.features.typescript && !process.env.NOVENA_MAPAS_TS) {
  const run = spawnSync(process.execPath, ["--experimental-strip-types", fileURLToPath(import.meta.url), ...process.argv.slice(2)], {
    stdio: "inherit",
    env: { ...process.env, NOVENA_MAPAS_TS: "1" },
  });
  process.exit(run.status ?? 1);
}
// Sin los avisos de Node sobre TypeScript y sobre cómo detecta los módulos.
process.removeAllListeners("warning");

const load = async (path) => {
  try {
    return await import(pathToFileURL(path).href);
  } catch (e) {
    console.error(`No se pudo leer ${relative(root, path)}. ¿Node 22.6 o más nuevo?\n`, e);
    process.exit(1);
  }
};

const { lettersToTiled, paintGreybox, GREYBOX_SIZE } = await load(join(root, "src/game/novena/greybox.ts"));

const chaptersDir = join(root, "src/data/novena/capitulos");
const mapsDir = join(root, "public/novena/mapas");
const kitDir = join(root, "docs/novena/diseno");
const write = (path, data) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data);
  console.log(`  ✓ ${relative(root, path)}`);
};

let count = 0;
for (const file of readdirSync(chaptersDir).filter((f) => f.endsWith(".ts")).sort()) {
  const chapter = (await load(join(chaptersDir, file))).default;
  const maps = [["main", chapter.map], ...Object.entries(chapter.maps ?? {})];
  for (const [id, map] of maps) {
    if (!map.art) continue;
    count++;
    console.log(`${file} · mapa «${id}» → ${map.art}`);
    const tiled = lettersToTiled(map.rows);

    const json = join(mapsDir, `${map.art}.json`);
    const current = existsSync(json) ? JSON.parse(readFileSync(json, "utf8")) : null;
    if (current?.tilesets?.some((ts) => !String(ts.image ?? "").endsWith("greybox.png")))
      console.log(`  · ${relative(root, json)} ya tiene arte: no se toca.`);
    else write(json, toJson(tiled));

    // Lo mismo con el .tmx: si quien diseña ya le puso su tileset (una imagen o un .tsx), es su trabajo.
    const tmx = join(kitDir, "09-mapas", map.art, `${map.art}.tmx`);
    const sources = existsSync(tmx) ? [...readFileSync(tmx, "utf8").matchAll(/\bsource="([^"]*)"/g)].map((m) => m[1]) : [];
    if (sources.some((s) => !s.endsWith("greybox.png"))) console.log(`  · ${relative(root, tmx)} ya tiene arte: no se toca.`);
    else write(tmx, toTmx(tiled, "../../01-tiles/greybox.png"));
  }
}
if (!count) console.log("Ningún mapa tiene `art`: no hay nada que armar.");
else write(join(kitDir, "01-tiles", "greybox.png"), greyboxPng());

/** JSON como lo exporta Tiled, con cada capa en una línea para que los cambios se lean bien. */
function toJson(map) {
  const rows = [];
  const text = JSON.stringify(
    map,
    (key, value) => {
      if (key !== "data" || !Array.isArray(value)) return value;
      rows.push(value.join(","));
      return `@@${rows.length - 1}@@`;
    },
    1,
  );
  return text.replace(/"@@(\d+)@@"/g, (_, i) => `[${rows[Number(i)]}]`) + "\n";
}

/** El mismo mapa en el formato de Tiled (.tmx), con el tileset incrustado y las capas en CSV. */
function toTmx(map, image) {
  const esc = (v) => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const ts = map.tilesets[0];
  const tiles = (ts.tiles ?? [])
    .map((t) => {
      const props = t.properties?.length
        ? `\n   <properties>\n${t.properties.map((p) => `    <property name="${esc(p.name)}"${p.type === "bool" ? ' type="bool"' : ""} value="${esc(p.value)}"/>`).join("\n")}\n   </properties>`
        : "";
      const anim = t.animation?.length ? `\n   <animation>\n${t.animation.map((f) => `    <frame tileid="${f.tileid}" duration="${f.duration}"/>`).join("\n")}\n   </animation>` : "";
      return `  <tile id="${t.id}">${props}${anim}\n  </tile>`;
    })
    .join("\n");
  const layers = map.layers
    .map((l) => {
      const csv = [];
      for (let y = 0; y < map.height; y++) csv.push(l.data.slice(y * map.width, (y + 1) * map.width).join(","));
      return ` <layer id="${l.id}" name="${esc(l.name)}" width="${map.width}" height="${map.height}"${l.visible === false ? ' visible="0"' : ""}>\n  <data encoding="csv">\n${csv.join(",\n")}\n</data>\n </layer>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<map version="1.10" tiledversion="1.11.0" orientation="orthogonal" renderorder="right-down" width="${map.width}" height="${map.height}" tilewidth="${map.tilewidth}" tileheight="${map.tileheight}" infinite="0" nextlayerid="${map.layers.length + 1}" nextobjectid="1">
 <tileset firstgid="${ts.firstgid}" name="${esc(ts.name)}" tilewidth="${ts.tilewidth}" tileheight="${ts.tileheight}" tilecount="${ts.tilecount}" columns="${ts.columns}">
  <image source="${esc(image)}" width="${ts.imagewidth}" height="${ts.imageheight}"/>
${tiles}
 </tileset>
${layers}
</map>
`;
}

/** El greybox como PNG (RGBA, sin dependencias). */
function greyboxPng() {
  const { width, height } = GREYBOX_SIZE;
  const px = Buffer.alloc(width * height * 4);
  paintGreybox((x, y, rgb) => {
    const i = (y * width + x) * 4;
    px[i] = rgb >> 16;
    px[i + 1] = (rgb >> 8) & 0xff;
    px[i + 2] = rgb & 0xff;
    px[i + 3] = 255;
  });
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) px.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, sum]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", header), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
