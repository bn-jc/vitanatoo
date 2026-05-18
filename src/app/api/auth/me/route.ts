import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession, login } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        phone: true,
        name: true,
        role: true
      }
    });

    if (!dbUser) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    // Silently refresh the cookie if the role has been modified in the database
    if (dbUser.role !== session.user.role) {
      await login(dbUser);
    }

    return NextResponse.json({ user: dbUser });
  } catch (error) {
    console.error("Auth me error:", error);
    return NextResponse.json({ user: session.user });
  }
}
