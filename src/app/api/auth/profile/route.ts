import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireSession } from '@/lib/api-auth';
import { sanitizeString } from '@/lib/sanitize';
import { validateEmail } from '@/lib/validation';
import { logError } from '@/lib/logger';

export async function PATCH(request: Request) {
  try {
    const auth = await requireSession();
    if ('error' in auth) return auth.error;
    const { session } = auth;

    const body = await request.json();
    const { name, email } = body;

    const updateData: any = {};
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

    const { password: _, ...userWithoutPassword } = updatedUser;
    return NextResponse.json({ user: userWithoutPassword });
  } catch (error) {
    logError('Profile update', error);
    return NextResponse.json({ error: 'Erro ao atualizar perfil' }, { status: 500 });
  }
}
