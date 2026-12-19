import { NextRequest, NextResponse } from "next/server";
import { GitHubStorageError, readGitHubRawFile } from "@/lib/github";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  if (!segments || segments.length === 0) {
    return NextResponse.json({ error: "Missing image path" }, { status: 400 });
  }

  // Only allow serving files inside public/images/
  if (segments[0] !== "images") {
    return NextResponse.json({ error: "Forbidden path" }, { status: 403 });
  }

  const joined = segments.join("/");
  if (
    joined.includes("..") ||
    joined.includes("\\") ||
    !/\.(jpg|jpeg|png|webp)$/i.test(joined)
  ) {
    return NextResponse.json({ error: "Invalid image path" }, { status: 400 });
  }

  try {
    const file = await readGitHubRawFile(`public/${joined}`);
    if (!file) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    return new NextResponse(new Uint8Array(file.buffer), {
      status: 200,
      headers: {
        "Content-Type": file.contentType,
        "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof GitHubStorageError) {
      return NextResponse.json({ error: err.userMessage }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load image" }, { status: 500 });
  }
}
