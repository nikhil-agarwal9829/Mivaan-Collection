import { NextRequest, NextResponse } from "next/server";
import { getAuthConfigStatus, requireAdminRequest } from "@/lib/auth";
import { isGitHubConfigured } from "@/lib/github";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const auth = requireAdminRequest(req, { requireCsrf: false });
  if ("response" in auth) {
    return NextResponse.json(
      {
        authenticated: false,
        authConfigured: getAuthConfigStatus().configured,
        githubConfigured: isGitHubConfigured(),
      },
      { status: 200 }
    );
  }

  return NextResponse.json({
    authenticated: true,
    username: auth.session.username,
    csrfToken: auth.session.csrf,
    expiresAt: auth.session.exp * 1000,
    authConfigured: true,
    githubConfigured: isGitHubConfigured(),
  });
}
