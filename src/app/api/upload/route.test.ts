import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/r2", () => ({
  r2: { send: vi.fn().mockResolvedValue({}) },
  R2_BUCKET: "test-bucket",
  getR2PublicUrl: vi.fn().mockReturnValue("https://cdn.example.com"),
  getUserStorageUsage: vi.fn().mockResolvedValue(0),
}));
vi.mock("@aws-sdk/s3-request-presigner", () => ({ getSignedUrl: vi.fn().mockResolvedValue("https://cdn.example.com/presigned") }));
vi.mock("nanoid", () => ({ nanoid: () => "fixed-id" }));

import { withSession, uniqueIp } from "@/test/apiTestUtils";
import { r2, getUserStorageUsage } from "@/lib/r2";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { POST, GET } from "./route";

const sessionUser = { id: "u1", phone: "841234567", name: "Ana", role: "USER" };
const r2SendMock = vi.mocked(r2.send);
const getUserStorageUsageMock = vi.mocked(getUserStorageUsage);

beforeEach(() => {
  resetPrismaMock();
  r2SendMock.mockClear();
  getUserStorageUsageMock.mockReset().mockResolvedValue(0);
  vi.mocked(getSignedUrl).mockClear();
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

  it("returns 400 when the storage quota would be exceeded", async () => {
    getUserStorageUsageMock.mockResolvedValue(99 * 1024 * 1024);
    const file = new File([new Uint8Array(2 * 1024 * 1024)], "photo.jpg", { type: "image/jpeg" });
    const res = await withSession({ user: sessionUser }, () => POST(makeUploadRequest(file, { "x-forwarded-for": uniqueIp() })));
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
    expect(r2SendMock).toHaveBeenCalled();
  });

  it("returns 500 and logs on an unexpected error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    getUserStorageUsageMock.mockRejectedValue(new Error("R2 down"));
    const file = new File([new Uint8Array(10)], "photo.jpg", { type: "image/jpeg" });
    const res = await withSession({ user: sessionUser }, () => POST(makeUploadRequest(file, { "x-forwarded-for": uniqueIp() })));
    expect(res.status).toBe(500);
  });
});

describe("GET /api/upload (presigned URL)", () => {
  function makePresignRequest(params: Record<string, string>, headers: Record<string, string> = {}) {
    const url = new URL("http://localhost/api/upload");
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    return new NextRequest(url, { headers });
  }

  it("returns 429 after exceeding the rate limit", async () => {
    const ip = uniqueIp();
    for (let i = 0; i < 10; i++) {
      await withSession({ user: sessionUser }, () => GET(makePresignRequest({}, { "x-forwarded-for": ip })));
    }
    const res = await withSession({ user: sessionUser }, () => GET(makePresignRequest({}, { "x-forwarded-for": ip })));
    expect(res.status).toBe(429);
  });

  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => GET(makePresignRequest({}, { "x-forwarded-for": uniqueIp() })));
    expect(res.status).toBe(401);
  });

  it("returns 400 when required params are missing", async () => {
    const res = await withSession({ user: sessionUser }, () => GET(makePresignRequest({ filename: "x.jpg" }, { "x-forwarded-for": uniqueIp() })));
    expect(res.status).toBe(400);
  });

  it("returns 400 for a non-numeric fileSize", async () => {
    const res = await withSession({ user: sessionUser }, () => GET(makePresignRequest({ filename: "x.jpg", contentType: "image/jpeg", fileSize: "abc" }, { "x-forwarded-for": uniqueIp() })));
    expect(res.status).toBe(400);
  });

  it("returns 400 when the quota would be exceeded", async () => {
    getUserStorageUsageMock.mockResolvedValue(99 * 1024 * 1024);
    const res = await withSession({ user: sessionUser }, () => GET(makePresignRequest({ filename: "x.jpg", contentType: "image/jpeg", fileSize: String(2 * 1024 * 1024) }, { "x-forwarded-for": uniqueIp() })));
    expect(res.status).toBe(400);
  });

  it("rejects an unsupported content type", async () => {
    const res = await withSession({ user: sessionUser }, () => GET(makePresignRequest({ filename: "x.exe", contentType: "application/x-msdownload", fileSize: "10" }, { "x-forwarded-for": uniqueIp() })));
    expect(res.status).toBe(400);
  });

  it("rejects a file exceeding the size cap for its type", async () => {
    const res = await withSession({ user: sessionUser }, () => GET(makePresignRequest({ filename: "x.jpg", contentType: "image/jpeg", fileSize: String(11 * 1024 * 1024) }, { "x-forwarded-for": uniqueIp() })));
    expect(res.status).toBe(400);
  });

  it("returns a presigned upload URL and the resulting public fileUrl", async () => {
    const res = await withSession({ user: sessionUser }, () => GET(makePresignRequest({ filename: "x.jpg", contentType: "image/jpeg", fileSize: "1024" }, { "x-forwarded-for": uniqueIp() })));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.uploadUrl).toBe("https://cdn.example.com/presigned");
    expect(json.fileUrl).toBe(`https://cdn.example.com/users/${sessionUser.id}/fixed-id.jpg`);
  });

  it("returns 500 and logs on an unexpected error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    getUserStorageUsageMock.mockRejectedValue(new Error("R2 down"));
    const res = await withSession({ user: sessionUser }, () => GET(makePresignRequest({ filename: "x.jpg", contentType: "image/jpeg", fileSize: "1024" }, { "x-forwarded-for": uniqueIp() })));
    expect(res.status).toBe(500);
  });
});
