import { describe, it, expect } from "vitest";
import { sanitizeString, sanitizeObject } from "./sanitize";

describe("sanitizeString", () => {
  it("passes through a plain string unchanged (aside from trimming)", () => {
    expect(sanitizeString("  Hello world  ")).toBe("Hello world");
  });

  it("returns non-string input as-is", () => {
    // @ts-expect-error — exercising the runtime guard for non-string input
    expect(sanitizeString(42)).toBe(42);
  });

  it("strips simple HTML tags", () => {
    expect(sanitizeString("<b>bold</b> text")).toBe("bold text");
  });

  it("recursively strips nested/bypass tag attempts", () => {
    // A naive single-pass tag stripper would leave "ipt>" behind here;
    // the recursive do/while loop must keep stripping until stable.
    expect(sanitizeString("<scr<script>ipt>alert(1)")).not.toContain("<script>");
    expect(sanitizeString("<scr<script>ipt>alert(1)")).not.toMatch(/<[^&]/);
  });

  it("strips event handler attributes", () => {
    expect(sanitizeString('onclick="alert(1)"')).toBe("");
    expect(sanitizeString("onerror=alert(1)")).toBe("");
  });

  it("strips javascript:/vbscript:/data: protocols", () => {
    expect(sanitizeString("javascript:alert(1)")).toBe("alert(1)");
    expect(sanitizeString("vbscript:msgbox(1)")).toBe("msgbox(1)");
    expect(sanitizeString("data:text/html,evil")).toBe("text/html,evil");
  });

  it("leaves ampersands as-is (React escapes on render; re-sanitizing must be idempotent)", () => {
    expect(sanitizeString("Tom & Jerry")).toBe("Tom & Jerry");
    // Sanitizing an already-sanitized value must not change it further,
    // otherwise re-saving a form (which re-sends the already-stored value)
    // corrupts it a little more on every save.
    expect(sanitizeString(sanitizeString("Tom & Jerry"))).toBe("Tom & Jerry");
  });

  it("leaves a lone unmatched angle bracket as-is", () => {
    // A lone unmatched "<" (no closing ">") survives tag stripping since it
    // can't form a tag on its own.
    expect(sanitizeString("a < b")).toBe("a < b");
  });

  it("leaves double quotes as-is", () => {
    expect(sanitizeString('say "hi"')).toBe('say "hi"');
  });

  it("decodes entities left over from data saved by an older, encoding version of this function", () => {
    // Repeated saves used to compound "&" -> "&amp;" -> "&amp;amp;" -> ...
    // Decoding on every sanitize call self-heals that the next time such a
    // value passes through here, however many times it was doubled up.
    expect(sanitizeString("Casamento &amp; Festa")).toBe("Casamento & Festa");
    expect(sanitizeString("Casamento &amp;amp; Festa")).toBe("Casamento & Festa");
    expect(sanitizeString("Casamento &amp;amp;amp; Festa")).toBe("Casamento & Festa");
    expect(sanitizeString("&lt;b&gt;")).toBe("");
  });

  it("handles an empty string", () => {
    expect(sanitizeString("")).toBe("");
  });
});

describe("sanitizeObject", () => {
  it("returns null/undefined as-is", () => {
    expect(sanitizeObject(null)).toBeNull();
    expect(sanitizeObject(undefined)).toBeUndefined();
  });

  it("sanitizes a bare string", () => {
    expect(sanitizeObject("<b>hi</b>")).toBe("hi");
  });

  it("sanitizes every string inside an array", () => {
    expect(sanitizeObject(["<b>a</b>", "b & c"])).toEqual(["a", "b & c"]);
  });

  it("recursively sanitizes nested object values", () => {
    // sanitizeString strips TAGS, not the text content between them —
    // "<script>alert(1)</script>Ana" loses the tags but keeps "alert(1)Ana".
    const input = {
      name: "<script>alert(1)</script>Ana",
      nested: { bio: 'onclick="x" Tom & Jerry' },
      tags: ["<i>x</i>", "y"],
    };
    expect(sanitizeObject(input)).toEqual({
      name: "alert(1)Ana",
      nested: { bio: "Tom & Jerry" },
      tags: ["x", "y"],
    });
  });

  it("leaves non-string primitives untouched inside an object", () => {
    expect(sanitizeObject({ count: 5, active: true, note: null })).toEqual({
      count: 5,
      active: true,
      note: null,
    });
  });

  it("only copies own enumerable properties", () => {
    const proto = { inherited: "<b>x</b>" };
    const obj = Object.create(proto);
    obj.own = "<b>y</b>";
    expect(sanitizeObject(obj)).toEqual({ own: "y" });
  });
});
