import { NextRequest, NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2, R2_BUCKET, getR2PublicUrl, getUserStorageUsage } from "@/lib/r2";
import { nanoid } from "nanoid";
import { getSession } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
    if (!checkRateLimit(ip, "upload", 10)) {
      return NextResponse.json({ error: "Demasiados carregamentos de ficheiros. Por favor, aguarde um momento." }, { status: 429 });
    }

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
      "audio/mpeg", "audio/mp3", "audio/wav", "audio/ogg", "audio/x-m4a"
    ];
    const allowedExtensions = [
      "jpeg", "jpg", "png", "webp", "gif",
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

    let maxSize = 10 * 1024 * 1024; // 10MB for images
    if (isAudio) {
      maxSize = 15 * 1024 * 1024; // 15MB for music tracks
    }

    if (file.size > maxSize) {
      const sizeInMb = maxSize / (1024 * 1024);
      return NextResponse.json({ error: `File exceeds maximum allowed size of ${sizeInMb}MB` }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileName = `users/${session.user.id}/${nanoid()}.${fileExtension}`;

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
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
    if (!checkRateLimit(ip, "upload", 10)) {
      return NextResponse.json({ error: "Demasiados carregamentos de ficheiros. Por favor, aguarde um momento." }, { status: 429 });
    }

    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const filename = searchParams.get("filename");
    const contentType = searchParams.get("contentType");
    const fileSizeStr = searchParams.get("fileSize");

    if (!filename || !contentType || !fileSizeStr) {
      return NextResponse.json({ error: "Parâmetros em falta (filename, contentType, fileSize)" }, { status: 400 });
    }

    const fileSize = parseInt(fileSizeStr, 10);
    if (isNaN(fileSize) || fileSize <= 0) {
      return NextResponse.json({ error: "Tamanho de ficheiro inválido." }, { status: 400 });
    }

    // 1. Quota Check
    const currentUsage = await getUserStorageUsage(session.user.id);
    const quotaLimit = 100 * 1024 * 1024; // 100MB
    if (currentUsage + fileSize > quotaLimit) {
      return NextResponse.json({ 
        error: `Atingiu o limite de armazenamento de 100MB (Espaço utilizado: ${(currentUsage / (1024 * 1024)).toFixed(2)}MB). Por favor, remova ficheiros antes de carregar mais.` 
      }, { status: 400 });
    }

    // 2. MIME & Extension Checks
    const allowedMimeTypes = [
      "image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif",
      "audio/mpeg", "audio/mp3", "audio/wav", "audio/ogg", "audio/x-m4a"
    ];
    const allowedExtensions = [
      "jpeg", "jpg", "png", "webp", "gif",
      "mp3", "mpeg", "wav", "ogg", "m4a"
    ];

    const rawExtension = filename.split(".").pop() || "";
    const fileExtension = rawExtension.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();

    if (!allowedMimeTypes.includes(contentType.toLowerCase()) || !allowedExtensions.includes(fileExtension)) {
      return NextResponse.json({ error: "Tipo de ficheiro ou extensão não suportado" }, { status: 400 });
    }

    // 3. Size Checks
    const isImage = contentType.toLowerCase().startsWith("image/");
    const isAudio = contentType.toLowerCase().startsWith("audio/");

    let maxSize = 10 * 1024 * 1024; // 10MB
    if (isAudio) {
      maxSize = 15 * 1024 * 1024; // 15MB
    }

    if (fileSize > maxSize) {
      const sizeInMb = maxSize / (1024 * 1024);
      return NextResponse.json({ error: `O ficheiro excede o tamanho máximo de ${sizeInMb}MB` }, { status: 400 });
    }

    // 4. Generate Key & Presigned URL
    const key = `users/${session.user.id}/${nanoid()}.${fileExtension}`;
    const command = new PutObjectCommand({
      Bucket: R2_BUCKET,
      Key: key,
      ContentType: contentType,
    });

    const uploadUrl = await getSignedUrl(r2, command, { expiresIn: 3600 });
    const fileUrl = `${getR2PublicUrl()}/${key}`;

    return NextResponse.json({ uploadUrl, fileUrl });
  } catch (error) {
    console.error("Presigned URL generation error:", error);
    return NextResponse.json({ error: "Falha ao gerar autorização de carregamento." }, { status: 500 });
  }
}
