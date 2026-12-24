import { expect, test } from "@playwright/test";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import { WIDTHS, checkInvitation, openInvitation, phonePage, visit } from "./helpers";

// Every demo invitation (one per template still offered) at
// phone widths. Independent of each other, so they run in parallel.
test.describe.configure({ mode: "parallel" });

test.describe("demo invitations", () => {
  // The dev server compiles the invitation page on its first visit, which
  // can briefly disrupt that page; get it out of the way before measuring.
  test.beforeAll(async ({ browser }) => {
    const page = await phonePage(browser, 375);
    await visit(page, "/demo-mpingo");
    await page.context().close();
  });

  for (const slug of Object.keys(DEMO_INVITATIONS)) {
    for (const width of WIDTHS) {
      test(`/${slug} at ${width}px`, async ({ browser }) => {
        const page = await phonePage(browser, width);
        await checkInvitation(page, `/${slug}`);
        await page.context().close();
      });
    }
  }

  test("the demo's own button is clear of the music and theme buttons", async ({ browser }) => {
    const page = await phonePage(browser, 320);
    await visit(page, "/demo-revista");
    await openInvitation(page);
    const box = async (selector: string) => (await page.locator(selector).first().boundingBox())!;
    const cta = await box('a:has-text("Este Modelo")');
    const theme = await box(".invite-theme-btn");
    const music = await box(".music-player-trigger");
    expect(cta.x + cta.width).toBeLessThanOrEqual(theme.x);
    expect(cta.x).toBeGreaterThanOrEqual(music.x + music.width);
    await page.context().close();
  });
});
