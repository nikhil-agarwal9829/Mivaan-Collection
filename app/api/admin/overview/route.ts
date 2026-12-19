import { NextRequest, NextResponse } from "next/server";
import { requireAdminRequest } from "@/lib/auth";
import { getDashboardStats, getFreshCatalogue } from "@/lib/catalogue";
import { GitHubStorageError, isGitHubConfigured } from "@/lib/github";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const auth = requireAdminRequest(req, { requireCsrf: false });
  if ("response" in auth) return auth.response;

  try {
    const [stats, catalogue] = await Promise.all([
      getDashboardStats(),
      getFreshCatalogue(),
    ]);
    return NextResponse.json({
      stats,
      categories: catalogue.categories,
      settings: catalogue.settings,
      githubConfigured: isGitHubConfigured(),
      whatsappConfigured: Boolean(process.env.WHATSAPP_NUMBER?.trim()),
    });
  } catch (err) {
    if (err instanceof GitHubStorageError) {
      return NextResponse.json({ error: err.userMessage }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to load dashboard overview." },
      { status: 500 }
    );
  }
}
