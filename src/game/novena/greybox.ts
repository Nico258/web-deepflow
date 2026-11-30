// Tileset provisional («greybox»): bloques de colores para cada letra del mapa en texto (spec 07 §4).
// Con él, todos los capítulos se dibujan como mapas de Tiled aunque todavía no tengan arte.
//
// Lo usan el motor (lo dibuja en memoria, no se descarga) y `scripts/novena-mapas.mjs`, que con
// él arma el .tmx de partida para quien diseña. Por eso no importa nada en tiempo de ejecución:
// el script lo carga directo con Node.

import type { TiledMap, TiledTileset } from "./tiled";

export const GREYBOX_TILE = 16;
const COLUMNS = 8;

/** Los bloques, en orden: su posición es su id dentro del tileset. */
const TILES = [
  "pasto",
  "pasto-matas",
  "camino",
  "puerta-corral",
  "piedra",
  "puerta-casa",
  "roca",
  "agua",
  "arbol",
  "arbusto",
  "cerca-horizontal",
  "cerca-vertical",
  "cerca-cruce",
  "fogata-1",
  "fogata-2",
] as const;
type TileName = (typeof TILES)[number];
const id = (name: TileName) => TILES.indexOf(name);

/** Propiedades de Tiled de cada bloque. `solido` tiene que calzar con las letras que no se pisan (map.ts). */
const PROPS: Partial<Record<TileName, Record<string, boolean | string>>> = {
  roca: { solido: true },
  agua: { solido: true },
  arbol: { solido: true },
  arbusto: { solido: true },
  "cerca-horizontal": { solido: true, puerta: "horizontal" },
  "cerca-vertical": { solido: true, puerta: "vertical" },
  "cerca-cruce": { solido: true },
  "fogata-1": { solido: true },
};
const FIRE_MS = 220;

const ROWS = Math.ceil(TILES.length / COLUMNS);
export const GREYBOX_SIZE = { width: COLUMNS * GREYBOX_TILE, height: ROWS * GREYBOX_TILE };

/** El tileset tal como va incrustado en un mapa de Tiled. */
export function greyboxTileset(image = "greybox.png", firstgid = 1): TiledTileset {
  return {
    firstgid,
    name: "greybox",
    image,
    imagewidth: GREYBOX_SIZE.width,
    imageheight: GREYBOX_SIZE.height,
    tilewidth: GREYBOX_TILE,
    tileheight: GREYBOX_TILE,
    tilecount: TILES.length,
    columns: COLUMNS,
    margin: 0,
    spacing: 0,
    tiles: TILES.flatMap((name, i) => {
      const props = PROPS[name];
      const tile = {
        id: i,
        ...(props && { properties: Object.entries(props).map(([n, value]) => ({ name: n, type: typeof value === "boolean" ? "bool" : "string", value })) }),
        ...(name === "fogata-1" && {
          animation: [
            { tileid: id("fogata-1"), duration: FIRE_MS },
            { tileid: id("fogata-2"), duration: FIRE_MS },
          ],
        }),
      };
      return props || tile.animation ? [tile] : [];
    }),
  };
}

/**
 * Arma un mapa de Tiled con el greybox a partir de las filas en letras: el suelo en `suelo`, y
 * árboles, arbustos, cercas y fogatas en `objetos`. Las demás capas van vacías, listas para el arte.
 */
export function lettersToTiled(rows: string[], image?: string): TiledMap {
  const width = Math.max(0, ...rows.map((r) => r.length));
  const grid = rows.map((r) => r.padEnd(width, "#").split(""));
  const height = grid.length;
  const at = (x: number, y: number) => grid[y]?.[x] ?? "#";
  const gid = (name: TileName) => id(name) + 1;
  const ground: number[] = [];
  const objects: number[] = [];
  grid.forEach((row, y) =>
    row.forEach((c, x) => {
      const groundOf: Record<string, TileName> = { ",": "camino", g: "puerta-corral", _: "piedra", d: "puerta-casa", "#": "roca", "~": "agua" };
      ground.push(gid(groundOf[c] ?? ((x * 7 + y * 13) % 5 === 0 && c === "." ? "pasto-matas" : "pasto")));
      const object: Record<string, TileName> = { T: "arbol", b: "arbusto", "*": "fogata-1" };
      if (c === "f") objects.push(gid(fenceAt(at, x, y)));
      else objects.push(object[c] ? gid(object[c]) : 0);
    }),
  );
  const empty = () => new Array<number>(width * height).fill(0);
  const layer = (lid: number, name: string, data: number[]) => ({ id: lid, name, type: "tilelayer" as const, width, height, x: 0, y: 0, opacity: 1, visible: true, data });
  return {
    type: "map",
    version: "1.10",
    tiledversion: "1.11.0",
    orientation: "orthogonal",
    renderorder: "right-down",
    width,
    height,
    tilewidth: GREYBOX_TILE,
    tileheight: GREYBOX_TILE,
    infinite: false,
    nextlayerid: 6,
    nextobjectid: 1,
    layers: [layer(1, "suelo", ground), layer(2, "detalles", empty()), layer(3, "objetos", objects), layer(4, "encima", empty()), { ...layer(5, "colision", empty()), visible: false }],
    tilesets: [greyboxTileset(image)],
  };
}

