import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { mockClient } from "aws-sdk-client-mock";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { makeInvitation } from "@/test/fixtures";
import { s3 } from "./storage";
import { deleteInvitationWithFiles } from "./delete-invitation";

const s3Mock = mockClient(s3);
const CDN = "https://cdn.example.com";

beforeEach(() => {
  resetPrismaMock();
  s3Mock.reset();
  s3Mock.on(DeleteObjectCommand).resolves({});
  vi.stubEnv("S3_PUBLIC_URL", CDN);
  vi.stubEnv("S3_KEY_PREFIX", "");
});
afterEach(() => vi.unstubAllEnvs());

it("keeps the photos and music a copy of the invitation still shows", async () => {
  const sabado = makeInvitation({ id: "sab", userId: "u1", splashImage: `${CDN}/users/u1/capa.jpg`, musicUrl: `${CDN}/users/u1/musica.mp3`, galleryImages: JSON.stringify([`${CDN}/users/u1/g1.jpg`, `${CDN}/users/u1/g2.jpg`]) });
  const domingo = makeInvitation({ id: "dom", userId: "u1", splashImage: `${CDN}/users/u1/capa.jpg`, galleryImages: JSON.stringify([{ url: `${CDN}/users/u1/g1.jpg` }]) });
  prismaMock.invitation.findMany.mockResolvedValue([domingo]);
  await deleteInvitationWithFiles(sabado);
  expect(prismaMock.invitation.findMany).toHaveBeenCalledWith({ where: { userId: "u1", id: { not: "sab" } } });
  expect(s3Mock.commandCalls(DeleteObjectCommand).map((c) => c.args[0].input.Key).sort()).toEqual(["users/u1/g2.jpg", "users/u1/g2.w800.webp", "users/u1/musica.mp3"]);
  expect(prismaMock.invitation.delete).toHaveBeenCalledWith({ where: { id: "sab" } });
});
