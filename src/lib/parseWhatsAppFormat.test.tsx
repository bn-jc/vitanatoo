import { describe, it, expect } from "vitest";
import { parseWhatsAppFormat } from "./parseWhatsAppFormat";

// This file lives in src/lib and is exercised without a DOM — we inspect the
// returned React-element tree directly (.type / .props.children) rather than
// rendering it, since the function itself never touches the DOM. `props` is
// typed loosely (AnyElement) since we're deliberately reaching into internal
// element shape rather than treating these as typed component instances.
interface AnyElement {
  type: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  props: any;
}

describe("parseWhatsAppFormat", () => {
  it("returns an empty string for empty input", () => {
    expect(parseWhatsAppFormat("")).toBe("");
  });

  it("wraps a single plain-text line in one <div>", () => {
    const result = parseWhatsAppFormat("hello world") as AnyElement[];
    expect(result).toHaveLength(1);
    expect(result[0].type).toBe("div");
    expect(result[0].props.children).toEqual(["hello world"]);
  });

  it("produces one <div> per line", () => {
    const result = parseWhatsAppFormat("line one\nline two") as AnyElement[];
    expect(result).toHaveLength(2);
    expect(result[0].props.children).toEqual(["line one"]);
    expect(result[1].props.children).toEqual(["line two"]);
  });

  it("wraps *bold* text in a <strong>", () => {
    const result = parseWhatsAppFormat("*hello* world") as AnyElement[];
    const children = result[0].props.children as AnyElement[];
    expect(children[0]).toBe("");
    expect(children[1].type).toBe("strong");
    expect(children[1].props.children).toBe("hello");
    expect(children[2]).toBe(" world");
  });

  it("wraps _italic_ text in an <em>", () => {
    const result = parseWhatsAppFormat("_hello_ world") as AnyElement[];
    const children = result[0].props.children as AnyElement[];
    expect(children[1].type).toBe("em");
    expect(children[1].props.children).toBe("hello");
  });

  describe("~strikethrough~ delimiter bug", () => {
    // NOTE: the strikethrough regex is `/~(.*?)_/g` — it opens with `~` but
    // closes with `_`, a mismatched-delimiter bug. These tests PIN the
    // current, actual behavior; they are not asserting the intended
    // (WhatsApp-standard `~text~`) behavior. Do not "fix" the regex as a
    // side effect of an unrelated change without updating these tests
    // deliberately.
    it("only strikes through text opened with ~ and closed with _ (the buggy-but-real behavior)", () => {
      const result = parseWhatsAppFormat("~hello_ world") as AnyElement[];
      const children = result[0].props.children as AnyElement[];
      expect(children[1].type).toBe("span");
      expect(children[1].props.children).toBe("hello");
      expect(children[1].props.style.textDecoration).toBe("line-through");
    });

    it("does NOT apply strikethrough to the intended ~text~ syntax (no closing _)", () => {
      const result = parseWhatsAppFormat("~hello~ world") as AnyElement[];
      // No match at all, so the line collapses back to a single plain string.
      expect(result[0].props.children).toEqual(["~hello~ world"]);
    });
  });
});
