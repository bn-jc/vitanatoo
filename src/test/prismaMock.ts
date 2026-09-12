import { mockDeep, mockReset, type DeepMockProxy } from "vitest-mock-extended";
import type { PrismaClient } from "@prisma/client";

export type PrismaMock = DeepMockProxy<PrismaClient>;

// Module-level singleton so a `vi.mock("@/lib/db", ...)` factory (which runs
// before test bodies, due to Vitest's mock hoisting) and the test body itself
// share the exact same mock instance.
export const prismaMock: PrismaMock = mockDeep<PrismaClient>();

export function resetPrismaMock() {
  mockReset(prismaMock);
}
