import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { chapterLabel, chapters } from "@/data/novena/chapters";
import type { NovenaDebug } from "@/game/novena/chapter-scene";
import { allMaps } from "@/game/novena/map";
import type { TiledMap } from "@/game/novena/tiled";
import type { Chapter, ChapterInfo } from "@/game/novena/types";
import { validateArt, validateChapter } from "@/game/novena/validate";

// Pruebas de todos los capítulos jugables (los que tienen `load` en chapters.ts).
// No hay que escribir nada nuevo al agregar un capítulo: entra solo.
//
// 1. «El guion es válido»: corre el validador (sin navegador, en menos de un segundo), también sobre
//    los mapas de Tiled con arte (public/novena/mapas): lo sólido tiene que calzar con las letras.
// 2. «Se juega de punta a punta»: abre el capítulo y lo recorre sin jugarlo de verdad.
//    Cierra los diálogos al instante (con toques en el celular y con Enter en el computador).
//    Si un diálogo pide elegir, la primera vez elige la primera respuesta, la segunda vez la
//    segunda, etc. (así, si una respuesta vuelve a preguntar, prueba con la siguiente).
//    En cada paso, toca de verdad a la persona con quien hay que hablar (en `flags`, a quien marca una bandera
//    que falta) y el resto de las metas las cumple con window.__novena.completeStep(): llega a la
//    zona o mete las ovejas al corral de una vez.
//    Antes revisa que se vea la portada del capítulo y que se vaya sola al terminar de cargar.
//    Termina cuando aparece el cierre con el versículo. Falla si el juego se queda 20 s sin cambiar
//    (se trabó), no por ser largo: el capítulo 3 tarda más de un minuto.
//
// Correr: `pnpm test:novena` (ver playwright.config.ts para elegir el navegador).

declare global {
  interface Window {
    __novena?: NovenaDebug;
  }
}

const playable = chapters.filter((c) => c.load);

/**
 * «Se juega de punta a punta»: si en este rato no cambia nada (ni el paso, ni las banderas, ni el mapa,
 * ni dónde está el jugador, ni la línea del diálogo), el capítulo se trabó.
 */
const STALL_MS = 20_000;
/**
 * Tope para recorrer un capítulo. Holgado a propósito: lo que avisa de un capítulo trabado es STALL_MS.
 * Los capítulos con muchas escenas y diálogos (el 3) tardan más de un minuto, y más en un equipo lento
 * o con varias pruebas a la vez.
 */
const MAX_PLAY_MS = 180_000;
const CHAPTERS_DIR = join(process.cwd(), "src/data/novena/capitulos");
const requireFromTest = createRequire(join(process.cwd(), "tests/novena/capitulos.spec.ts"));

/**
 * Carga el guion fuera del navegador, con `require` y no con `info.load()`: en Node anterior a 22.15,
 * Playwright no convierte los .ts que se piden con un `import()` como el de chapters.ts, y la prueba
 * falla con «Unexpected token 'export'». El archivo se busca por su número (`NN-nombre.ts`, spec 07 §3).
 */
async function loadChapter(info: ChapterInfo): Promise<Chapter> {
  const prefix = `${String(info.number).padStart(2, "0")}-`;
  const file = readdirSync(CHAPTERS_DIR).find((f) => f.startsWith(prefix));
  if (!file) throw new Error(`${chapterLabel(info)}: no hay un archivo «${prefix}….ts» en src/data/novena/capitulos`);
  const loaded = requireFromTest(join(CHAPTERS_DIR, file)) as Chapter | { default: Chapter };
  return "default" in loaded ? loaded.default : loaded;
}

