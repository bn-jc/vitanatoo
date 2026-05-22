import { NextRequest, NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { r2, R2_BUCKET, getR2PublicUrl, getUserStorageUsage } from "@/lib/r2";
import { nanoid } from "nanoid";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // 100MB Storage Quota Check
    const currentUsage = await getUserStorageUsage(session.user.id);
    const quotaLimit = 100 * 1024 * 1024; // 100MB in bytes
    
    if (currentUsage + file.size > quotaLimit) {
      return NextResponse.json({ 
        error: `Atingiu o limite de armazenamento de 100MB (Espaço utilizado: ${(currentUsage / (1024 * 1024)).toFixed(2)}MB). Por favor, remova ficheiros antes de carregar mais.` 
      }, { status: 400 });
    }

    const allowedMimeTypes = [
      "image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif",
      "video/mp4", "video/webm",
      "audio/mpeg", "audio/mp3", "audio/wav", "audio/ogg", "audio/x-m4a"
    ];
    const allowedExtensions = [
      "jpeg", "jpg", "png", "webp", "gif",
      "mp4", "webm",
      "mp3", "mpeg", "wav", "ogg", "m4a"
    ];

    const rawExtension = file.name.split(".").pop() || "";
    const fileExtension = rawExtension.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();

    if (!allowedMimeTypes.includes(file.type.toLowerCase()) || !allowedExtensions.includes(fileExtension)) {
      return NextResponse.json({ error: "Unsupported file type or extension" }, { status: 400 });
    }

    // Dynamic File Size Limits
    const isImage = file.type.toLowerCase().startsWith("image/");
    const isAudio = file.type.toLowerCase().startsWith("audio/");
    const isVideo = file.type.toLowerCase().startsWith("video/");

    let maxSize = 10 * 1024 * 1024; // Default to 10MB
    if (isVideo) {
      maxSize = 50 * 1024 * 1024; // 50MB for video uploads
    } else if (isAudio) {
      maxSize = 15 * 1024 * 1024; // 15MB for music tracks
    }

    if (file.size > maxSize) {
      const sizeInMb = maxSize / (1024 * 1024);
      return NextResponse.json({ error: `File exceeds maximum allowed size of ${sizeInMb}MB` }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileName = `${nanoid()}.${fileExtension}`;

    const command = new PutObjectCommand({
      Bucket: R2_BUCKET,
      Key: fileName,
      Body: buffer,
      ContentType: file.type,
    });

    await r2.send(command);

    const fileUrl = `${getR2PublicUrl()}/${fileName}`;

    return NextResponse.json({ url: fileUrl });
  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Upload failed", details: error.message }, { status: 500 });
  }
}
