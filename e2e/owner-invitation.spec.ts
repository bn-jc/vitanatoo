import { test, expect, type Browser } from "@playwright/test";
import sharp from "sharp";
import { E2E_OWNER } from "./owner";
import { birthdayInvitationDefaults } from "@/lib/invitation-types";
import { newInvitationDefaults } from "@/lib/invitations";
import { templateStart } from "@/lib/template-setup";
import { templatesFor } from "@/lib/templates";
import { LAYOUTS, LONG_NAME, WIDTHS, checkInvitation, despiteReloads, expectNoOverflow, openInvitation, phonePage, visit } from "./helpers";

// A real invitation the e2e owner creates, its guest pages in every layout
// and with every extra, its photos' crops, and every dashboard page. The
// tests share that invitation, so they run in order (one worker).

test.describe("owner's invitation", () => {
  // The owner's session cookie, shared by the browser pages below.
  const auth = "test-results/e2e-owner.json";
  let invitationId = "";
  let eventSlug = "";
  let guestSlug = "";
  let guestId = "";
  let tableId = "";

  test.beforeAll(async ({ playwright, baseURL }) => {
    const api = await playwright.request.newContext({ baseURL });
    // db.ts creates the owner when it's first loaded, without awaiting it; in
    // dev that's the login request itself, so the first attempt can race it.
    let login = await api.post("/api/auth/login", { data: E2E_OWNER });
    for (let attempt = 0; !login.ok() && attempt < 20; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      login = await api.post("/api/auth/login", { data: E2E_OWNER });
    }
    expect(login.ok(), `log in as the e2e owner: ${await login.text()}`).toBe(true);

    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    const created = await api.post("/api/invitations", {
      data: {
        title: "Casamento de Teste Com Um Título Bastante Comprido",
        brideName: "Maria Fernanda Albuquerque",
        groomName: "João Carlos Mondlane Machava",
        eventDate: nextYear.toISOString(),
        location: "Salão de Festas Polana Serena, Avenida Julius Nyerere, Maputo",
        status: "PUBLISHED",
      },
    });
    expect(created.ok(), "create the test invitation").toBe(true);
    ({ id: invitationId, slug: eventSlug } = await created.json());

    // Guest groups, one with a long name: shown as filter pills and as a
    // chip next to the guest's name, and as choices on the door list.
    const groupIds: string[] = [];
    for (const name of ["Família e Amigos Próximos da Noiva Desde a Infância", "Trabalho"]) {
      const group = await api.post("/api/groups", { data: { invitationId, name } });
      expect(group.ok(), `add group ${name}`).toBe(true);
      groupIds.push((await group.json()).id);
    }

    for (const [i, name] of [LONG_NAME, "Ana", "Família Cossa Tembe Nhantumbo"].entries()) {
      const guest = await api.post("/api/guests", {
        // The last guest stays ungrouped, so "Sem grupo" shows up too.
        data: { invitationId, name, phone: `84100000${i}`, secondPhone: i === 0 ? "+351912345678" : null, count: 2, groupId: groupIds[i] ?? null },
      });
      expect(guest.ok(), `add guest ${name}`).toBe(true);
      const { id, slug } = await guest.json();
      if (i === 0) {
        guestSlug = slug;
        guestId = id;
        // As the guest (no session), so the dashboard shows a response:
        // "Confirmado" is wider than "Pendente" in the guest list.
        const anonymous = await playwright.request.newContext({ baseURL });
        expect((await anonymous.put(`/api/guests/${id}`, { data: { status: "CONFIRMED" } })).ok()).toBe(true);
        await anonymous.dispose();
      }
    }

    // A long table name, for the printable table cards.
    const table = await api.post("/api/tables", {
      data: { invitationId, name: "Mesa dos Padrinhos e Madrinhas de Casamento", capacity: 10 },
    });
    expect(table.ok(), "add a table").toBe(true);
    tableId = (await table.json()).id;

    await api.storageState({ path: auth });
    await api.dispose();
  });

  test("guest page in every layout", async ({ browser, playwright, baseURL }) => {
    const api = await playwright.request.newContext({ baseURL, storageState: auth });
    for (const layout of LAYOUTS) {
      expect((await api.put(`/api/invitations/${invitationId}`, { data: { layout } })).ok()).toBe(true);
      for (const width of WIDTHS) {
        await test.step(`${layout} at ${width}px`, async () => {
          const page = await phonePage(browser, width);
          await checkInvitation(page, `/${eventSlug}/${guestSlug}`);
          await page.context().close();
        });
      }
    }
  });

  test("the compact opening shows the photos on the first screen", async ({ browser, playwright, baseURL }) => {
    const api = await playwright.request.newContext({ baseURL, storageState: auth });
    for (const layout of ["classic", "card"]) {
      expect((await api.put(`/api/invitations/${invitationId}`, { data: { layout, compactOpening: true } })).ok()).toBe(true);
      for (const width of WIDTHS) {
        await test.step(`${layout} at ${width}px`, async () => {
          const page = await phonePage(browser, width);
          await checkInvitation(page, `/${eventSlug}/${guestSlug}`);
          const photosTop = await page.evaluate(() => document.querySelector(".couple-row")!.getBoundingClientRect().top + window.scrollY);
          expect(photosTop, "the photos start on the first screen").toBeLessThan(740);
          await page.context().close();
        });
      }
    }
    expect((await api.put(`/api/invitations/${invitationId}`, { data: { compactOpening: false } })).ok()).toBe(true);
    await api.dispose();
  });

  // What a couple gets when they only pick a template and type their names:
  // no photos, nothing changed in Settings.
  test("a new invitation on each template, untouched", async ({ browser, playwright, baseURL }) => {
    const api = await playwright.request.newContext({ baseURL, storageState: auth });
    for (const template of [...templatesFor("wedding"), ...templatesFor("birthday")]) {
      await test.step(template.name, async () => {
        const start = template.forType === "birthday"
          ? birthdayInvitationDefaults({ honoreeName: "Ayla Chambule", honoreePronoun: "ela", honoreeAge: 4, templateId: template.id })
          : { ...newInvitationDefaults({}), brideName: "Lurdes", groomName: "Amílcar", brideImage: "", groomImage: "", splashImage: "", storyImage: "", galleryImages: [], showGallery: false, ...templateStart(template.id) };
        const created = await api.post("/api/invitations", { data: { ...start, title: template.name, eventDate: "2027-09-04", status: "DRAFT" } });
        expect(created.ok(), await created.text()).toBe(true);
        const { slug, previewCode } = await created.json();
        const page = await phonePage(browser, 320);
        await checkInvitation(page, `/${slug}/preview-${previewCode}`);
        await expect(page.getByText(/Catedral de Maputo|undefined/)).toHaveCount(0);
        await page.context().close();
      });
    }
    await api.dispose();
  });

  // Every optional extra switched on, with long text: the wax-seal cover,
  // the calendar date, the verse, the program timeline with directions, the
  // couple's note, and the seat map in the guest's table modal.
  test("guest page with every extra switched on", async ({ browser, playwright, baseURL }) => {
    const api = await playwright.request.newContext({ baseURL, storageState: auth });
    expect((await api.put(`/api/guests/${guestId}`, { data: { tableId } })).ok(), "seat the guest").toBe(true);
    const extras = await api.put(`/api/invitations/${invitationId}`, {
      data: {
        layout: "classic",
        splashStyle: "seal",
        dateStyle: "calendar",
        programStyle: "timeline",
        verseText: "O amor é paciente, é bondoso; tudo crê, tudo espera, tudo suporta.",
        verseRef: "1 Coríntios 13:4-7",
        coupleNote: "Mal podemos esperar para celebrar convosco este dia tão especial. Obrigado por fazerem parte da nossa história!",
        showProgram: true,
        programItems: [
          { id: "1", time: "09:00", title: "Cerimónia Civil na Conservatória do Registo Civil", location: "Conservatória do Registo Civil da Cidade de Maputo", directions: "Na Avenida Acordos de Lusaka, ao lado do mercado e da paragem dos chapas" },
          { id: "2", time: "15:00", title: "Copo d'Água", location: "Salão de Festas", directions: "Entrada pela rua lateral" },
        ],
        showSeating: true,
        seatingRevealDate: null,
        showSeatMap: true,
      },
    });
    expect(extras.ok(), `switch every extra on: ${await extras.text()}`).toBe(true);
    await api.dispose();

    for (const width of WIDTHS) {
      await test.step(`at ${width}px`, async () => {
        const page = await phonePage(browser, width);
        await visit(page, `/${eventSlug}/${guestSlug}`);
        await expect(page.getByTestId("seal-cover")).toBeVisible();
        await checkInvitation(page, `/${eventSlug}/${guestSlug}`);
        await expect(page.getByTestId("calendar-date")).toBeVisible();
        await expect(page.getByTestId("program-timeline")).toBeVisible();
        // It steps aside while reading on, and over the answer's card.
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.getByRole("button", { name: "A Minha Mesa" }).click();
        await expect(page.getByTestId("seat-map")).toBeVisible();
        await expect(page.locator('[data-seat="mine"]')).toHaveCount(2);
        await expectNoOverflow(page);
        await page.context().close();
      });
    }

    // Names the couple wrote for who comes with the guest: long ones, as
    // chips the guest can leave, fix or remove, on the confirmed screen and
    // in the field to change them.
    const owner = await playwright.request.newContext({ baseURL, storageState: auth });
    expect((await owner.put(`/api/invitations/${invitationId}`, { data: { askCompanionNames: true, askAttendingCount: true } })).ok(), "ask how many are coming, and their names").toBe(true);
    const companions = await owner.put(`/api/guests/${guestId}`, {
      data: { count: 4, companionNames: JSON.stringify(["Maria da Conceição Nhantumbo Tembe Cossa", "Hermenegildo-Bartolomeu-Fernandes-Machava"]) },
    });
    expect(companions.ok(), `name the guest's companions: ${await companions.text()}`).toBe(true);
    await owner.dispose();

    for (const width of WIDTHS) {
      await test.step(`companion names at ${width}px`, async () => {
        const page = await phonePage(browser, width);
        await visit(page, `/${eventSlug}/${guestSlug}`);
        await openInvitation(page);
        await expect(page.getByTestId("rsvp-companions-done")).toBeVisible();
        await page.getByRole("button", { name: "Alterar resposta" }).click();
        await expect(page.getByRole("button", { name: "Remover Hermenegildo-Bartolomeu-Fernandes-Machava" })).toBeVisible();
        await expect(page.getByLabel("Nome do acompanhante")).toBeVisible();
        await expect(page.getByTestId("rsvp-companions-hint")).toBeVisible();
        await expect(page.getByRole("button", { name: "Retirar todos os nomes" })).toBeVisible();
        await expectNoOverflow(page);
        // Tapping a name puts it back in the field to fix.
        await page.getByRole("button", { name: "Hermenegildo-Bartolomeu-Fernandes-Machava", exact: true }).click();
        await expect(page.getByLabel("Nome do acompanhante")).toHaveValue("Hermenegildo-Bartolomeu-Fernandes-Machava");
        await expect(page.getByLabel("Nome do acompanhante")).toBeFocused();
        // Fewer coming than names given: the guest is asked to take some out.
        await expect(page.getByTestId("rsvp-attending-count")).toHaveText("4 de 4");
        await page.getByRole("button", { name: "Menos uma pessoa" }).click();
        await page.getByRole("button", { name: "Menos uma pessoa" }).click();
        await expect(page.getByTestId("rsvp-attending-count")).toHaveText("2 de 4");
        await expect(page.getByTestId("rsvp-companions-extra")).toBeVisible();
        await expectNoOverflow(page);
        await page.context().close();
      });
    }
  });

  // Portrait photos everywhere a box crops them (story, couple, gallery):
  // without a focus point each must keep the top in view (centre 25%), not
  // be centred, which cut off heads when the box is wider than the photo.
  test("cropped photos keep their top in view", async ({ browser, playwright, baseURL }) => {
    // These URLs come back as 800×1200 placeholders (see placeholderPhoto).
    const tall = [1, 4, 7, 10, 13].map(i => `https://pub-e2e.r2.dev/crop/tall-${i}.jpg`);
    const api = await playwright.request.newContext({ baseURL, storageState: auth });
    const photos = await api.put(`/api/invitations/${invitationId}`, {
      data: {
        showStory: true,
        storyContent: "Conhecemo-nos na faculdade.",
        storyImage: tall[0],
        brideImage: tall[1],
        groomImage: tall[2],
        showGallery: true,
        galleryLayout: "grid",
        galleryImages: tall.slice(3).map(url => ({ url })),
      },
    });
    expect(photos.ok(), `add the photos: ${await photos.text()}`).toBe(true);
    await api.dispose();

    for (const width of [...WIDTHS, 768]) {
      await test.step(`at ${width}px`, async () => {
        const page = await phonePage(browser, width);
        await visit(page, `/${eventSlug}/${guestSlug}`);
        await openInvitation(page);
        // How much of each cropped photo's height its box cuts off the top.
        const cuts = await page.evaluate(() => [...document.querySelectorAll<HTMLImageElement>("img")]
          .filter(img => img.src.includes("/crop/") && img.naturalWidth > 0)
          .map(img => {
            const cs = getComputedStyle(img);
            const box = img.getBoundingClientRect();
            if (cs.objectFit !== "cover" || cs.transform !== "none" || box.width === 0) return null;
            const scale = Math.max(box.width / img.naturalWidth, box.height / img.naturalHeight);
            const shown = img.naturalHeight * scale;
            const y = parseFloat(cs.objectPosition.split(" ")[1] ?? "50") / 100;
            return { photo: img.src.split("/").pop(), topCut: Math.round(((shown - box.height) * y / shown) * 100) };
          })
          .filter(Boolean));
        expect(cuts.length, "the story, couple and gallery photos are on the page").toBeGreaterThanOrEqual(5);
        for (const cut of cuts) expect(cut!.topCut, `${cut!.photo} loses its top at ${width}px`).toBeLessThanOrEqual(15);
        await page.context().close();
      });
    }
  });

  // Its photos stay in this browser: no storage, and nothing saved.
  async function photoSettings(browser: Browser, width: number, path: string) {
    const page = await phonePage(browser, width, auth);
    await page.route("**/api/upload", (route) => route.fulfill({ json: { url: "/demo-art/casais/marfim-capa.jpg" } }));
    await page.route(`**/api/invitations/${invitationId}`, (route) => (route.request().method() === "PUT" ? route.abort() : route.fallback()));
    await visit(page, `/dashboard/${invitationId}/settings/${path}`);
    return page;
  }

  // The window once grew past a small phone's screen, with no way to scroll to its buttons.
  test("the couple's photo window fits a small phone and opens on the face", async ({ browser }) => {
    // A face low on the left of a wide photo: centred, it would be cut off.
    const portrait = await sharp("public/demo-art/casais/marfim-noiva.jpg").resize(600).toBuffer();
    const file = await sharp({ create: { width: 2000, height: 1000, channels: 3, background: "#b9a58a" } }).composite([{ input: portrait, left: 0, top: 200 }]).jpeg().toBuffer();
    const page = await photoSettings(browser, 360, "sections#couple");
    for (const [width, height] of [[360, 676], [320, 568]]) {
      await page.setViewportSize({ width, height });
      await despiteReloads(page, async () => {
        await page.locator("#brideImage").setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: file });
        const dialog = page.getByRole("dialog", { name: "Ajustar foto" });
        await expect(dialog).toBeVisible();
        await expect(dialog.getByText("A centrar no rosto…")).toHaveCount(0, { timeout: 25_000 });
        for (const name of ["Usar esta foto", "Cancelar", "Fechar"]) {
          await expect(dialog.getByRole("button", { name }), `${name} at ${width}px`).toBeInViewport({ ratio: 1 });
        }
        await page.waitForTimeout(500);
        await page.screenshot({ path: `test-results/crop-${width}.png` });
        const photo = dialog.getByRole("group").locator("img");
        const left = () => photo.evaluate((el) => parseFloat(el.style.left));
        expect(await left(), "moved to the face, on the left").toBeGreaterThan(-60);
        // Dragged far to the right, it stops at its own edge.
        const box = (await dialog.getByRole("group").boundingBox())!;
        await page.mouse.move(box.x + 30, box.y + 30);
        await page.mouse.down();
        await page.mouse.move(box.x + 200, box.y + 30, { steps: 5 });
        await page.mouse.move(box.x + 300, box.y + 30, { steps: 5 });
        await page.mouse.up();
        expect(Math.abs(await left())).toBeLessThan(1);
        await dialog.getByRole("button", { name: "Usar esta foto" }).tap();
        await expect(dialog).toHaveCount(0);
      });
    }
    await page.context().close();
  });

  test("a cover photo is framed on its faces, and dragging moves it", async ({ browser }) => {
    const page = await photoSettings(browser, 360, "media#cover");
    await despiteReloads(page, async () => {
      await page.locator("#splashImage").setInputFiles("public/demo-art/casais/marfim-capa.jpg");
      const phone = page.getByRole("slider", { name: "Posição da foto da capa: Telemóvel" });
      await expect(page.getByText("Foto carregada, com os rostos à vista.")).toBeVisible({ timeout: 20_000 });
      const position = () => phone.getAttribute("aria-valuetext");
      const framed = await position();
      expect(framed).not.toBe("50% da esquerda, 25% do topo");
      await phone.scrollIntoViewIfNeeded();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: "test-results/focus-360.png" });
      const box = (await phone.boundingBox())!;
      await page.mouse.move(box.x + 30, box.y + 60);
      await page.mouse.down();
      await page.mouse.move(box.x + 60, box.y + 60, { steps: 5 });
      await page.mouse.up();
      expect(await position()).not.toBe(framed);
    });
    await expectNoOverflow(page);
    await page.context().close();
  });

  test("creating an invitation: every step fits, with its button on the screen", async ({ browser }) => {
    for (const [width, height] of [[320, 568], [360, 676]]) {
      const page = await phonePage(browser, width, auth);
      await page.setViewportSize({ width, height });
      await visit(page, "/dashboard/new");
      for (const type of ["Casamento", "Aniversário"]) {
        await page.getByRole("radio", { name: type }).tap();
        if (type === "Casamento") {
          await page.getByLabel("Nome da noiva").fill("Lurdes");
          await page.getByLabel("Nome do noivo").fill("Amílcar");
          await page.getByLabel("Data do casamento").fill("2030-09-04");
        } else {
          await page.getByLabel("Quem faz anos?").fill("Maximiliana");
          await page.getByRole("radio", { name: /^Ela/ }).tap();
          await page.getByLabel("Data da festa").fill("2030-09-04");
        }
        await expectNoOverflow(page);
        await page.getByRole("button", { name: "Escolher o modelo" }).tap();
        const create = page.getByRole("button", { name: "Criar convite" });
        await expect(create).toBeInViewport({ ratio: 1 });
        // Not hidden behind the pinned buttons, and the invitation already carries their names.
        await expect(page.getByRole("button", { name: /Ver todos/ })).toBeInViewport({ ratio: 1 });
        await expect(page.frameLocator(".onb-look-phone iframe").getByText(type === "Casamento" ? "Lurdes" : "Maximiliana").first()).toBeVisible({ timeout: 30_000 });
        await page.getByRole("button", { name: /Ver todos/ }).click();
        await expect(create).toBeInViewport({ ratio: 1 });
        await expectNoOverflow(page);
        await page.goBack();
      }
      await visit(page, `/dashboard/${invitationId}?created=true`);
      await expect(page.locator(".inv-ready")).toBeVisible();
      await expectNoOverflow(page);
      // Then where it is and its hours, asked on the dashboard itself.
      // The buttons stay above the bottom bar, whatever the phone's height.
      const next = await page.locator(".inv-ready-actions").boundingBox();
      const bar = await page.locator(".bottom-nav").boundingBox();
      expect(next!.y + next!.height).toBeLessThanOrEqual(bar!.y + 1);
      await page.locator(".inv-ready").getByRole("button", { name: /Agora não|Seguinte|Ir para o painel/ }).click();
      await expect(page.locator(".next-step-card")).toBeVisible();
      await expectNoOverflow(page);
      // Everything the invitation can have, opened.
      await page.getByRole("button", { name: /Ver tudo o que o convite pode ter/ }).click();
      await page.locator(".ideas summary", { hasText: "No convite" }).click();
      await expect(page.locator(".ideas-all").getByRole("link", { name: /Música de fundo/ })).toBeVisible();
      await expectNoOverflow(page);
      await page.context().close();
    }
  });

  test("a birthday, created and through to its dashboard", async ({ browser }) => {
    const page = await phonePage(browser, 360, auth);
    await visit(page, "/dashboard/new?tipo=aniversario");
    await page.getByLabel("Quem faz anos?").fill("Ayla");
    await page.getByRole("radio", { name: "Ela" }).tap();
    await page.getByLabel("Idade que faz").fill("5");
    await page.getByLabel("Data da festa").fill("2030-09-04");
    await page.getByRole("button", { name: "Escolher o modelo" }).tap();
    // The preview's first build reloads the page around it, as a phone may: nothing typed is lost.
    await expect(page.frameLocator(".onb-look-phone iframe").getByText("Ayla").first()).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(3_000);
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByRole("radio", { name: "Boneca" })).toBeChecked();
    await page.getByRole("button", { name: "Criar convite" }).tap();
    await page.getByRole("button", { name: "Agora não" }).click();
    await page.getByLabel("Local da festa").fill("Jardim dos Namorados");
    await page.getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByRole("heading", { name: "A lista ainda está no caderno?" })).toBeVisible();
    // What makes it theirs comes first, and once put aside, one suggestion at a time.
    await expect(page.locator(".essentials").getByRole("button", { name: "Balões a voar" })).toBeVisible();
    await expectNoOverflow(page);
    await page.getByRole("button", { name: "Não sugerir isto" }).click();
    await expect(page.locator(".essentials")).toHaveCount(0);
    await expect(page.locator(".idea")).toBeVisible();
    await expectNoOverflow(page);
    // Its settings: only a birthday's parts, and its photo's shape with the look.
    const settings = `${new URL(page.url()).pathname}/settings`;
    await visit(page, `${settings}/sections`);
    await expect(page.locator("#story")).toBeVisible();
    await expect(page.locator("#couple, #parents")).toHaveCount(0);
    await expectNoOverflow(page);
    await visit(page, `${settings}/media`);
    await expect(page.getByText("Formato da foto")).toBeVisible();
    await expectNoOverflow(page);
    // A child's party doesn't tell its guests the invitation isn't for children.
    const id = new URL(page.url()).pathname.split("/")[2];
    expect(await (await page.request.get(`/api/invitations/${id}`)).json()).toMatchObject({ templateId: "boneca", showChildrenNote: false });
    await page.context().close();
  });

  // A test per width: every page at both would come too close to the time limit.
  for (const width of WIDTHS) {
    test(`dashboard pages at ${width}px`, async ({ browser }) => {
      const pages = [
        "/dashboard",
        "/dashboard/new",
        "/dashboard/profile",
        `/dashboard/${invitationId}`,
        `/dashboard/${invitationId}/guests`,
        `/dashboard/${invitationId}/guests/print`,
        `/dashboard/${invitationId}/guests/print-tables`,
        `/dashboard/${invitationId}/messages`,
        `/dashboard/${invitationId}/settings`,
        `/dashboard/${invitationId}/settings/media`,
        `/dashboard/${invitationId}/settings/sections`,
        // Following the dashboard's recommendations, with the "Seguinte" bar.
        `/dashboard/${invitationId}/settings/sections?ideia=parents#parents`,
        `/dashboard/${invitationId}/settings/advanced`,
        // The template gallery, reached from the dashboard to change this invitation's template.
        `/templates?invId=${invitationId}`,
      ];
      for (const path of pages) {
        await test.step(`${path} at ${width}px`, async () => {
          const page = await phonePage(browser, width, auth);
          await visit(page, path);
          await page.waitForTimeout(1500);
          // Not bounced to /login or elsewhere: that page would be checked instead.
          expect(new URL(page.url()).pathname).toBe(path.split("?")[0]);
          // The brand once in the tab's title, whichever layout it comes from.
          await expect(page).toHaveTitle(/^[^|]+ \| Vitana\.rsvp$/);
          await expectNoOverflow(page);
          await page.context().close();
        });
      }
      await test.step(`guest drawer with a second number at ${width}px`, async () => {
        const page = await phonePage(browser, width, auth);
        await visit(page, `/dashboard/${invitationId}/guests`);
        await page.getByRole("button", { name: `Editar ${LONG_NAME}` }).first().click();
        await expect(page.getByLabel(/Outro telemóvel/)).toHaveValue("+351912345678");
        await page.waitForTimeout(500); // the drawer slides in
        await expectNoOverflow(page);
        await page.context().close();
      });
    });
  }
});