for (const info of playable) {
  const label = chapterLabel(info);

  test(`${label}: el guion es válido`, async ({}, testInfo) => {
    test.skip(testInfo.project.name !== "escritorio", "No depende de la pantalla: basta con correrlo una vez.");
    const chapter = await loadChapter(info);
    const art = Object.fromEntries(
      allMaps(chapter).flatMap(([id, m]) => (m.art ? [[id, JSON.parse(readFileSync(join("public/novena/mapas", `${m.art}.json`), "utf8")) as TiledMap]] : [])),
    );
    const { errors, warnings } = validateChapter(chapter);
    const artReport = validateArt(chapter, art);
    for (const w of [...warnings, ...artReport.warnings]) testInfo.annotations.push({ type: "aviso", description: w });
    expect(errors, `Errores del guion de ${label}`).toEqual([]);
    expect(artReport.errors, `Errores del arte de ${label}`).toEqual([]);
  });

  test(`${label}: se juega de punta a punta`, async ({ page }, testInfo) => {
    // La portada (hasta 1 min), el recorrido y el cierre.
    test.setTimeout(MAX_PLAY_MS + 90_000);
    const mobile = testInfo.project.name === "celular";
    const problems: string[] = [];
    page.on("pageerror", (e) => problems.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") problems.push(m.text());
    });

    await page.goto(`/novena?cap=${info.number}`);
    // La portada se ve mientras carga, con el título del capítulo, y se va sola.
    const cover = page.locator(".nv-cover");
    await expect(cover.getByRole("heading", { level: 2 })).toHaveText(info.title);
    await page.waitForFunction(() => !!window.__novena, null, { timeout: 30_000 });
    await expect(cover, "La portada no se fue al terminar de cargar").toBeHidden({ timeout: 30_000 });

    const started = Date.now();
    const ending = page.locator(".nv-ending");
    const dialog = page.locator(".nv-dialog-layer");
    let steps = 0;
    let exitChecked = false;
    /** Cuántas veces apareció cada pregunta, para ir probando sus respuestas en orden. */
    const asked = new Map<string, number>();
    /** Lo último que se vio (paso, banderas, mapa, dónde está el jugador, la línea del diálogo) y cuándo cambió. */
    let lastSeen = "";
    let changedAt = started;

    for (;;) {
      const view = await page.evaluate(snapshot);
      if (view.ending) break;

      // Un capítulo largo no es un capítulo trabado: falla si pasa mucho rato sin que cambie nada.
      const seen = JSON.stringify(view);
      if (seen !== lastSeen) [lastSeen, changedAt] = [seen, Date.now()];
      const stalled = Date.now() - changedAt > STALL_MS;
      const why = stalled ? `${STALL_MS / 1000} s sin que cambie nada` : `más de ${MAX_PLAY_MS / 1000} s jugando`;
      expect(!stalled && Date.now() - started < MAX_PLAY_MS, `${label} no llegó al cierre (paso: ${view.game?.step ?? "sin juego"}; ${why})`).toBe(true);

      if (view.dialog) {
        const choices = dialog.locator(".nv-choice");
        if (view.dialog.choices) {
          const question = view.dialog.text;
          const n = asked.get(question) ?? 0;
          asked.set(question, n + 1);
          const choice = choices.nth(n % view.dialog.choices);
          if (mobile) await choice.tap();
          else {
            await choice.focus();
            await page.keyboard.press("Enter");
          }
          continue;
        }
        if (mobile) await dialog.tap();
        else await page.keyboard.press("Enter");
        continue;
      }

      // Una vez por capítulo: «Menú» a mitad del juego abre la pausa, y se puede seguir jugando. Lo mismo con «atrás».
      if (!exitChecked) {
        exitChecked = true;
        const menuButton = page.getByRole("button", { name: "Menú" });
        if (mobile) await menuButton.tap();
        else await menuButton.click();
        const menu = page.getByRole("dialog", { name: "Pausa" });
        await expect(menu).toBeVisible();
        await expect(menu.getByRole("button", { name: "Salir al mapa" })).toBeVisible();
        await menu.getByRole("button", { name: "Seguir jugando" }).click();
        await expect(menu).toBeHidden();
        // «Atrás» (el botón del navegador o el gesto de volver del celular) abre la pausa en vez de salir.
        await page.goBack({ waitUntil: "commit" });
        await expect(menu, "«Atrás» no abrió la pausa").toBeVisible();
        await expect(page).toHaveURL(/\/novena/);
        await menu.getByRole("button", { name: "Seguir jugando" }).click();
        await expect(menu).toBeHidden();
        continue;
      }

      const state = view.game!;
      if (state.busy || state.goal === "auto" || state.done) {
        await page.waitForTimeout(100);
        continue;
      }

      steps++;
      if (state.talkTo && (await tapActor(page, state.talkTo, mobile))) {
        // Tocar a la persona tiene que llevar al jugador hasta ella y abrir el diálogo.
        await expect(dialog, `Tocar a «${state.talkTo}» en el paso «${state.step}» no abrió su diálogo`).toBeVisible();
        continue;
      }
      const ok = await page.evaluate(() => window.__novena!.completeStep());
      expect(ok, `No se pudo cumplir el paso «${state.step}»`).toBe(true);
      await page.waitForTimeout(100);
    }

    const chapter = await loadChapter(info);
    await expect(ending.getByRole("heading", { level: 2 })).toHaveText(info.title);
    await expect(ending.locator("blockquote")).toContainText(chapter.ending.reference);
    expect(steps, "El capítulo debería tener al menos un paso jugable").toBeGreaterThan(0);

    const saved = await page.evaluate(() => localStorage.getItem("deepflow:novena:v1"));
    expect(saved, "El capítulo completado se guarda en el dispositivo").toContain(`"${info.slug}"`);
    expect(problems, "Errores en la consola").toEqual([]);
  });
}

/**
 * Lo que hay en pantalla, en una sola consulta al navegador: el cierre, el diálogo abierto (su texto y
 * cuántas respuestas trae) y el estado del juego. Cada línea de diálogo pide dos toques (el primero
 * muestra el texto completo), así que consultar todo de una vez acorta mucho los capítulos largos.
 */
function snapshot() {
  const shown = (el: Element | null) => !!el?.checkVisibility();
  const dialog = document.querySelector(".nv-dialog-layer");
  return {
    ending: shown(document.querySelector(".nv-ending")),
    dialog: shown(dialog)
      ? { text: dialog!.querySelector(".nv-dialog-text")?.textContent ?? "", choices: dialog!.querySelectorAll(".nv-choice").length }
      : null,
    game: window.__novena?.state() ?? null,
  };
}

/** Toca (o hace clic) a un personaje si está a la vista. Devuelve false si está fuera de la pantalla. */
async function tapActor(page: Page, id: string, mobile: boolean) {
  const point = await page.evaluate((actor) => {
    const api = window.__novena!;
    const tile = api.actorTile(actor);
    return tile ? api.screenPoint(tile) : null;
  }, id);
  const view = page.viewportSize()!;
  // Lejos de los bordes, para no tocar la barra de arriba ni quedar fuera de la pantalla.
  if (!point || point.x < 24 || point.y < 120 || point.x > view.width - 24 || point.y > view.height - 24) return false;
  if (mobile) await page.touchscreen.tap(point.x, point.y);
  else await page.mouse.click(point.x, point.y);
  return true;
}
