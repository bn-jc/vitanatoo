// Draws each flyer in panfleto.html (weddings, birthdays, both) as a PDF to print (A5 plus 3mm of bleed on each side)
// and, trimmed to A5, as a JPEG to send on WhatsApp.
//   node marketing/panfleto/desenhar.mjs
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "@playwright/test");
const here = fileURLToPath(new URL(".", import.meta.url));
const mm = 96 / 25.4;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Math.ceil(154 * mm), height: Math.ceil(216 * mm) }, deviceScaleFactor: 3 });
for (const [name, query] of [["panfleto-planos", ""], ["panfleto-casamento", "?tipo=casamento"], ["panfleto-aniversario", "?tipo=aniversario"]]) {
  await page.goto(`file://${here}panfleto.html${query}`);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: `${here}${name}.jpg`, type: "jpeg", quality: 92,
    clip: { x: 3 * mm, y: 3 * mm, width: 148 * mm, height: 210 * mm },
  });
  await page.pdf({ path: `${here}${name}.pdf`, preferCSSPageSize: true, printBackground: true });
}
await browser.close();
