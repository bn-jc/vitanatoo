import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/storage", async (importOriginal) => ({
  buildUploadKey: (await importOriginal<typeof import("@/lib/storage")>()).buildUploadKey,
  s3: { send: vi.fn().mockResolvedValue({}) },
  STORAGE_BUCKET: "test-bucket",
  getStoragePublicUrl: vi.fn().mockReturnValue("https://cdn.example.com"),
}));
vi.mock("nanoid", () => ({ nanoid: () => "fixed-id" }));

import { withSession, uniqueIp } from "@/test/apiTestUtils";
import { s3 } from "@/lib/storage";
import { POST } from "./route";
import { logError } from "@/lib/logger";

const sessionUser = { id: "u1", phone: "841234567", name: "Ana" };
const s3SendMock = vi.mocked(s3.send);

beforeEach(() => {
  resetPrismaMock();
  s3SendMock.mockClear().mockResolvedValue({} as never);
});

function makeUploadRequest(file: File | null, headers: Record<string, string> = {}) {
  const formData = new FormData();
  if (file) formData.append("file", file);
  return new NextRequest("http://localhost/api/upload", { method: "POST", body: formData, headers });
}

describe("POST /api/upload", () => {
  it("returns 429 after exceeding the rate limit (10 requests/window per ip)", async () => {
    const ip = uniqueIp();
    for (let i = 0; i < 10; i++) {
      await withSession({ user: sessionUser }, () => POST(makeUploadRequest(null, { "x-forwarded-for": ip })));
    }
    const res = await withSession({ user: sessionUser }, () => POST(makeUploadRequest(null, { "x-forwarded-for": ip })));
    expect(res.status).toBe(429);
  });

  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => POST(makeUploadRequest(null, { "x-forwarded-for": uniqueIp() })));
    expect(res.status).toBe(401);
  });

  it("returns 400 when no file is provided", async () => {
    const res = await withSession({ user: sessionUser }, () => POST(makeUploadRequest(null, { "x-forwarded-for": uniqueIp() })));
    expect(res.status).toBe(400);
  });

  it("rejects an unsupported file type/extension", async () => {
    const file = new File([new Uint8Array(10)], "malware.exe", { type: "application/x-msdownload" });
    const res = await withSession({ user: sessionUser }, () => POST(makeUploadRequest(file, { "x-forwarded-for": uniqueIp() })));
    expect(res.status).toBe(400);
  });

  it("rejects an image larger than 10MB", async () => {
    const file = new File([new Uint8Array(11 * 1024 * 1024)], "big.jpg", { type: "image/jpeg" });
    const res = await withSession({ user: sessionUser }, () => POST(makeUploadRequest(file, { "x-forwarded-for": uniqueIp() })));
    expect(res.status).toBe(400);
  });

  it("accepts an audio file up to 15MB even though images cap at 10MB", async () => {
    const file = new File([new Uint8Array(12 * 1024 * 1024)], "song.mp3", { type: "audio/mpeg" });
    const res = await withSession({ user: sessionUser }, () => POST(makeUploadRequest(file, { "x-forwarded-for": uniqueIp() })));
    expect(res.status).toBe(200);
  });

  it("uploads a valid image and returns its public URL", async () => {
    const file = new File([new Uint8Array(1024)], "photo.jpg", { type: "image/jpeg" });
    const res = await withSession({ user: sessionUser }, () => POST(makeUploadRequest(file, { "x-forwarded-for": uniqueIp() })));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.url).toBe(`https://cdn.example.com/users/${sessionUser.id}/fixed-id.jpg`);
    expect(s3SendMock).toHaveBeenCalled();
  });

  it("stores a photo's small copy next to it, for guests' phones", async () => {
    const sharp = (await import("sharp")).default;
    const jpeg = await sharp({ create: { width: 1600, height: 1200, channels: 3, background: "#b9a58a" } }).jpeg().toBuffer();
    const file = new File([new Uint8Array(jpeg)], "photo.jpg", { type: "image/jpeg" });
    const res = await withSession({ user: sessionUser }, () => POST(makeUploadRequest(file, { "x-forwarded-for": uniqueIp() })));
    expect(res.status).toBe(200);
    const keys = s3SendMock.mock.calls.map(([command]) => (command as { input: { Key: string } }).input.Key);
    expect(keys).toEqual([`users/${sessionUser.id}/fixed-id.jpg`, `users/${sessionUser.id}/fixed-id.w800.webp`]);
  });

  it("still uploads a photo whose small copy can't be made", async () => {
    const file = new File([new Uint8Array(1024)], "photo.jpg", { type: "image/jpeg" }); // not a real image
    const res = await withSession({ user: sessionUser }, () => POST(makeUploadRequest(file, { "x-forwarded-for": uniqueIp() })));
    expect(res.status).toBe(200);
    expect(logError).toHaveBeenCalledWith("Upload small copy", expect.any(Error));
  });

  it("stores the object under S3_KEY_PREFIX when one is set", async () => {
    vi.stubEnv("S3_KEY_PREFIX", "ana-joao/");
    try {
      const file = new File([new Uint8Array(1024)], "photo.jpg", { type: "image/jpeg" });
      const res = await withSession({ user: sessionUser }, () => POST(makeUploadRequest(file, { "x-forwarded-for": uniqueIp() })));
      const json = await res.json();
      expect(json.url).toBe(`https://cdn.example.com/ana-joao/users/${sessionUser.id}/fixed-id.jpg`);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("returns 500 and logs on an unexpected error", async () => {
    s3SendMock.mockRejectedValue(new Error("storage down"));
    const file = new File([new Uint8Array(10)], "photo.jpg", { type: "image/jpeg" });
    const res = await withSession({ user: sessionUser }, () => POST(makeUploadRequest(file, { "x-forwarded-for": uniqueIp() })));
    expect(res.status).toBe(500);
    expect(logError).toHaveBeenCalledWith("Upload", expect.any(Error));
  });
});
