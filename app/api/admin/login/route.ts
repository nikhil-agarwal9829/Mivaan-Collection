import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createSessionToken,
  getAuthConfigStatus,
  setSessionCookies,
  verifyAdminCredentials,
} from "@/lib/auth";
import {
  checkLoginRateLimit,
  getClientIp,
  recordLoginFailure,
  resetLoginFailures,
} from "@/lib/rate-limit";

export const runtime = "nodejs";

const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rate = checkLoginRateLimit(ip);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Too many failed login attempts. Please try again in ${Math.ceil(
          rate.retryAfterSeconds / 60
        )} minute(s).`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  const configStatus = getAuthConfigStatus();
  if (!configStatus.configured) {
    return NextResponse.json(
      {
        error: `Admin authentication is not configured yet. Missing environment variables: ${configStatus.missing.join(
          ", "
        )}.`,
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Username and password are required." },
      { status: 400 }
    );
  }

  const verification = await verifyAdminCredentials(
    parsed.data.username,
    parsed.data.password
  );

  if (!verification.valid) {
    recordLoginFailure(ip);
    return NextResponse.json(
      { error: "Invalid username or password." },
      { status: 401 }
    );
  }

  resetLoginFailures(ip);
  const { token, csrf, expiresAt } = createSessionToken(parsed.data.username.trim());
  const res = NextResponse.json({
    ok: true,
    username: parsed.data.username.trim(),
    csrfToken: csrf,
    expiresAt,
  });
  setSessionCookies(res, token, csrf);
  return res;
}
