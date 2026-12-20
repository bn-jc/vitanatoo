import { describe, it, expect } from "vitest";
import { makeInvitation } from "@/test/fixtures";
import { toClientInvitation } from "@/lib/db-utils";
import { buildKeepsakeData, messageHeight, paragraphs, plain, splitMessages, splitStory, type KeepsakeMessage } from "./keepsake";

const inv = (over: Parameters<typeof makeInvitation>[0] = {}) => toClientInvitation(makeInvitation(over));
const kinds = (pages: { kind: string }[]) => pages.map((p) => p.kind);
const msg = (content: string): KeepsakeMessage => ({ author: "A", content, dateText: "" });

describe("buildKeepsakeData", () => {
  it("puts the sections in the invitation's order: opening, programme, story, photos, messages, closing", () => {
    const data = buildKeepsakeData(inv({
      programItems: JSON.stringify([{ id: "1", time: "10:00", title: "Cerimónia", location: "Igreja" }]),
      storyContent: "Conhecemo-nos em Maputo.",
      galleryImages: JSON.stringify([{ url: "https://x/1.jpg", caption: "O pedido 💍", focus: "50% 20%" }]),
      closingText: "Obrigado!",
    }), [{ author: "Rui", content: "Felicidades!", createdAt: new Date("2027-03-12T10:00:00Z") }]);

    expect(kinds(data.pages)).toEqual(["cover", "programme", "story", "photos", "messages", "closing"]);
    expect(data.title).toBe("Bruno & Ana");
    const photos = data.pages.find((p) => p.kind === "photos");
    expect(photos).toMatchObject({ title: "Galeria de Fotos", photos: [{ url: "https://x/1.jpg", caption: "O pedido", position: "50% 20%" }] });
    expect(data.pages.find((p) => p.kind === "messages")).toMatchObject({
      title: "Felicitações",
      messages: [{ author: "Rui", content: "Felicidades!", dateText: "12 de março de 2027" }],
    });
  });

  it("leaves out the sections the invitation hides, but keeps the mural's messages", () => {
    const data = buildKeepsakeData(inv({
      showProgram: false, showStory: false, showGallery: false, showGuestbook: false,
      programItems: JSON.stringify([{ id: "1", time: "10:00", title: "Cerimónia", location: "" }]),
      storyContent: "História",
      galleryImages: JSON.stringify([{ url: "https://x/1.jpg" }]),
    }), [{ author: "Rui", content: "Parabéns", createdAt: new Date() }]);
    expect(kinds(data.pages)).toEqual(["cover", "messages"]);
  });

  it("uses the invitation's own section titles and colours", () => {
    const data = buildKeepsakeData(inv({
      programTitle: "O nosso dia", galleryTitle: "Momentos", messagesTitle: "Mural",
      programItems: JSON.stringify([{ id: "1", time: "10:00", title: "Cerimónia", location: "" }]),
      galleryImages: JSON.stringify([{ url: "https://x/1.jpg" }]),
      customColors: JSON.stringify({ primary: "#123456" }),
    }), [{ author: "Rui", content: "Parabéns", createdAt: new Date() }]);
    expect(data.pages.map((p) => ("title" in p ? p.title : null)).filter(Boolean)).toEqual(["O nosso dia", "Momentos", "Mural"]);
    expect(data.card.colors.primary).toBe("#123456");
  });

  it("splits a long programme and gallery over pages, the note and dress code on the programme's last", () => {
    const items = Array.from({ length: 9 }, (_, i) => ({ id: String(i), time: `${10 + i}:00`, title: `Momento ${i}`, location: "" }));
    const data = buildKeepsakeData(inv({
      programItems: JSON.stringify(items),
      programNote: "Haverá transporte.",
      dressCode: "Smart Casual",
      galleryImages: JSON.stringify(Array.from({ length: 9 }, (_, i) => ({ url: `https://x/${i}.jpg` }))),
    }), []);
    const programme = data.pages.filter((p) => p.kind === "programme");
    expect(programme.map((p) => [p.items.length, p.note, p.dressCode, p.continued])).toEqual([
      [7, "", "", false],
      [2, "Haverá transporte.", "Smart Casual", true],
    ]);
    expect(data.pages.filter((p) => p.kind === "photos").map((p) => p.photos.length)).toEqual([4, 4, 1]);
  });

  it("gives a dress code its page even with no programme", () => {
    const data = buildKeepsakeData(inv({ programItems: "[]", dressCode: "Branco" }), []);
    expect(data.pages[1]).toMatchObject({ kind: "programme", items: [], dressCode: "Branco" });
  });

  it("signs the couple's note with their names, on a birthday too", () => {
    const wedding = buildKeepsakeData(inv({ coupleNote: "Obrigado!" }), []);
    expect(wedding.pages.at(-1)).toMatchObject({ kind: "closing", note: "Obrigado!", noteSignature: "Bruno & Ana" });

    const birthday = buildKeepsakeData(inv({
      type: "birthday", brideName: "", groomName: "", honoreeName: "Ayla", honoreeAge: 1, eventTitle: "Ayla", coupleNote: "Obrigado!",
    }), []);
    expect(birthday.title).toBe("Ayla");
    expect(birthday.pages.at(-1)).toMatchObject({ noteSignature: "Ayla" });
  });
});

describe("splitMessages", () => {
  it("fills a page by the messages' height and always puts at least one on a page", () => {
    const short = Array.from({ length: 12 }, () => msg("Muitas felicidades!"));
    const pages = splitMessages(short);
    expect(pages.length).toBeGreaterThan(1);
    for (const page of pages) {
      expect(page.reduce((sum, m) => sum + messageHeight(m.content), 0)).toBeLessThanOrEqual(1300);
    }
    expect(pages.flat()).toHaveLength(12);

    const huge = msg("x ".repeat(2000));
    expect(splitMessages([huge, msg("oi")])).toEqual([[huge], [msg("oi")]]);
  });

  it("counts line breaks as lines", () => {
    expect(messageHeight("a\nb\nc")).toBeGreaterThan(messageHeight("abc"));
  });
});

describe("splitStory", () => {
  it("keeps a short story on one page, and the photo alone still makes one", () => {
    expect(splitStory(["Olá."], true)).toEqual([["Olá."]]);
    expect(splitStory([], true)).toEqual([[]]);
  });

  it("carries a long paragraph over, cut at a sentence", () => {
    const sentence = "Foi uma tarde bonita em Maputo. ";
    const pages = splitStory([sentence.repeat(60).trim()], true);
    expect(pages.length).toBe(2);
    expect(pages[0][0].endsWith(".")).toBe(true);
    expect(pages.flat().join(" ").replace(/\s+/g, " ")).toBe(sentence.repeat(60).trim());
  });
});

describe("text cleanup", () => {
  it("drops the story's formatting marks and alignment prefixes", () => {
    expect(paragraphs("[center]Um **dia** muito *especial*\n\nFim")).toEqual(["Um dia muito especial", "Fim"]);
  });

  it("drops emoji the bundled fonts can't draw, keeping accents", () => {
    expect(plain("Parabéns!! 💍🥂 Felicidades 👨‍👩‍👧 ❤️")).toBe("Parabéns!! Felicidades");
    expect(plain("linha 1\n\n\n\nlinha 2", { keepLines: true })).toBe("linha 1\n\nlinha 2");
  });
});
