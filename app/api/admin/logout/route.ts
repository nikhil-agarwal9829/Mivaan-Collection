import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookies, requireAdminRequest } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const auth = requireAdminRequest(req, { requireCsrf: false });
  if ("response" in auth) {
    const res = NextResponse.json({ ok: true });
    clearSessionCookies(res);
    return res;
  }

  const res = NextResponse.json({ ok: true });
  clearSessionCookies(res);
  return res;
}
