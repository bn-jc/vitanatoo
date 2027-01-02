// Draws every ad in anuncios.html as JPEGs: feed (1080x1350) and story (1080x1920).
//   node marketing/anuncios/desenhar.mjs [number ...]
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "@playwright/test");
const here = fileURLToPath(new URL(".", import.meta.url));
const NAMES = ["um-a-um", "pdf", "parabens", "chamadas", "quantos", "localizacao",
  "aniversario-turma", "aniversario-bolo", "aniversario-nome-errado", "aniversario-hora-mudou", "aniversario-primos", "aniversario-era-hoje", "antes-de-pagar"];

const only = process.argv.slice(2).map(Number);
const browser = await chromium.launch();
for (const [format, height] of [["feed", 1350], ["story", 1920]]) {
  const page = await browser.newPage({ viewport: { width: 1080, height } });
  for (const [i, name] of NAMES.entries()) {
    if (only.length && !only.includes(i + 1)) continue;
    await page.goto(`file://${here}anuncios.html?ad=${i + 1}&f=${format}`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${here}${i + 1}-${name}-${format}.jpg`, quality: 92, type: "jpeg" });
  }
}
await browser.close();
