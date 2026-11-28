import * as Phaser from "phaser";
import { GREYBOX_SIZE, paintGreybox } from "./greybox";
import { FLIP_X, FLIP_Y, animations, fileName, gidOf, tileLayers, tilesetOf, type TiledMap } from "./tiled";

// Dibuja un mapa de Tiled (spec 07 §4) con las capas de la guía de arte §7:
// - `suelo` y `detalles`: capas de bloques debajo de todo.
// - `objetos`: cada bloque (y cada pieza suelta de una capa de objetos con ese nombre) es una imagen
//   ordenada con los personajes según su borde de abajo, para pasar por delante o por detrás.
// - `encima`: tapa a los personajes (copas de árboles, techos), debajo de la luz de noche.
// - `colision`: no se dibuja.
// Los bloques con animación en Tiled se animan solos.

/** Profundidad desde la que van la luz y lo que flota; los personajes van de 10 en adelante según su altura. */
export const DEPTH_TOP = 100_000;
const DEPTH_ABOVE = DEPTH_TOP - 1;

/** Llave de la textura de una imagen de tileset, por nombre de archivo. */
export const tileTextureKey = (path: string) => `nv-tiles:${fileName(path)}`;

/** Crea la textura del greybox en memoria (una vez por juego). */
export function ensureGreybox(scene: Phaser.Scene) {
  const key = tileTextureKey("greybox.png");
  if (scene.textures.exists(key)) return;
  const { width, height } = GREYBOX_SIZE;
  const tex = scene.textures.createCanvas(key, width, height)!;
  const ctx = tex.getContext();
  const img = ctx.createImageData(width, height);
  paintGreybox((x, y, rgb) => {
    const i = (y * width + x) * 4;
    img.data[i] = rgb >> 16;
    img.data[i + 1] = (rgb >> 8) & 0xff;
    img.data[i + 2] = rgb & 0xff;
    img.data[i + 3] = 255;
  });
  ctx.putImageData(img, 0, 0);
  tex.refresh();
}

type Animated = { frames: { gid: number; ms: number }[]; total: number; current: number; apply: (gid: number) => void };

export class MapView {
  private objects: Phaser.GameObjects.GameObject[] = [];
  private layers: Phaser.Tilemaps.TilemapLayer[] = [];
  private animated: Animated[] = [];
  private anims: Map<number, { gid: number; ms: number }[]>;
  private tilemap: Phaser.Tilemaps.Tilemap;

  constructor(
    private scene: Phaser.Scene,
    key: string,
    private data: TiledMap,
  ) {
    this.anims = animations(data);
    // Phaser lee el mismo JSON que exporta Tiled.
    scene.cache.tilemap.add(key, { format: Phaser.Tilemaps.Formats.TILED_JSON, data });
    this.tilemap = scene.make.tilemap({ key });
    const tilesets = data.tilesets.flatMap((ts) => (ts.image ? (this.tilemap.addTilesetImage(ts.name, tileTextureKey(ts.image)) ?? []) : []));
    const add = (name: string, depth: number) => {
      tileLayers(data, name).forEach((raw, nth) => {
        // Por posición entre las capas de Phaser con ese nombre: Tiled deja repetir nombres.
        const index = this.tilemap.layers.map((l, i) => (l.name === name ? i : -1)).filter((i) => i >= 0)[nth];
        const layer = index === undefined ? null : this.tilemap.createLayer(index, tilesets, 0, 0);
        if (!layer) return;
        layer.setDepth(depth).setVisible(raw.visible !== false);
        this.layers.push(layer);
        layer.forEachTile((tile) => this.watch(tile.index, (gid) => (tile.index = gid)));
      });
    };
    add("suelo", 0);
    add("detalles", 1);
    add("encima", DEPTH_ABOVE);
    for (const raw of tileLayers(data, "objetos")) {
      if (raw.visible === false) continue;
      raw.data?.forEach((gid, i) => {
        if (gid) this.addPiece(gid, (i % data.width) * data.tilewidth, Math.floor(i / data.width) * data.tileheight + data.tileheight);
      });
    }
    for (const raw of data.layers)
      if (raw.type === "objectgroup" && raw.name === "objetos" && raw.visible !== false)
        for (const o of raw.objects ?? []) if (o.gid && o.visible !== false) this.addPiece(o.gid, o.x, o.y, o.width, o.height);
  }

  /**
   * Pone un bloque como imagen suelta con su borde de abajo a la izquierda en (x, y), como Tiled pone los
   * objetos. Devuelve la imagen (o nada si el bloque no existe).
   */
  addPiece(raw: number, x: number, y: number, w?: number, h?: number, from: TiledMap = this.data) {
    const gid = gidOf(raw);
    const frame = this.frameOf(gid, from);
    if (!frame) return;
    const img = this.scene.add.image(x, y, frame.key, frame.frame).setOrigin(0, 1);
    if (w && h) img.setDisplaySize(w, h);
    img.setFlip(!!(raw & FLIP_X), !!(raw & FLIP_Y)).setDepth(10 + y);
    this.objects.push(img);
    this.watch(gid, (g) => {
      const f = this.frameOf(g, from);
      if (f) img.setTexture(f.key, f.frame);
    }, from);
    return img;
  }

  setVisible(visible: boolean) {
    for (const l of this.layers) l.setVisible(visible);
    for (const o of this.objects) (o as Phaser.GameObjects.Image).setVisible(visible);
  }

  /** Avanza las animaciones de los bloques. Se llama en cada cuadro. */
  update(now: number) {
    for (const a of this.animated) {
      let t = now % a.total;
      let i = 0;
      while (t >= a.frames[i].ms) t -= a.frames[i++].ms;
      if (i === a.current) continue;
      a.current = i;
      a.apply(a.frames[i].gid);
    }
  }

  destroy() {
    for (const o of this.objects) o.destroy();
    this.tilemap.destroy();
    this.objects = [];
    this.layers = [];
    this.animated = [];
  }

  /** Si el bloque tiene animación, lo anota para ir cambiándolo. */
  private watch(gid: number, apply: (gid: number) => void, from: TiledMap = this.data) {
    const frames = (from === this.data ? this.anims : animations(from)).get(gid);
    if (frames) this.animated.push({ frames, total: frames.reduce((s, f) => s + f.ms, 0), current: 0, apply });
  }

  /** La textura y el cuadro de un bloque, por id global. Los cuadros se crean la primera vez que se piden. */
  private frameOf(gid: number, from: TiledMap): { key: string; frame?: string } | undefined {
    const ts = tilesetOf(from, gid);
    if (!ts) return;
    const local = gid - ts.firstgid;
    if (!ts.image) {
      // Tileset de imágenes sueltas: cada bloque es su propia imagen.
      const tile = ts.tiles?.find((t) => t.id === local);
      return tile?.image ? { key: tileTextureKey(tile.image) } : undefined;
    }
    const key = tileTextureKey(ts.image);
    const texture = this.scene.textures.get(key);
    const name = `t${local}`;
    if (!texture.has(name)) {
      const margin = ts.margin ?? 0;
      const spacing = ts.spacing ?? 0;
      const x = margin + (local % ts.columns) * (ts.tilewidth + spacing);
      const y = margin + Math.floor(local / ts.columns) * (ts.tileheight + spacing);
      texture.add(name, 0, x, y, ts.tilewidth, ts.tileheight);
    }
    return { key, frame: name };
  }
}
