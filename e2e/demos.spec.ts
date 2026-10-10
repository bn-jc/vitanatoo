import { test } from "@playwright/test";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import { WIDTHS, checkInvitation, phonePage, visit } from "./helpers";

// Every demo invitation (they cover every template and gallery style) at
// phone widths. Independent of each other, so they run in parallel.
test.describe.configure({ mode: "parallel" });

test.describe("demo invitations", () => {
  // The dev server compiles the invitation page on its first visit, which
  // can briefly disrupt that page; get it out of the way before measuring.
  test.beforeAll(async ({ browser }) => {
    const page = await phonePage(browser, 375);
    await visit(page, "/demo");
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
});
