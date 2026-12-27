import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import { formatCoupleFirstNames } from "@/lib/couple-names";

const drawn = vi.hoisted(() => ({ element: null as unknown }));
vi.mock("next/og", () => ({
  ImageResponse: class {
    constructor(element: unknown) {
      drawn.element = element;
    }
  },
}));

import { GET } from "./route";

/** The texts of a drawn element, in order, one per box. */
function texts(node: unknown): string[] {
  if (typeof node === "string") return [node];
  if (Array.isArray(node)) return node.flatMap(texts);
  const children = (node as { props?: { children?: unknown } } | null)?.props?.children;
  return children === undefined ? [] : texts(children);
}

const draw = (slug: string) => GET(new Request(`http://localhost/og/${slug}`), { params: Promise.resolve({ slug }) });

describe("GET /og/[slug]", () => {
  beforeEach(() => {
    drawn.element = null;
  });

  it.each(Object.keys(DEMO_INVITATIONS))("%s says what is celebrated, then the names once", async (slug) => {
    const inv = DEMO_INVITATIONS[slug];
    await draw(slug);
    const [label, names, ...rest] = texts(drawn.element);
    expect(label).toBe(inv.type === "birthday" ? "Aniversário" : "Casamento");
    expect(names).toBe(formatCoupleFirstNames(inv));
    expect(rest).not.toContain(names);
  });

  it("404s for anything that isn't a demo", async () => {
    expect((await draw("sabado")).status).toBe(404);
  });
});
