import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { mockClient } from "aws-sdk-client-mock";
import { DeleteObjectCommand, ListObjectsV2Command } from "@aws-sdk/client-s3";
import { prismaMock } from "@/test/prismaMock";

// r2.ts imports `prisma` from @/lib/db (an apparently-unused import), which
// would otherwise trigger db.ts's real import-time side effects.
vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import {
  r2,
  R2_BUCKET,
  getR2PublicUrl,
  getR2Key,
  getGalleryImageUrl,
  deleteR2Asset,
  deleteInvitationAssets,
  getUserStorageUsage,
} from "./r2";

const s3Mock = mockClient(r2);

beforeEach(() => {
  s3Mock.reset();
  vi.stubEnv("R2_PUBLIC_URL", "https://cdn.example.com");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getR2PublicUrl", () => {
  it("strips a trailing slash from the configured public URL", () => {
    vi.stubEnv("R2_PUBLIC_URL", "https://cdn.example.com/");
    expect(getR2PublicUrl()).toBe("https://cdn.example.com");
  });

  it("leaves a URL without a trailing slash unchanged", () => {
    expect(getR2PublicUrl()).toBe("https://cdn.example.com");
  });
});

describe("getR2Key", () => {
  it("extracts the key from a URL under the public base", () => {
    expect(getR2Key("https://cdn.example.com/users/u1/photo.jpg")).toBe("users/u1/photo.jpg");
  });

  it("returns null for null/undefined input", () => {
    expect(getR2Key(null)).toBeNull();
    expect(getR2Key(undefined)).toBeNull();
  });

  it("returns null for a URL that doesn't start with the public base", () => {
    expect(getR2Key("https://other-host.com/users/u1/photo.jpg")).toBeNull();
  });
});

describe("getGalleryImageUrl", () => {
  it("returns a plain string entry unchanged", () => {
    expect(getGalleryImageUrl("https://cdn.example.com/g1.jpg")).toBe("https://cdn.example.com/g1.jpg");
  });

  it("extracts the url from a {url, caption} object entry", () => {
    expect(getGalleryImageUrl({ url: "https://cdn.example.com/g1.jpg", caption: "First dance" })).toBe(
      "https://cdn.example.com/g1.jpg"
    );
  });

  it("returns null for anything without a usable url", () => {
    expect(getGalleryImageUrl(null)).toBeNull();
    expect(getGalleryImageUrl(undefined)).toBeNull();
    expect(getGalleryImageUrl({ caption: "no url" })).toBeNull();
  });
});

describe("deleteR2Asset", () => {
  it("sends a DeleteObjectCommand for a resolvable URL", async () => {
    s3Mock.on(DeleteObjectCommand).resolves({});
    await deleteR2Asset("https://cdn.example.com/users/u1/photo.jpg");
    expect(s3Mock.commandCalls(DeleteObjectCommand)).toHaveLength(1);
    expect(s3Mock.commandCalls(DeleteObjectCommand)[0].args[0].input).toEqual({
      Bucket: R2_BUCKET,
      Key: "users/u1/photo.jpg",
    });
  });

  it("does nothing for a null/unresolvable URL", async () => {
    await deleteR2Asset(null);
    await deleteR2Asset("https://other-host.com/x.jpg");
    expect(s3Mock.commandCalls(DeleteObjectCommand)).toHaveLength(0);
  });

  it("swallows a delete failure instead of throwing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    s3Mock.on(DeleteObjectCommand).rejects(new Error("S3 down"));
    await expect(deleteR2Asset("https://cdn.example.com/x.jpg")).resolves.toBeUndefined();
  });
});

describe("deleteInvitationAssets", () => {
  it("deletes every image/media field that resolves to a key", async () => {
    s3Mock.on(DeleteObjectCommand).resolves({});
    await deleteInvitationAssets({
      brideImage: "https://cdn.example.com/a.jpg",
      groomImage: "https://cdn.example.com/b.jpg",
      heroImage: null,
      splashImage: undefined,
      videoUrl: "https://cdn.example.com/c.mp4",
      storyImage: null,
      musicUrl: null,
    });
    expect(s3Mock.commandCalls(DeleteObjectCommand)).toHaveLength(3);
  });

  it("parses a JSON-string galleryImages field and deletes each image", async () => {
    s3Mock.on(DeleteObjectCommand).resolves({});
    await deleteInvitationAssets({
      galleryImages: JSON.stringify(["https://cdn.example.com/g1.jpg", "https://cdn.example.com/g2.jpg"]),
    });
    expect(s3Mock.commandCalls(DeleteObjectCommand)).toHaveLength(2);
  });

  it("accepts galleryImages already as an array", async () => {
    s3Mock.on(DeleteObjectCommand).resolves({});
    await deleteInvitationAssets({ galleryImages: ["https://cdn.example.com/g1.jpg"] });
    expect(s3Mock.commandCalls(DeleteObjectCommand)).toHaveLength(1);
  });

  it("deletes gallery images stored as {url, caption} objects", async () => {
    s3Mock.on(DeleteObjectCommand).resolves({});
    await deleteInvitationAssets({
      galleryImages: JSON.stringify([
        { url: "https://cdn.example.com/g1.jpg", caption: "First dance" },
        { url: "https://cdn.example.com/g2.jpg" },
      ]),
    });
    expect(s3Mock.commandCalls(DeleteObjectCommand)).toHaveLength(2);
  });

  it("swallows malformed galleryImages JSON instead of throwing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    s3Mock.on(DeleteObjectCommand).resolves({});
    await expect(deleteInvitationAssets({ galleryImages: "{not json" })).resolves.toBeUndefined();
    expect(s3Mock.commandCalls(DeleteObjectCommand)).toHaveLength(0);
  });

  it("dedupes identical keys so each is only deleted once", async () => {
    s3Mock.on(DeleteObjectCommand).resolves({});
    await deleteInvitationAssets({
      brideImage: "https://cdn.example.com/same.jpg",
      groomImage: "https://cdn.example.com/same.jpg",
    });
    expect(s3Mock.commandCalls(DeleteObjectCommand)).toHaveLength(1);
  });
});

describe("getUserStorageUsage", () => {
  it("sums object sizes across a single page of results", async () => {
    s3Mock.on(ListObjectsV2Command).resolves({
      Contents: [{ Size: 100 }, { Size: 250 }],
      IsTruncated: false,
    });
    expect(await getUserStorageUsage("u1")).toBe(350);
  });

  it("follows pagination via ContinuationToken across multiple pages", async () => {
    s3Mock
      .on(ListObjectsV2Command)
      .resolvesOnce({ Contents: [{ Size: 100 }], IsTruncated: true, NextContinuationToken: "page2" })
      .resolvesOnce({ Contents: [{ Size: 50 }], IsTruncated: false });

    expect(await getUserStorageUsage("u1")).toBe(150);
    expect(s3Mock.commandCalls(ListObjectsV2Command)).toHaveLength(2);
    expect(s3Mock.commandCalls(ListObjectsV2Command)[1].args[0].input.ContinuationToken).toBe("page2");
  });

  it("scopes the listing to the user's own prefix", async () => {
    s3Mock.on(ListObjectsV2Command).resolves({ Contents: [], IsTruncated: false });
    await getUserStorageUsage("user-42");
    expect(s3Mock.commandCalls(ListObjectsV2Command)[0].args[0].input.Prefix).toBe("users/user-42/");
  });

  it("returns 0 if listing fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    s3Mock.on(ListObjectsV2Command).rejects(new Error("S3 down"));
    expect(await getUserStorageUsage("u1")).toBe(0);
  });
});
