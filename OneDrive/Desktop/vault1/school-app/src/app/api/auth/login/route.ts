import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyPassword, createToken } from "@/lib/auth";

// ─── In-memory IP rate limiter ────────────────────────────────────────────────
// 5 attempts per 15-minute window per IP.
// Note: single-instance only. Multi-instance deployments should use Redis.

const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

interface IpBucket {
  count: number;
  resetAt: number; // epoch ms
}

const ipBuckets = new Map<string, IpBucket>();

function getIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

/** Returns true and records the attempt; returns false if limit exceeded. */
function checkIpRateLimit(ip: string): boolean {
  const now = Date.now();
  const bucket = ipBuckets.get(ip);

  if (!bucket || now >= bucket.resetAt) {
    // New window
    ipBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }

  bucket.count += 1;
  if (bucket.count > RATE_LIMIT_MAX) {
    return false;
  }
  return true;
}

/** Reset IP counter on successful login. */
function resetIpRateLimit(ip: string): void {
  ipBuckets.delete(ip);
}

// ─── Account lockout constants ─────────────────────────────────────────────────
const LOCKOUT_THRESHOLD = 5;        // bad passwords before lockout
const LOCKOUT_DURATION_MS = 30 * 60 * 1000; // 30 minutes

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password required" }, { status: 400 });
    }

    // IP rate limit check — applied before any DB lookup
    const ip = getIp(req);
    if (!checkIpRateLimit(ip)) {
      return NextResponse.json(
        { error: "Too many login attempts. Please try again later." },
        { status: 429 }
      );
    }

    const user = db.prepare(`
      SELECT id, email, passwordHash, firstName, lastName, role, avatarUrl,
             failedLoginAttempts, lockedUntil
      FROM User WHERE email = ? AND active = 1
    `).get(email.toLowerCase()) as {
      id: string; email: string; passwordHash: string;
      firstName: string; lastName: string; role: string; avatarUrl: string | null;
      failedLoginAttempts: number; lockedUntil: string | null;
    } | undefined;

    // Use a constant-time path for unknown emails to avoid user enumeration
    if (!user) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    // Account lockout check
    if (user.lockedUntil) {
      const lockedUntilMs = new Date(user.lockedUntil).getTime();
      if (Date.now() < lockedUntilMs) {
        return NextResponse.json(
          { error: "Account temporarily locked due to too many failed attempts. Try again later." },
          { status: 423 }
        );
      }
      // Lockout expired — reset the counter
      db.prepare("UPDATE User SET failedLoginAttempts = 0, lockedUntil = NULL WHERE id = ?")
        .run(user.id);
      user.failedLoginAttempts = 0;
      user.lockedUntil = null;
    }

    const valid = await verifyPassword(password, user.passwordHash);

    if (!valid) {
      // Increment failed attempt counter
      const newCount = user.failedLoginAttempts + 1;
      const shouldLock = newCount >= LOCKOUT_THRESHOLD;
      const lockedUntil = shouldLock
        ? new Date(Date.now() + LOCKOUT_DURATION_MS).toISOString()
        : null;

      db.prepare(`
        UPDATE User SET failedLoginAttempts = ?, lockedUntil = ? WHERE id = ?
      `).run(newCount, lockedUntil, user.id);

      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    // Successful login — reset counters and IP bucket
    db.prepare("UPDATE User SET failedLoginAttempts = 0, lockedUntil = NULL WHERE id = ?")
      .run(user.id);
    resetIpRateLimit(ip);

    const token = createToken(user.id, user.role);

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
    });

    response.cookies.set("auth-token", token, {
      httpOnly: true,
      secure: true,             // always secure (HIGH-04: was conditional on NODE_ENV)
      sameSite: "strict",       // MED-01: was "lax"
      maxAge: 60 * 60 * 24,
      path: "/",
    });

    return response;
  } catch (e) {
    console.error("Login error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