/** Qué tramo de cerca va en una casilla, según si sigue a los lados, arriba y abajo. */
function fenceAt(at: (x: number, y: number) => string, x: number, y: number): TileName {
  const h = at(x - 1, y) === "f" || at(x + 1, y) === "f";
  const v = at(x, y - 1) === "f" || at(x, y + 1) === "f";
  return h && v ? "cerca-cruce" : v ? "cerca-vertical" : "cerca-horizontal";
}

/** Si la cerca que pasa por una casilla va de arriba a abajo (para elegir el bloque de la puerta cerrada). */
export function fenceRunsVertically(at: (x: number, y: number) => string, x: number, y: number) {
  return fenceAt(at, x, y) === "cerca-vertical";
}

type Put = (x: number, y: number, rgb: number) => void;

/**
 * Dibuja el tileset píxel por píxel con `put` (lo que no se pinta queda transparente). Lo usa el
 * motor sobre un canvas y el script para escribir el PNG.
 */
export function paintGreybox(put: Put) {
  TILES.forEach((name, i) => {
    const ox = (i % COLUMNS) * GREYBOX_TILE;
    const oy = Math.floor(i / COLUMNS) * GREYBOX_TILE;
    const rect = (x: number, y: number, w: number, h: number, c: number) => {
      for (let py = y; py < y + h; py++) for (let px = x; px < x + w; px++) if (px >= 0 && py >= 0 && px < 16 && py < 16) put(ox + px, oy + py, c);
    };
    const circle = (cx: number, cy: number, r: number, c: number) => {
      for (let py = 0; py < 16; py++) for (let px = 0; px < 16; px++) if ((px + 0.5 - cx) ** 2 + (py + 0.5 - cy) ** 2 <= r * r) put(ox + px, oy + py, c);
    };
    const fill = (c: number) => rect(0, 0, 16, 16, c);
    const rails = (h: boolean, v: boolean) => {
      if (h) {
        rect(0, 6, 16, 2, 0x8a6239);
        rect(0, 11, 16, 2, 0x8a6239);
      }
      if (v) {
        rect(6, 0, 2, 16, 0x8a6239);
        rect(10, 0, 2, 16, 0x8a6239);
      }
      rect(6, 4, 4, 11, 0x6b4a2b);
    };
    const fire = (flame: number, core: number) => {
      circle(8, 9, 6, 0x5d5a55);
      circle(8, 8, 4, flame);
      circle(8, 9, 2, core);
    };
    switch (name) {
      case "pasto":
        return fill(0x6f9a4f);
      case "pasto-matas":
        fill(0x6f9a4f);
        rect(5, 9, 2, 3, 0x618a44);
        return rect(9, 7, 2, 3, 0x618a44);
      case "camino":
        return fill(0xb89c6a);
      case "puerta-corral":
        fill(0x997a4d);
        return rect(1, 1, 14, 14, 0xb89c6a);
      case "piedra":
        return fill(0xa9a294);
      case "puerta-casa":
        fill(0x8a6239);
        rect(2, 1, 12, 15, 0x6b4a2b);
        rect(4, 3, 8, 13, 0x8a6239);
        return rect(9, 9, 2, 2, 0xe8c26a);
      case "roca":
        fill(0x77736c);
        return rect(1, 1, 14, 5, 0x8c877f);
      case "agua":
        fill(0x3f73a6);
        rect(3, 6, 7, 1, 0x6b9bc9);
        return rect(8, 11, 5, 1, 0x6b9bc9);
      case "arbol":
        rect(6, 9, 4, 7, 0x6b4a2b);
        circle(8, 7, 7, 0x2f5a2a);
        return circle(6, 5, 3, 0x3d7034);
      case "arbusto":
        circle(8, 10, 6, 0x3f6e35);
        return circle(6, 8, 2, 0x4f8443);
      case "cerca-horizontal":
        return rails(true, false);
      case "cerca-vertical":
        return rails(false, true);
      case "cerca-cruce":
        return rails(true, true);
      case "fogata-1":
        return fire(0xe8862a, 0xffd36b);
      case "fogata-2":
        return fire(0xd9731f, 0xffe7a1);
    }
  });
}
