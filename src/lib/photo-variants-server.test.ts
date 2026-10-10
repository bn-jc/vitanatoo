import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import sharp from "sharp";
import { mockClient } from "aws-sdk-client-mock";
import { PutObjectCommand, GetObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { s3 } from "@/lib/storage";
import { makeSmallPhoto, storeSmallPhoto, backfillSmallPhotos, invitationPhotoUrls } from "./photo-variants-server";

const s3Mock = mockClient(s3);
const photo = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: "#b9a58a" } }).jpeg().toBuffer();

beforeEach(() => {
  s3Mock.reset();
  vi.stubEnv("S3_PUBLIC_URL", "https://cdn.example.com");
});
afterEach(() => vi.unstubAllEnvs());

describe("makeSmallPhoto", () => {
  it("makes an 800px-wide WebP, keeping the shape", async () => {
    const meta = await sharp(await makeSmallPhoto(await photo(1600, 1200))).metadata();
    expect(meta).toMatchObject({ format: "webp", width: 800, height: 600 });
  });

  it("never enlarges a small photo", async () => {
    expect((await sharp(await makeSmallPhoto(await photo(600, 600))).metadata()).width).toBe(600);
  });
});

describe("storeSmallPhoto", () => {
  it("stores it next to the photo", async () => {
    s3Mock.on(PutObjectCommand).resolves({});
    expect(await storeSmallPhoto("users/u1/abc.jpg", await photo(1600, 1200))).toBe(true);
    expect(s3Mock.commandCalls(PutObjectCommand)[0].args[0].input).toMatchObject({ Key: "users/u1/abc.w800.webp", ContentType: "image/webp" });
  });

  it("has nothing to store for a GIF", async () => {
    expect(await storeSmallPhoto("users/u1/abc.gif", Buffer.from("gif"))).toBe(false);
    expect(s3Mock.commandCalls(PutObjectCommand)).toHaveLength(0);
  });
});

describe("invitationPhotoUrls", () => {
  it("lists the cover, story, couple and gallery photos", () => {
    expect(invitationPhotoUrls({
      splashImage: "a.jpg", storyImage: null, brideImage: "b.jpg", groomImage: undefined,
      galleryImages: JSON.stringify([{ url: "g1.jpg" }, "g2.jpg"]),
    })).toEqual(["a.jpg", "b.jpg", "g1.jpg", "g2.jpg"]);
  });
});

describe("backfillSmallPhotos", () => {
  it("makes the missing small copies and skips the ones there", async () => {
    const original = await photo(1600, 1200);
    s3Mock.on(HeadObjectCommand, { Key: "users/u1/old.w800.webp" }).rejects(new Error("NotFound"));
    s3Mock.on(HeadObjectCommand, { Key: "users/u1/new.w800.webp" }).resolves({});
    s3Mock.on(GetObjectCommand).resolves({ Body: { transformToByteArray: async () => new Uint8Array(original) } } as never);
    s3Mock.on(PutObjectCommand).resolves({});

    const result = await backfillSmallPhotos([
      "https://cdn.example.com/users/u1/old.jpg",
      "https://cdn.example.com/users/u1/new.jpg",
      "https://images.unsplash.com/demo.jpg", // not ours
    ]);

    expect(result).toEqual({ made: 1, failed: 0 });
    expect(s3Mock.commandCalls(PutObjectCommand).map(c => c.args[0].input.Key)).toEqual(["users/u1/old.w800.webp"]);
  });

  it("counts a photo it couldn't read as failed, so it's retried next time", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    s3Mock.on(HeadObjectCommand).rejects(new Error("NotFound"));
    s3Mock.on(GetObjectCommand).rejects(new Error("S3 down"));
    expect(await backfillSmallPhotos(["https://cdn.example.com/users/u1/old.jpg"])).toEqual({ made: 0, failed: 1 });
  });
});
