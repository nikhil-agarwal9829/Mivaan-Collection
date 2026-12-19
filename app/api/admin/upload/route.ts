import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminRequest } from "@/lib/auth";
import { cleanupUnusedImages } from "@/lib/catalogue";
import { GitHubStorageError, uploadBinaryFile } from "@/lib/github";
import {
  ALLOWED_IMAGE_EXTENSIONS,
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  slugify,
} from "@/lib/validation";

export const runtime = "nodejs";

function detectImageExtension(buffer: Buffer): "jpg" | "png" | "webp" | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "png";
  }
  // WEBP: "RIFF" .... "WEBP"
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

export async function POST(req: NextRequest) {
  const auth = requireAdminRequest(req);
  if ("response" in auth) return auth.response;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") || "products").trim();
    const categorySlugRaw = String(formData.get("categorySlug") || "general").trim();
    const nameHintRaw = String(formData.get("nameHint") || "item").trim();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No image file provided." },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { error: "Selected image file is empty." },
        { status: 400 }
      );
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Image is too large. Maximum allowed size is 5 MB." },
        { status: 400 }
      );
    }

    const mimeOk = (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(
      file.type.toLowerCase()
    );
    const origExt = file.name.split(".").pop()?.toLowerCase() || "";
    const extOk = (ALLOWED_IMAGE_EXTENSIONS as readonly string[]).includes(origExt);

    if (!mimeOk && !extOk) {
      return NextResponse.json(
        { error: "Unsupported image format. Please upload JPG, JPEG, PNG, or WebP." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const detected = detectImageExtension(buffer);
    if (!detected) {
      return NextResponse.json(
        { error: "File contents do not match a valid JPG, PNG, or WebP image." },
        { status: 400 }
      );
    }

    const folder =
      folderRaw === "categories" || folderRaw === "banners"
        ? folderRaw
        : "products";
    const safeCategory = slugify(categorySlugRaw) || "general";
    const safeHint = slugify(nameHintRaw).slice(0, 32) || "image";
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
    const ext = detected === "jpg" && origExt === "jpeg" ? "jpeg" : detected;
    const filename = `${safeHint}-${uniqueSuffix}.${ext}`;

    const repoPath =
      folder === "products"
        ? `public/images/products/${safeCategory}/${filename}`
        : `public/images/${folder}/${filename}`;

    const uploaded = await uploadBinaryFile(
      repoPath,
      buffer,
      `chore(media): upload ${folder} image ${filename}`
    );

    return NextResponse.json({
      ok: true,
      path: uploaded.path,
      sha: uploaded.sha,
    });
  } catch (err) {
    if (err instanceof GitHubStorageError) {
      return NextResponse.json({ error: err.userMessage }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Image upload failed. Please try again." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = requireAdminRequest(req);
  if ("response" in auth) return auth.response;

  try {
    const body = (await req.json()) as { paths?: string[] };
    const paths = Array.isArray(body?.paths) ? body.paths : [];
    const deleted = await cleanupUnusedImages(paths);
    return NextResponse.json({ ok: true, deleted });
  } catch (err) {
    if (err instanceof GitHubStorageError) {
      return NextResponse.json({ error: err.userMessage }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to clean up image." }, { status: 500 });
  }
}
