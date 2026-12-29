import { UPLOAD_FAILED } from "@/lib/upload";
import { NextRequest, NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { s3, STORAGE_BUCKET, getStoragePublicUrl, buildUploadKey } from "@/lib/storage";
import { nanoid } from "nanoid";
import { requireSession } from "@/lib/apiAuth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logError } from "@/lib/logger";
import { storeSmallPhoto } from "@/lib/photo-variants-server";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(ip, "upload", 10)) {
      return NextResponse.json({ error: "Demasiados carregamentos de ficheiros. Por favor, aguarde um momento." }, { status: 429 });
    }

    const { session, response } = await requireSession();
    if (response) return response;

    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "Escolha um ficheiro." }, { status: 400 });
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
      return NextResponse.json({ error: "Este tipo de ficheiro não é aceite. Escolha outro." }, { status: 400 });
    }

    // Dynamic File Size Limits
    const isAudio = file.type.toLowerCase().startsWith("audio/");

    let maxSize = 10 * 1024 * 1024; // 10MB for images
    if (isAudio) {
      maxSize = 15 * 1024 * 1024; // 15MB for music tracks
    }

    if (file.size > maxSize) {
      const sizeInMb = maxSize / (1024 * 1024);
      return NextResponse.json({ error: `O ficheiro é demasiado grande: pode ter até ${sizeInMb} MB.` }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileName = buildUploadKey(session.user.id, nanoid(), fileExtension);

    const command = new PutObjectCommand({
      Bucket: STORAGE_BUCKET,
      Key: fileName,
      Body: buffer,
      ContentType: file.type,
    });

    await s3.send(command);

    // The small copy guests' phones load (src/lib/photo-variants.ts). Not
    // worth failing the upload over: the invitation falls back to the photo.
    if (!isAudio) {
      try {
        await storeSmallPhoto(fileName, buffer);
      } catch (error) {
        logError("Upload small copy", error);
      }
    }

    const fileUrl = `${getStoragePublicUrl()}/${fileName}`;

    return NextResponse.json({ url: fileUrl });
  } catch (error) {
    logError("Upload", error);
    return NextResponse.json({ error: UPLOAD_FAILED }, { status: 500 });
  }
}
