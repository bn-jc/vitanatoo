import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { mockClient } from "aws-sdk-client-mock";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { prismaMock } from "@/test/prismaMock";

// storage.ts imports `prisma` from @/lib/db (an apparently-unused import), which
// would otherwise trigger db.ts's real import-time side effects.
vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import {
  s3,
  STORAGE_BUCKET,
  getStoragePublicUrl,
  getStorageKey,
  buildUploadKey,
  getGalleryImageUrl,
  deleteStorageAsset,
  deleteInvitationAssets,
} from "./storage";

const s3Mock = mockClient(s3);

beforeEach(() => {
  s3Mock.reset();
  vi.stubEnv("S3_PUBLIC_URL", "https://cdn.example.com");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getStoragePublicUrl", () => {
  it("strips a trailing slash from the configured public URL", () => {
    vi.stubEnv("S3_PUBLIC_URL", "https://cdn.example.com/");
    expect(getStoragePublicUrl()).toBe("https://cdn.example.com");
  });

  it("leaves a URL without a trailing slash unchanged", () => {
    expect(getStoragePublicUrl()).toBe("https://cdn.example.com");
  });
});

describe("buildUploadKey", () => {
  it("is users/{userId}/{id}.{ext} with no S3_KEY_PREFIX", () => {
    vi.stubEnv("S3_KEY_PREFIX", "");
    expect(buildUploadKey("u1", "abc", "jpg")).toBe("users/u1/abc.jpg");
  });

  it("prepends S3_KEY_PREFIX, adding a missing trailing slash and stripping leading ones", () => {
    vi.stubEnv("S3_KEY_PREFIX", "/ana-joao");
    expect(buildUploadKey("u1", "abc", "jpg")).toBe("ana-joao/users/u1/abc.jpg");
  });

  it("round-trips through getStorageKey so prefixed media can still be deleted", () => {
    vi.stubEnv("S3_KEY_PREFIX", "ana-joao/");
    const key = buildUploadKey("u1", "abc", "jpg");
    expect(getStorageKey(`${getStoragePublicUrl()}/${key}`)).toBe("ana-joao/users/u1/abc.jpg");
  });
});

