// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  tf: { setBackend: vi.fn(), ready: vi.fn() },
  nets: { tinyFaceDetector: { loadFromUri: vi.fn() } },
  detectAllFaces: vi.fn(),
  TinyFaceDetectorOptions: class {},
}));
vi.mock("@vladmandic/face-api/dist/face-api.esm.js", () => api);

import { findFaces } from "./face-detect";

const photo = Object.assign(document.createElement("canvas"), { width: 200, height: 100 });
const face = { x: 0.1, y: 0.2, width: 0.1, height: 0.2 };

beforeEach(() => {
  vi.useFakeTimers();
  api.tf.setBackend.mockResolvedValue(true);
  api.detectAllFaces.mockReset().mockResolvedValue([{ box: { x: 20, y: 20, width: 20, height: 20 } }]);
});
afterEach(() => vi.useRealTimers());

it("finds nothing, without failing, on a browser that can't look; and tries again with the next photo", async () => {
  api.tf.setBackend.mockResolvedValueOnce(false);
  expect(await findFaces(photo)).toEqual([]);
  expect(await findFaces(photo)).toEqual([face, face]);
});

it("keeps the faces found so far when time runs out", async () => {
  api.detectAllFaces.mockResolvedValueOnce([{ box: { x: 20, y: 20, width: 20, height: 20 } }]).mockReturnValueOnce(new Promise(() => {}));
  const found = findFaces(photo);
  await vi.advanceTimersByTimeAsync(15_000);
  expect(await found).toEqual([face]);
});
