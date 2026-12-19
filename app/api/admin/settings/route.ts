import { NextRequest, NextResponse } from "next/server";
import { requireAdminRequest } from "@/lib/auth";
import {
  cleanupUnusedImages,
  DEFAULT_SETTINGS,
  getFreshCatalogue,
  revalidateCatalogue,
  saveSettingsToGitHub,
} from "@/lib/catalogue";
import { GitHubStorageError } from "@/lib/github";
import { siteSettingsSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function PUT(req: NextRequest) {
  const auth = requireAdminRequest(req);
  if ("response" in auth) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = siteSettingsSchema.safeParse({
    ...(typeof body === "object" && body !== null ? body : {}),
    updatedAt: new Date().toISOString(),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid settings." },
      { status: 400 }
    );
  }

  try {
    const previous = await getFreshCatalogue().catch(() => ({
      settings: DEFAULT_SETTINGS,
    }));
    const oldHero = previous.settings.heroImage;

    const { data } = await saveSettingsToGitHub(parsed.data);

    if (oldHero && oldHero !== data.heroImage) {
      await cleanupUnusedImages([oldHero]);
    }

    revalidateCatalogue();
    return NextResponse.json({ ok: true, settings: data });
  } catch (err) {
    if (err instanceof GitHubStorageError) {
      return NextResponse.json({ error: err.userMessage }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to save settings." },
      { status: 500 }
    );
  }
}
