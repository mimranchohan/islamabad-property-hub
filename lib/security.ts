/**
 * Security helpers — central place for auth checks, input sanitization, rate limits
 */
import "server-only";
import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { normalizePhone } from "@/lib/utils";

type SessionUser = {
  id?: string;
  role?: string;
  isActive?: boolean;
  isSuperAdmin?: boolean;
};

// ─── Auth Guards ──────────────────────────────────────────────────────────────

import { prisma } from "@/lib/prisma";

const SUPER_ADMIN_EMAIL = "changeyurstyle@gmail.com";

// Short-lived per-instance cache (30s) avoids an extra DB round-trip on every API call
const AUTH_CACHE_TTL_MS = 30_000;
const authUserCache = new Map<string, {
  expiresAt: number;
  user: { id: string; role: string; isActive: boolean; isSuperAdmin: boolean; email: string | null; deletedAt: Date | null };
}>();

export function invalidateAuthCache(userId: string) {
  authUserCache.delete(userId);
}

/** Returns session user verified against the database or a 401/403 NextResponse */
export async function requireAuth(): Promise<SessionUser | NextResponse> {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const now = Date.now();
  const cached = authUserCache.get(userId);

  let user = cached && cached.expiresAt > now ? cached.user : null;

  if (!user) {
    // Fetch fresh user data from database to prevent session desync
    const dbUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, isActive: true, isSuperAdmin: true, email: true, deletedAt: true },
    });
    if (!dbUser) {
      authUserCache.delete(userId);
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    user = dbUser;
    if (authUserCache.size > 500) authUserCache.clear();
    authUserCache.set(userId, { user, expiresAt: now + AUTH_CACHE_TTL_MS });
  }

  if (user.deletedAt) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Deactivated users cannot access APIs (only super admin email is always exempt)
  if (!user.isActive && user.email !== SUPER_ADMIN_EMAIL) {
    return NextResponse.json({ error: "Forbidden: Account is inactive" }, { status: 403 });
  }

  return {
    id: user.id,
    role: user.role,
    isActive: user.isActive,
    isSuperAdmin: user.isSuperAdmin || user.email === SUPER_ADMIN_EMAIL,
  };
}

/** Requires ADMIN role */
export async function requireAdmin(): Promise<SessionUser | NextResponse> {
  const user = await requireAuth();
  if (user instanceof NextResponse) return user;
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return user;
}

/** Requires Super Admin */
export async function requireSuperAdmin(): Promise<SessionUser | NextResponse> {
  const user = await requireAdmin();
  if (user instanceof NextResponse) return user;
  if (!user.isSuperAdmin) return NextResponse.json({ error: "Super Admin only" }, { status: 403 });
  return user;
}

// ─── Input Sanitization ───────────────────────────────────────────────────────

/** Strip HTML tags and trim (React escapes plain text automatically on render) */
export function sanitizeString(value: unknown, maxLen = 500): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/<[^>]*>/g, "")
    .trim()
    .slice(0, maxLen);
}

export { normalizePhone };

/** Validate mobile number format */
export function isValidPhone(phone: unknown): { ok: boolean; normalized: string; error?: string } {
  if (typeof phone !== "string" || !phone.trim()) {
    return { ok: false, normalized: "", error: "Mobile number is required" };
  }
  const normalized = normalizePhone(phone);
  if (normalized.startsWith("03")) {
    if (!/^03\d{9}$/.test(normalized)) {
      return { ok: false, normalized, error: "Valid Pakistani mobile number required (e.g. 0300-1234567)" };
    }
    return { ok: true, normalized };
  }
  if (!/^\+?\d{10,15}$/.test(normalized)) {
    return { ok: false, normalized, error: "Valid mobile number required (10-15 digits)" };
  }
  return { ok: true, normalized };
}

/** Safe integer parse — returns null if invalid */
export function safeInt(value: unknown): number | null {
  const n = parseInt(String(value));
  return isNaN(n) || !isFinite(n) ? null : n;
}

/** Safe float parse — returns null if invalid */
export function safeFloat(value: unknown): number | null {
  const n = parseFloat(String(value));
  return isNaN(n) || !isFinite(n) ? null : n;
}

/** Validate email format */
export function isValidEmail(email: unknown): boolean {
  if (typeof email !== "string") return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && email.length <= 254;
}

/** Validate password strength */
export function isValidPassword(password: unknown): { ok: boolean; error?: string } {
  if (typeof password !== "string") return { ok: false, error: "Password must be a string" };
  if (password.length < 8) return { ok: false, error: "Password must be at least 8 characters" };
  if (password.length > 128) return { ok: false, error: "Password too long" };
  return { ok: true };
}

// ─── Cron Secret ─────────────────────────────────────────────────────────────

/** Verify Vercel Cron secret header */
export function verifyCronSecret(authHeader: string | null): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return false; // reject if secret not set
  return authHeader === `Bearer ${cronSecret}`;
}

// ─── Security Headers ─────────────────────────────────────────────────────────

export const SECURE_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "X-XSS-Protection": "1; mode=block",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};
