import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "mivaan_admin_session";
export const CSRF_COOKIE_NAME = "mivaan_admin_csrf";
export const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

export interface AdminSessionPayload {
  username: string;
  csrf: string;
  iat: number;
  exp: number;
}

export interface AuthConfigStatus {
  configured: boolean;
  missing: string[];
}

function getExpectedPasswordHash(): string {
  const b64 = process.env.ADMIN_PASSWORD_HASH_B64?.trim();
  if (b64) {
    try {
      const decoded = Buffer.from(b64, "base64").toString("utf-8").trim();
      if (decoded.startsWith("$2")) return decoded;
    } catch {
      // fall through to ADMIN_PASSWORD_HASH
    }
  }
  let raw = process.env.ADMIN_PASSWORD_HASH?.trim() || "";
  if (
    (raw.startsWith("'") && raw.endsWith("'")) ||
    (raw.startsWith('"') && raw.endsWith('"'))
  ) {
    raw = raw.slice(1, -1).trim();
  }
  if (raw.includes("\\$")) {
    raw = raw.replace(/\\\$/g, "$");
  }
  return raw;
}

export function getAuthConfigStatus(): AuthConfigStatus {
  const missing: string[] = [];
  if (!process.env.ADMIN_USERNAME?.trim()) missing.push("ADMIN_USERNAME");
  if (!getExpectedPasswordHash()) missing.push("ADMIN_PASSWORD_HASH");
  if (!process.env.SESSION_SECRET?.trim() || (process.env.SESSION_SECRET?.trim().length ?? 0) < 16) {
    missing.push("SESSION_SECRET");
  }
  return { configured: missing.length === 0, missing };
}

function getSessionSecret(): string | null {
  const secret = process.env.SESSION_SECRET?.trim() || "";
  if (secret.length < 16) return null;
  return secret;
}

function signPayload(encodedPayload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(encodedPayload).digest("base64url");
}

function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf-8");
  const bufB = Buffer.from(b, "utf-8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function verifyAdminCredentials(
  username: string,
  password: string
): Promise<{ valid: boolean; reason?: "not_configured" | "invalid" }> {
  const expectedUser = (process.env.ADMIN_USERNAME?.trim() || "").replace(
    /^['"]|['"]$/g,
    ""
  );
  const expectedHash = getExpectedPasswordHash();
  const secret = getSessionSecret();

  if (!expectedUser || !expectedHash || !secret) {
    return { valid: false, reason: "not_configured" };
  }

  const usernameMatches = safeEqualString(
    username.trim().toLowerCase(),
    expectedUser.toLowerCase()
  );
  // Always run bcrypt.compare to keep response timing consistent
  const dummyHash = "$2b$12$C6UzMDM.H6dfI/f/IKcEeO7H4e7t7u.zQ7xQe2N8u1q7x2a3b4c5d";
  const passwordMatches = await bcrypt.compare(
    password,
    usernameMatches ? expectedHash : dummyHash
  );

  if (!usernameMatches || !passwordMatches) {
    return { valid: false, reason: "invalid" };
  }

  return { valid: true };
}

export function createSessionToken(username: string): {
  token: string;
  csrf: string;
  expiresAt: number;
} {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error("SESSION_SECRET is not configured");
  }

  const now = Math.floor(Date.now() / 1000);
  const csrf = crypto.randomBytes(24).toString("base64url");
  const payload: AdminSessionPayload = {
    username,
    csrf,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };

  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const sig = signPayload(encoded, secret);
  return {
    token: `${encoded}.${sig}`,
    csrf,
    expiresAt: payload.exp * 1000,
  };
}

export function verifySessionToken(token: string | undefined): AdminSessionPayload | null {
  if (!token) return null;
  const secret = getSessionSecret();
  if (!secret) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = signPayload(encoded, secret);
  if (!safeEqualString(sig, expectedSig)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as AdminSessionPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!decoded.username || !decoded.csrf || typeof decoded.exp !== "number") {
      return null;
    }
    if (decoded.exp <= now) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export async function getServerAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function setSessionCookies(
  response: NextResponse,
  token: string,
  csrf: string
): void {
  const isProd = process.env.NODE_ENV === "production";
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  response.cookies.set(CSRF_COOKIE_NAME, csrf, {
    httpOnly: false,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookies(response: NextResponse): void {
  const isProd = process.env.NODE_ENV === "production";
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  response.cookies.set(CSRF_COOKIE_NAME, "", {
    httpOnly: false,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // Non-browser clients or same-origin without Origin header
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (!host) return false;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

export function requireAdminRequest(
  req: NextRequest,
  options: { requireCsrf?: boolean } = {}
): { session: AdminSessionPayload } | { response: NextResponse } {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);

  if (!session) {
    return {
      response: NextResponse.json(
        { error: "Unauthorized. Please sign in again." },
        { status: 401 }
      ),
    };
  }

  const requireCsrf = options.requireCsrf ?? req.method !== "GET";
  if (requireCsrf) {
    if (!isSameOrigin(req)) {
      return {
        response: NextResponse.json(
          { error: "Cross-origin request blocked." },
          { status: 403 }
        ),
      };
    }
    const headerCsrf = req.headers.get("x-csrf-token") || "";
    const cookieCsrf = req.cookies.get(CSRF_COOKIE_NAME)?.value || "";
    if (
      !headerCsrf ||
      !cookieCsrf ||
      !safeEqualString(headerCsrf, session.csrf) ||
      !safeEqualString(cookieCsrf, session.csrf)
    ) {
      return {
        response: NextResponse.json(
          { error: "Invalid security token. Please refresh the page and try again." },
          { status: 403 }
        ),
      };
    }
  }

  return { session };
}
