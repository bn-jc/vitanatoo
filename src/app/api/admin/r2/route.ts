import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { r2, R2_BUCKET, getR2Key, deleteR2Asset } from "@/lib/r2";
import { ListObjectsV2Command } from "@aws-sdk/client-s3";

export async function GET() {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // 1. Fetch all objects from R2 (handling pagination if >1000 objects exist)
    let isTruncated = true;
    let continuationToken: string | undefined = undefined;
    const allObjects: any[] = [];

    while (isTruncated) {
      const command: any = {
        Bucket: R2_BUCKET,
      };
      if (continuationToken) {
        command.ContinuationToken = continuationToken;
      }
      const listCommand = new ListObjectsV2Command(command);
      const response = await r2.send(listCommand);
      
      if (response.Contents) {
        allObjects.push(...response.Contents);
      }
      isTruncated = response.IsTruncated || false;
      continuationToken = response.NextContinuationToken;
    }

    // 2. Query all invitations in database to identify active files
    const invitations = await prisma.invitation.findMany();
    const activeKeys = new Set<string>();

    for (const inv of invitations) {
      const fields = [
        inv.brideImage,
        inv.groomImage,
        inv.heroImage,
        inv.splashImage,
        inv.coupleVideoUrl,
        inv.storyImage,
        inv.musicUrl
      ];

      for (const url of fields) {
        const key = getR2Key(url);
        if (key) activeKeys.add(key);
      }

      if (inv.galleryImages) {
        try {
          const images = typeof inv.galleryImages === "string"
            ? JSON.parse(inv.galleryImages)
            : inv.galleryImages;
          if (Array.isArray(images)) {
            for (const img of images) {
              const key = getR2Key(img);
              if (key) activeKeys.add(key);
            }
          }
        } catch (e) {
          console.error("Failed to parse gallery images during audit:", e);
        }
      }
    }

    // 3. Compute audit and orphan metrics
    let totalSize = 0;
    const orphans: any[] = [];
    let orphanSize = 0;

    for (const obj of allObjects) {
      if (!obj.Key) continue;
      const size = obj.Size || 0;
      totalSize += size;

      if (!activeKeys.has(obj.Key)) {
        orphans.push({
          key: obj.Key,
          size: size,
          lastModified: obj.LastModified
        });
        orphanSize += size;
      }
    }

    return NextResponse.json({
      success: true,
      metrics: {
        totalFiles: allObjects.length,
        totalSize: totalSize,
        orphanCount: orphans.length,
        orphanSize: orphanSize,
        mismatchCount: orphans.length,
        dbReferences: activeKeys.size
      },
      orphans: orphans.slice(0, 100) // limit returned list detail to 100 items to avoid payload bloating
    });
  } catch (error) {
    console.error("Failed to execute R2 storage audit:", error);
    return NextResponse.json({ error: "Erro ao auditar o armazenamento R2" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { keys } = await req.json();
    if (!keys || !Array.isArray(keys)) {
      return NextResponse.json({ error: "Nenhuma chave especificada para eliminação." }, { status: 400 });
    }

    let deletedCount = 0;
    const publicUrl = process.env.R2_PUBLIC_URL || "https://dummy-public.r2.endpoint.com";

    for (const key of keys) {
      if (!key) continue;
      // Re-create the public URL structure required by deleteR2Asset
      const mockUrl = `${publicUrl.endsWith("/") ? publicUrl.slice(0, -1) : publicUrl}/${key}`;

      const payload = {
        key,
        mockUrl
      };

      const exists = await prisma.deletedItem.findUnique({
        where: { originalId: key }
      });

      if (!exists) {
        await prisma.deletedItem.create({
          data: {
            type: "FILE",
            originalId: key,
            name: key.split("/").pop() || key,
            payload: JSON.stringify(payload),
            deletedBy: session.user.phone
          }
        });
      }
      deletedCount++;
    }

    return NextResponse.json({
      success: true,
      deletedCount: deletedCount
    });
  } catch (error) {
    console.error("Failed to delete orphan R2 files:", error);
    return NextResponse.json({ error: "Erro ao remover ficheiros órfãos" }, { status: 500 });
  }
}

export async function DELETE() {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // 1. Fetch all objects from R2
    let isTruncated = true;
    let continuationToken: string | undefined = undefined;
    const allObjects: any[] = [];

    while (isTruncated) {
      const command: any = {
        Bucket: R2_BUCKET,
      };
      if (continuationToken) {
        command.ContinuationToken = continuationToken;
      }
      const listCommand = new ListObjectsV2Command(command);
      const response = await r2.send(listCommand);
      
      if (response.Contents) {
        allObjects.push(...response.Contents);
      }
      isTruncated = response.IsTruncated || false;
      continuationToken = response.NextContinuationToken;
    }

    // 2. Query all invitations in database to identify active files
    const invitations = await prisma.invitation.findMany();
    const activeKeys = new Set<string>();

    for (const inv of invitations) {
      const fields = [
        inv.brideImage,
        inv.groomImage,
        inv.heroImage,
        inv.splashImage,
        inv.coupleVideoUrl,
        inv.storyImage,
        inv.musicUrl
      ];

      for (const url of fields) {
        const key = getR2Key(url);
        if (key) activeKeys.add(key);
      }

      if (inv.galleryImages) {
        try {
          const images = typeof inv.galleryImages === "string"
            ? JSON.parse(inv.galleryImages)
            : inv.galleryImages;
          if (Array.isArray(images)) {
            for (const img of images) {
              const key = getR2Key(img);
              if (key) activeKeys.add(key);
            }
          }
        } catch (e) {
          console.error("Failed to parse gallery images during audit:", e);
        }
      }
    }

    // 3. Compute audit and orphan metrics
    const orphanKeys: string[] = [];
    for (const obj of allObjects) {
      if (!obj.Key) continue;
      if (!activeKeys.has(obj.Key)) {
        orphanKeys.push(obj.Key);
      }
    }

    // 4. Delete the collected orphan keys
    let deletedCount = 0;
    const publicUrl = process.env.R2_PUBLIC_URL || "https://dummy-public.r2.endpoint.com";

    for (const key of orphanKeys) {
      if (!key) continue;
      const mockUrl = `${publicUrl.endsWith("/") ? publicUrl.slice(0, -1) : publicUrl}/${key}`;

      const payload = {
        key,
        mockUrl
      };

      const exists = await prisma.deletedItem.findUnique({
        where: { originalId: key }
      });

      if (!exists) {
        await prisma.deletedItem.create({
          data: {
            type: "FILE",
            originalId: key,
            name: key.split("/").pop() || key,
            payload: JSON.stringify(payload),
            deletedBy: session.user.phone
          }
        });
      }
      deletedCount++;
    }

    return NextResponse.json({
      success: true,
      deletedCount: deletedCount
    });
  } catch (error) {
    console.error("Failed to clean orphan R2 files:", error);
    return NextResponse.json({ error: "Erro ao limpar ficheiros órfãos" }, { status: 500 });
  }
}
