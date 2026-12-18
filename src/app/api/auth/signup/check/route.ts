import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { freeHandleSuggestions, readSignup, takenProblems } from "@/lib/signup";
import { platformOnly } from "@/lib/platform-only";
import { logError } from "@/lib/logger";

/**
 * The signup form's live check, as the person types: whether the link name
 * is valid and free (with free suggestions from their name otherwise) and
 * whether the phone already has an account. Sign-up can't hide that, so it
 * says so and offers to log in.
 */
export async function POST(req: NextRequest) {
  const notHere = platformOnly();
  if (notHere) return notHere;
  if (!checkRateLimit(getClientIp(req), "signup_check", 60, 60 * 1000)) {
    return NextResponse.json({ error: "Demasiados pedidos. Aguarde um momento." }, { status: 429 });
  }
  try {
    const body = await req.json().catch(() => ({}));
    const { input, problems } = readSignup(body);
    const taken = await takenProblems({
      phone: problems.phone ? "" : input.phone,
      handle: problems.handle ? "" : input.handle,
    });
    const handleProblem = problems.handle ?? taken.handle ?? null;
    return NextResponse.json({
      handle: input.handle ? handleProblem : null,
      phone: input.phone && !problems.phone ? taken.phone ?? null : null,
      suggestions: input.name && (handleProblem || !input.handle) ? await freeHandleSuggestions(input.name, input.handle) : [],
    });
  } catch (error) {
    logError("Signup check", error);
    return NextResponse.json({ error: "Erro ao verificar." }, { status: 500 });
  }
}
