// Mapas de Tiled (spec 07 §4): el formato JSON que exporta Tiled y lo que el juego lee de él.
// Sin Phaser, para que lo usen el motor, el validador y las pruebas fuera del navegador.
//
// El mapa en letras del capítulo sigue mandando en el juego (qué se pisa, la puerta del corral,
// las fogatas). El mapa de Tiled es cómo se ve: el validador revisa que lo sólido calce con las letras.

/** Una propiedad personalizada de Tiled («solido», «puerta»…). */
export type TiledProperty = { name: string; type?: string; value: unknown };

export type TiledTile = {
  id: number;
  properties?: TiledProperty[];
  /** Cuadros de la animación, con el id del bloque dentro del tileset. */
  animation?: { tileid: number; duration: number }[];
  /** En un tileset de imágenes sueltas (piezas grandes), la imagen de este bloque. */
  image?: string;
  imagewidth?: number;
  imageheight?: number;
};

export type TiledTileset = {
  firstgid: number;
  name: string;
  /** Si el tileset no está incrustado en el mapa, Tiled pone aquí la ruta al archivo. */
  source?: string;
  /** Tileset de una sola imagen (la grilla de bloques). Sin `image`, es de imágenes sueltas. */
  image?: string;
  imagewidth?: number;
  imageheight?: number;
  tilewidth: number;
  tileheight: number;
  tilecount: number;
  columns: number;
  margin?: number;
  spacing?: number;
  tiles?: TiledTile[];
};

export type TiledObject = { id: number; gid?: number; x: number; y: number; width: number; height: number; visible?: boolean };

export type TiledLayer = {
  id: number;
  name: string;
  type: "tilelayer" | "objectgroup" | "imagelayer" | "group";
  visible?: boolean;
  width?: number;
  height?: number;
  /** Ids globales de los bloques, fila por fila (0 = vacío). Los bits altos dicen si está espejado. */
  data?: number[];
  /** Solo si se cambió el formato de capa: el juego no lo lee (tiene que quedar en CSV). */
  encoding?: string;
  compression?: string;
  objects?: TiledObject[];
  layers?: TiledLayer[];
};

export type TiledMap = {
  width: number;
  height: number;
  tilewidth: number;
  tileheight: number;
  infinite?: boolean;
  orientation?: string;
  layers: TiledLayer[];
  tilesets: TiledTileset[];
  [extra: string]: unknown;
};

/** Capas que lee el juego, de abajo hacia arriba (guía de arte §7). */
export const LAYERS = ["suelo", "detalles", "objetos", "encima", "colision"] as const;

/** Dónde están los mapas con arte (`public/novena/mapas/<nombre>.json`). */
export const artMapUrl = (name: string) => `/novena/mapas/${name}.json`;
/**
 * Dónde están las imágenes de los tilesets: se buscan por nombre de archivo en `public/novena/tiles/`,
 * sea cual sea la carpeta desde donde las usaba Tiled.
 */
export const tileImageUrl = (path: string) => `/novena/tiles/${fileName(path)}`;
export const fileName = (path: string) => path.split(/[\\/]/).pop() ?? path;

/** El tileset provisional de cuadros de colores no se descarga: el motor lo dibuja (greybox.ts). */
export const GREYBOX_IMAGE = "greybox.png";
export const isGreybox = (path: string | undefined) => !!path && fileName(path) === GREYBOX_IMAGE;

/** Bits altos de un id global: espejado horizontal, vertical y en diagonal. */
export const FLIP_X = 0x80000000;
export const FLIP_Y = 0x40000000;
const GID_MASK = 0x1fffffff;
export const gidOf = (raw: number) => (raw >>> 0) & GID_MASK;

/** El tileset al que pertenece un id global. */
export function tilesetOf(map: TiledMap, gid: number): TiledTileset | undefined {
  let found: TiledTileset | undefined;
  for (const ts of map.tilesets) if (ts.firstgid <= gid && (!found || ts.firstgid > found.firstgid)) found = ts;
  return found;
}

/** Las propiedades de un bloque, por id global. */
export function propsOf(map: TiledMap, gid: number): Record<string, unknown> {
  const ts = tilesetOf(map, gid);
  const tile = ts?.tiles?.find((t) => t.id === gid - ts.firstgid);
  return Object.fromEntries((tile?.properties ?? []).map((p) => [p.name, p.value]));
}

/** Las capas de bloques con ese nombre (Tiled deja repetir nombres). */
export const tileLayers = (map: TiledMap, name: string) => map.layers.filter((l) => l.type === "tilelayer" && l.name === name);

/**
 * Casillas sólidas según Tiled, como índices `y * ancho + x`: las que tienen en cualquier capa un bloque
 * con la propiedad `solido`, y las que tienen cualquier bloque en la capa `colision`.
 */
export function solidCells(map: TiledMap): Set<number> {
  const solid = new Set<number>();
  const cache = new Map<number, boolean>();
  const isSolid = (gid: number) => {
    if (!cache.has(gid)) cache.set(gid, propsOf(map, gid).solido === true);
    return cache.get(gid)!;
  };
  for (const layer of map.layers) {
    if (layer.type !== "tilelayer" || !layer.data) continue;
    layer.data.forEach((raw, i) => {
      const gid = gidOf(raw);
      if (gid && (layer.name === "colision" || isSolid(gid))) solid.add(i);
    });
  }
  return solid;
}

/** Las imágenes que hay que descargar para dibujar el mapa (sin el greybox), por nombre de archivo. */
export function imageFiles(map: TiledMap): string[] {
  const files = new Set<string>();
  for (const ts of map.tilesets) {
    if (ts.image && !isGreybox(ts.image)) files.add(fileName(ts.image));
    for (const t of ts.tiles ?? []) if (t.image && !isGreybox(t.image)) files.add(fileName(t.image));
  }
  return [...files];
}

/**
 * El bloque de la puerta cerrada del corral: el que tiene la propiedad `puerta`. Si hay uno por
 * orientación, su valor dice cuál es (`vertical` u `horizontal`); si no, sirve para las dos.
 */
export function gateGid(map: TiledMap, orientation: "vertical" | "horizontal"): number | undefined {
  let any: number | undefined;
  for (const ts of map.tilesets)
    for (const t of ts.tiles ?? []) {
      const value = t.properties?.find((p) => p.name === "puerta")?.value;
      if (value === undefined || value === false || value === "") continue;
      if (value === orientation) return ts.firstgid + t.id;
      if (value === true || (value !== "vertical" && value !== "horizontal")) any ??= ts.firstgid + t.id;
    }
  return any;
}

/** Animaciones de los bloques, por id global: cada cuadro con su id global y su duración. */
export function animations(map: TiledMap): Map<number, { gid: number; ms: number }[]> {
  const anims = new Map<number, { gid: number; ms: number }[]>();
  for (const ts of map.tilesets)
    for (const t of ts.tiles ?? [])
      if (t.animation?.length) anims.set(ts.firstgid + t.id, t.animation.map((f) => ({ gid: ts.firstgid + f.tileid, ms: Math.max(16, f.duration) })));
  return anims;
}
