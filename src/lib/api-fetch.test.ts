import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchJsonOr, fetchJsonOrThrow, fetchOk, fetchResult, jsonRequest } from "./api-fetch";

const respond = (ok: boolean, body: unknown, status = ok ? 200 : 400) =>
  vi.fn().mockResolvedValue({ ok, status, json: () => Promise.resolve(body) });

describe("api-fetch", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("jsonRequest serialises the body with a JSON content type", () => {
    expect(jsonRequest("PUT", { a: 1 })).toEqual({ method: "PUT", headers: { "Content-Type": "application/json" }, body: '{"a":1}' });
  });

  it("fetchJsonOr returns the body, or the fallback on a failed or broken request", async () => {
    vi.stubGlobal("fetch", respond(true, { x: 1 }));
    expect(await fetchJsonOr("/a", null)).toEqual({ x: 1 });
    expect(fetch).toHaveBeenCalledWith("/a");
    vi.stubGlobal("fetch", respond(false, {}));
    expect(await fetchJsonOr("/a", [])).toEqual([]);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect(await fetchJsonOr("/a", null)).toBeNull();
  });

  it("fetchOk is false on a network error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect(await fetchOk("/a", { method: "DELETE" })).toBe(false);
  });

  it("fetchJsonOrThrow throws the server's message, else the fallback", async () => {
    vi.stubGlobal("fetch", respond(false, { error: "Nome repetido" }));
    await expect(fetchJsonOrThrow("/a", undefined, (s) => `HTTP ${s}`)).rejects.toThrow("Nome repetido");
    vi.stubGlobal("fetch", respond(false, {}, 500));
    await expect(fetchJsonOrThrow("/a", undefined, (s) => `HTTP ${s}`)).rejects.toThrow("HTTP 500");
  });

  it("fetchResult maps success and reports the reason on failure", async () => {
    vi.stubGlobal("fetch", respond(true, { outcome: "sent" }));
    expect(await fetchResult("/a", undefined, "falhou", (b: { outcome: string }) => ({ outcome: b.outcome }))).toEqual({ outcome: "sent" });
    vi.stubGlobal("fetch", respond(false, { error: "Sem WhatsApp" }));
    expect(await fetchResult("/a", undefined, "falhou", () => ({ ok: true }))).toEqual({ error: "Sem WhatsApp" });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect(await fetchResult("/a", undefined, "falhou", () => ({ ok: true }))).toEqual({ error: "falhou" });
  });
});
