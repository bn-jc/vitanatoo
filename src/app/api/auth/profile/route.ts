import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { requireSession } from '@/lib/apiAuth';
import { sanitizeString } from '@/lib/sanitize';
import { validateEmail } from '@/lib/validation';
import { logError } from '@/lib/logger';

export async function PATCH(request: Request) {
  try {
    const { session, response } = await requireSession();
    if (response) return response;

    const body = await request.json();
    const { name, email } = body;

    const updateData: Prisma.UserUpdateInput = {};
    if (name !== undefined) {
      const cleanName = sanitizeString(String(name));
      if (cleanName.length > 100) {
        return NextResponse.json({ error: 'O nome não pode ter mais de 100 caracteres.' }, { status: 400 });
      }
      updateData.name = cleanName;
    }
    if (email !== undefined) {
      const cleanEmail = sanitizeString(String(email)).trim();
      const emailError = validateEmail(cleanEmail);
      if (emailError) {
        return NextResponse.json({ error: emailError }, { status: 400 });
      }
      updateData.email = cleanEmail || null;
    }

    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: updateData,
      // Only what the profile page shows: the rest of the row is the server's.
      select: { id: true, phone: true, name: true, email: true },
    });

    return NextResponse.json({ user: updatedUser });
  } catch (error) {
    logError('Profile update', error);
    return NextResponse.json({ error: 'Erro ao atualizar perfil' }, { status: 500 });
  }
}