describe("getStorageKey", () => {
  it("extracts the key from a URL under the public base", () => {
    expect(getStorageKey("https://cdn.example.com/users/u1/photo.jpg")).toBe("users/u1/photo.jpg");
  });

  it("returns null for null/undefined input", () => {
    expect(getStorageKey(null)).toBeNull();
    expect(getStorageKey(undefined)).toBeNull();
  });

  it("returns null for a URL that doesn't start with the public base", () => {
    expect(getStorageKey("https://other-host.com/users/u1/photo.jpg")).toBeNull();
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

describe("deleteStorageAsset", () => {
  it("deletes the photo and its small copy", async () => {
    s3Mock.on(DeleteObjectCommand).resolves({});
    await deleteStorageAsset("https://cdn.example.com/users/u1/photo.jpg");
    expect(s3Mock.commandCalls(DeleteObjectCommand).map(c => c.args[0].input)).toEqual([
      { Bucket: STORAGE_BUCKET, Key: "users/u1/photo.jpg" },
      { Bucket: STORAGE_BUCKET, Key: "users/u1/photo.w800.webp" },
    ]);
  });

  it("deletes just the file for audio and other non-photos", async () => {
    s3Mock.on(DeleteObjectCommand).resolves({});
    await deleteStorageAsset("https://cdn.example.com/users/u1/song.mp3");
    expect(s3Mock.commandCalls(DeleteObjectCommand)).toHaveLength(1);
  });

  it("does nothing for a null/unresolvable URL", async () => {
    await deleteStorageAsset(null);
    await deleteStorageAsset("https://other-host.com/x.jpg");
    expect(s3Mock.commandCalls(DeleteObjectCommand)).toHaveLength(0);
  });

  it("swallows a delete failure instead of throwing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    s3Mock.on(DeleteObjectCommand).rejects(new Error("S3 down"));
    await expect(deleteStorageAsset("https://cdn.example.com/x.jpg")).resolves.toBeUndefined();
  });
});

describe("deleteInvitationAssets", () => {
  it("deletes every image/media field that resolves to a key", async () => {
    s3Mock.on(DeleteObjectCommand).resolves({});
    await deleteInvitationAssets({
      userId: "u1",
      brideImage: "https://cdn.example.com/users/u1/a.jpg",
      groomImage: "https://cdn.example.com/users/u1/b.jpg",
      heroImage: null,
      splashImage: undefined,
      videoUrl: "https://cdn.example.com/users/u1/c.mp4",
      storyImage: null,
      musicUrl: null,
    });
    // a.jpg and b.jpg with their small copies, and the video.
    expect(s3Mock.commandCalls(DeleteObjectCommand)).toHaveLength(5);
  });

  it("parses a JSON-string galleryImages field and deletes each image", async () => {
    s3Mock.on(DeleteObjectCommand).resolves({});
    await deleteInvitationAssets({
      userId: "u1",
      galleryImages: JSON.stringify(["https://cdn.example.com/users/u1/g1.jpg", "https://cdn.example.com/users/u1/g2.jpg"]),
    });
    expect(s3Mock.commandCalls(DeleteObjectCommand)).toHaveLength(4); // each photo and its small copy
  });

  it("accepts galleryImages already as an array", async () => {
    s3Mock.on(DeleteObjectCommand).resolves({});
    await deleteInvitationAssets({
      userId: "u1", galleryImages: ["https://cdn.example.com/users/u1/g1.jpg"] });
    expect(s3Mock.commandCalls(DeleteObjectCommand)).toHaveLength(2); // each photo and its small copy
  });

  it("deletes gallery images stored as {url, caption} objects", async () => {
    s3Mock.on(DeleteObjectCommand).resolves({});
    await deleteInvitationAssets({
      userId: "u1",
      galleryImages: JSON.stringify([
        { url: "https://cdn.example.com/users/u1/g1.jpg", caption: "First dance" },
        { url: "https://cdn.example.com/users/u1/g2.jpg" },
      ]),
    });
    expect(s3Mock.commandCalls(DeleteObjectCommand)).toHaveLength(4); // each photo and its small copy
  });

  it("swallows malformed galleryImages JSON instead of throwing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    s3Mock.on(DeleteObjectCommand).resolves({});
    await expect(deleteInvitationAssets({ userId: "u1", galleryImages: "{not json" })).resolves.toBeUndefined();
    expect(s3Mock.commandCalls(DeleteObjectCommand)).toHaveLength(0);
  });

  it("dedupes identical keys so each is only deleted once", async () => {
    s3Mock.on(DeleteObjectCommand).resolves({});
    await deleteInvitationAssets({
      userId: "u1",
      brideImage: "https://cdn.example.com/users/u1/same.jpg",
      groomImage: "https://cdn.example.com/users/u1/same.jpg",
    });
    expect(s3Mock.commandCalls(DeleteObjectCommand)).toHaveLength(2); // the photo and its small copy, once
  });

  it("keeps the files another of the owner's invitations still shows", async () => {
    s3Mock.on(DeleteObjectCommand).resolves({});
    await deleteInvitationAssets({
      userId: "u1",
      splashImage: "https://cdn.example.com/users/u1/shared.jpg",
      brideImage: "https://cdn.example.com/users/u1/own.jpg",
    }, new Set(["shared.jpg"]));
    expect(s3Mock.commandCalls(DeleteObjectCommand).map((c) => c.args[0].input.Key)).toEqual(["users/u1/own.jpg", "users/u1/own.w800.webp"]);
  });

  it("never deletes a file outside the owner's own folder, whatever the invitation links to", async () => {
    s3Mock.on(DeleteObjectCommand).resolves({});
    await deleteInvitationAssets({
      userId: "u1",
      splashImage: "https://cdn.example.com/users/u2/their-photo.jpg",
      brideImage: "https://cdn.example.com/users/u1/mine.jpg",
    });
    const keys = s3Mock.commandCalls(DeleteObjectCommand).map((c) => c.args[0].input.Key);
    expect(keys).toEqual(["users/u1/mine.jpg", "users/u1/mine.w800.webp"]);
  });
});
