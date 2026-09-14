import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import bcrypt from "bcryptjs";
import { sanitizeString } from "@/lib/sanitize";
import { ListObjectsV2Command } from "@aws-sdk/client-s3";
import { r2, R2_BUCKET, getR2Key, deleteInvitationAssets, getGalleryImageUrl } from "@/lib/r2";

export async function GET() {
  const session = await getSession();
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "ACCOUNTING")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // 1. Automatically remove invitations with eventDate > 30 days in the past
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const expiredInvitations = await prisma.invitation.findMany({
      where: {
        eventDate: {
          lt: thirtyDaysAgo
        }
      }
    });

    for (const invite of expiredInvitations) {
      try {
        await deleteInvitationAssets(invite);
      } catch (err) {
        console.error(`Failed to delete assets for expired invitation ${invite.id}:`, err);
      }
      try {
        await prisma.invitation.delete({
          where: { id: invite.id }
        });
      } catch (err) {
        console.error(`Failed to delete expired invitation ${invite.id} from DB:`, err);
      }
    }

    // 2. Fetch all files from R2 to map sizes (skip if not ADMIN)
    const r2FilesMap = new Map<string, number>();
    if (session.user.role === "ADMIN") {
      try {
        const listCommand = new ListObjectsV2Command({ Bucket: R2_BUCKET });
        const listRes = await r2.send(listCommand);
        if (listRes.Contents) {
          for (const item of listRes.Contents) {
            if (item.Key && item.Size !== undefined) {
              r2FilesMap.set(item.Key, item.Size);
            }
          }
        }
      } catch (e) {
        console.error("Failed to list R2 files for admin space calculation:", e);
      }
    }

    // 3. Fetch all users with their invitations (with media fields) — ADMIN only
    let users: any[] = [];
    let totalSpaceUsed = 0;

    if (session.user.role === "ADMIN") {
      const dbUsers = await prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          invitations: {
            select: {
              id: true,
              title: true,
              eventDate: true,
              status: true,
              brideImage: true,
              groomImage: true,
              heroImage: true,
              splashImage: true,
              videoUrl: true,
              storyImage: true,
              musicUrl: true,
              galleryImages: true
            }
          },
          _count: {
            select: { invitations: true }
          }
        }
      });

      // 4. Calculate exactly what user is using what space
      users = dbUsers.map((user: any) => {
        let spaceUsed = 0;

        for (const invite of user.invitations) {
          const keysToSum = new Set<string>();

          const bKey = getR2Key(invite.brideImage);
          if (bKey) keysToSum.add(bKey);

          const gKey = getR2Key(invite.groomImage);
          if (gKey) keysToSum.add(gKey);

          const hKey = getR2Key(invite.heroImage);
          if (hKey) keysToSum.add(hKey);

          const sKey = getR2Key(invite.splashImage);
          if (sKey) keysToSum.add(sKey);

          const cvKey = getR2Key(invite.videoUrl);
          if (cvKey) keysToSum.add(cvKey);

          const stKey = getR2Key(invite.storyImage);
          if (stKey) keysToSum.add(stKey);

          const mKey = getR2Key(invite.musicUrl);
          if (mKey) keysToSum.add(mKey);

          // Parse gallery images
          const parseImages = (field: any): unknown[] => {
            if (!field) return [];
            if (Array.isArray(field)) return field;
            try {
              const parsed = JSON.parse(field);
              return Array.isArray(parsed) ? parsed : [];
            } catch {
              return [];
            }
          };

          const galleryImages = parseImages(invite.galleryImages);
          for (const img of galleryImages) {
            const k = getR2Key(getGalleryImageUrl(img));
            if (k) keysToSum.add(k);
          }

          // Sum R2 sizes
          for (const key of keysToSum) {
            const size = r2FilesMap.get(key) || 0;
            spaceUsed += size;
          }
        }

        return {
          id: user.id,
          phone: user.phone,
          name: user.name,
          role: user.role,
          createdAt: user.createdAt,
          _count: user._count,
          invitations: user.invitations.map((inv: any) => ({
            id: inv.id,
            title: inv.title,
            eventDate: inv.eventDate,
            status: inv.status
          })),
          spaceUsed
        };
      });

      totalSpaceUsed = users.reduce((sum, u) => sum + (u.spaceUsed || 0), 0);
    }

    // Global platform metrics
    const totalUsers = await prisma.user.count();
    const totalInvitations = await prisma.invitation.count();
    const totalGuests = await prisma.guest.count();
    const confirmedGuests = await prisma.guest.count({
      where: { status: "CONFIRMED" }
    });
    
    const pendingPaymentsCount = await prisma.payment.count({
      where: { status: "PENDING" }
    });

    return NextResponse.json({
      users,
      stats: {
        totalUsers,
        totalInvitations,
        totalGuests,
        confirmedGuests,
        totalSpaceUsed,
        pendingPaymentsCount
      }
    });
  } catch (error) {
    console.error("Admin fetch error:", error);
    return NextResponse.json({ error: "Failed to load admin stats" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { name, phone, password, role } = await req.json();

    if (!name || !phone || !password) {
      return NextResponse.json({ error: "Todos os campos são obrigatórios" }, { status: 400 });
    }

    const targetRole = role === "ACCOUNTING" ? "ACCOUNTING" : "ADMIN";

    // Sanitize input
    const cleanName = sanitizeString(name);
    let cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.startsWith("258") && cleanPhone.length === 12) {
      cleanPhone = cleanPhone.slice(3);
    }

    const validPrefixes = ["82", "83", "84", "85", "86", "87"];
    const hasValidPrefix = validPrefixes.some(p => cleanPhone.startsWith(p));

    if (cleanPhone.length !== 9 || !hasValidPrefix) {
      return NextResponse.json({ error: "Telemóvel inválido. Apenas são permitidos números moçambicanos válidos." }, { status: 400 });
    }

    // Check if user already exists
    const existing = await prisma.user.findUnique({
      where: { phone: cleanPhone }
    });

    if (existing) {
      return NextResponse.json({ error: "Este telemóvel já está registado" }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newAdmin = await prisma.user.create({
      data: {
        phone: cleanPhone,
        name: cleanName,
        password: hashedPassword,
        role: targetRole
      },
      select: {
        id: true,
        name: true,
        phone: true,
        role: true,
        createdAt: true,
        _count: {
          select: { invitations: true }
        }
      }
    });

    return NextResponse.json({
      ...newAdmin,
      spaceUsed: 0
    }, { status: 201 });
  } catch (error) {
    console.error("Create admin error:", error);
    return NextResponse.json({ error: "Erro ao criar administrador" }, { status: 500 });
  }
}
