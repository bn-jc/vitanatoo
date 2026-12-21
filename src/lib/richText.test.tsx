import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { parseParagraphAlign, renderFormattedText, stripFormatting } from "./richText";

function html(...args: Parameters<typeof renderFormattedText>): string {
  return renderToStaticMarkup(<p>{renderFormattedText(...args)}</p>);
}

describe("renderFormattedText", () => {
  it("leaves plain text alone", () => {
    expect(renderFormattedText("hello world")).toEqual(["hello world"]);
    expect(renderFormattedText("")).toEqual([]);
  });

  describe("story syntax (the default)", () => {
    it("renders **bold** and *italic*", () => {
      expect(html("a **b** c *d* e")).toBe("<p>a <strong>b</strong> c <em>d</em> e</p>");
    });

    it("doesn't treat WhatsApp's _italic_ or ~strike~ as formatting", () => {
      expect(html("_a_ ~b~")).toBe("<p>_a_ ~b~</p>");
    });
  });

  describe("whatsapp syntax", () => {
    it("renders *bold*, _italic_ and ~strikethrough~", () => {
      expect(html("*a* _b_ ~c~ d", "whatsapp")).toBe("<p><strong>a</strong> <em>b</em> <s>c</s> d</p>");
    });

    it("never forces a colour on bold text, so it reads on light and dark bubbles", () => {
      expect(html("*a*", "whatsapp")).toBe("<p><strong>a</strong></p>");
    });

    it("keeps line breaks (including blank lines) and doesn't format across them", () => {
      expect(html("Olá *Ana*!\n\nAté *já\nlogo*", "whatsapp")).toBe("<p>Olá <strong>Ana</strong>!\n\nAté *já\nlogo*</p>");
    });

    it("leaves a lone or empty delimiter as typed", () => {
      expect(html("2 * 3 = 6, __", "whatsapp")).toBe("<p>2 * 3 = 6, __</p>");
    });
  });
});

describe("parseParagraphAlign", () => {
  it("splits a leading alignment marker off, defaulting to left", () => {
    expect(parseParagraphAlign("[center] Olá")).toEqual({ align: "center", text: "Olá" });
    expect(parseParagraphAlign("Olá")).toEqual({ align: "left", text: "Olá" });
  });
});

describe("stripFormatting", () => {
  it("drops bold, italic and alignment marks, keeping the words and line breaks", () => {
    expect(stripFormatting("[center] Olá **Ana**\ncom *carinho*")).toBe("Olá Ana\ncom carinho");
  });

  it("leaves a lone asterisk as typed", () => {
    expect(stripFormatting("2 * 3")).toBe("2 * 3");
  });
});
