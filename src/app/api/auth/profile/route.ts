import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { sanitizeString } from '@/lib/sanitize';
import { validateEmail } from '@/lib/validation';
import { logError } from '@/lib/logger';

export async function PATCH(request: Request) {
  try {
    const session = await getSession();
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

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
      where: { phone: session.user.phone },
      data: updateData,
    });

    const { password, ...userWithoutPassword } = updatedUser;
    void password;
    return NextResponse.json({ user: userWithoutPassword });
  } catch (error) {
    logError('Profile update', error);
    return NextResponse.json({ error: 'Erro ao atualizar perfil' }, { status: 500 });
  }
}
