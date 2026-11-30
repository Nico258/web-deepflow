// Carga de un capítulo (spec 07 §2): el motor (Phaser), el guion y los mapas de Tiled con arte.
// Cada cosa se descarga una sola vez y queda guardada (en desarrollo, salvo el guion y los mapas):
// lo que se precargó al elegir un capítulo en el mapa ya está listo al tocar «Jugar». No importa Phaser: el motor se trae con import() recién aquí.

import { allMaps } from "./map";
import { artMapUrl, imageFiles, tileImageUrl, type TiledMap } from "./tiled";
import type { Chapter, ChapterInfo } from "./types";

type Engine = typeof import("./chapter-scene");

const DEV = process.env.NODE_ENV !== "production";

/** Lo ya pedido, por llave. Si una descarga falla se olvida, para poder reintentar. */
const cache = new Map<string, Promise<unknown>>();
function once<T>(key: string, load: () => Promise<T>): Promise<T> {
  // En desarrollo, el guion y los mapas se vuelven a leer en cada partida: así, al editar un
  // capítulo o exportar un mapa de nuevo, el cambio se ve al jugar otra vez sin recargar la página.
  if (DEV && (key.startsWith("chapter:") || key.startsWith("art:"))) return load();
  let p = cache.get(key) as Promise<T> | undefined;
  if (!p) {
    p = load();
    cache.set(key, p);
    p.catch(() => cache.delete(key));
  }
  return p;
}

/** El motor (con Phaser, unos 300 KB comprimidos). Se descarga la primera vez y sirve para todos los capítulos. */
export const loadEngine = () => once<Engine>("engine", () => import("./chapter-scene"));

/** El guion de un capítulo. */
export const loadChapter = (info: ChapterInfo) => once<Chapter>(`chapter:${info.slug}`, () => info.load!());

/** Un mapa de Tiled con arte, ya leído. */
export const loadArt = (name: string) =>
  once<TiledMap>(`art:${name}`, async () => {
    const res = await fetch(artMapUrl(name));
    if (!res.ok) throw new Error(`No se pudo descargar ${artMapUrl(name)} (${res.status})`);
    return (await res.json()) as TiledMap;
  });

/** Los mapas con arte del capítulo, por id de mapa. */
export async function loadChapterArt(chapter: Chapter): Promise<Record<string, TiledMap>> {
  const entries = await Promise.all(allMaps(chapter).flatMap(([id, m]) => (m.art ? [loadArt(m.art).then((data) => [id, data] as const)] : [])));
  return Object.fromEntries(entries);
}

/**
 * Deja descargando, en segundo plano, lo que necesita un capítulo: el motor, el guion, sus mapas y
 * las imágenes de sus tilesets (estas, con prioridad baja, para que el navegador las tenga a mano).
 * Si se elige otro capítulo enseguida, lo ya pedido no se repite. Los errores se ignoran: al jugar
 * se vuelve a intentar y ahí sí se avisa.
 */
export function prefetchChapter(info: ChapterInfo) {
  if (!info.load) return;
  loadEngine().catch(() => {});
  loadChapter(info)
    .then(loadChapterArt)
    .then((art) => {
      for (const file of new Set(Object.values(art).flatMap(imageFiles)))
        void once(`image:${file}`, () => fetch(tileImageUrl(file), { priority: "low" } as RequestInit)).catch(() => {});
    })
    .catch(() => {});
}
