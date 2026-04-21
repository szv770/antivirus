import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { cookies } from "next/headers";

// Fail fast at module load — no silent fallback to a weak dev secret.
const _rawSecret = process.env.JWT_SECRET;
if (!_rawSecret || _rawSecret.length < 32) {
  throw new Error(
    "JWT_SECRET environment variable is missing or shorter than 32 characters. " +
      "Set a strong secret before starting the server."
  );
}
const JWT_SECRET: string = _rawSecret;
const TOKEN_EXPIRY = "24h";
const JWT_ALGORITHM: jwt.Algorithm = "HS256";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function createToken(userId: string, role: string): string {
  return jwt.sign({ userId, role }, JWT_SECRET, {
    expiresIn: TOKEN_EXPIRY,
    algorithm: JWT_ALGORITHM,
  });
}

export function verifyToken(token: string): { userId: string; role: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET, {
      algorithms: [JWT_ALGORITHM],
    }) as { userId: string; role: string };
  } catch {
    return null;
  }
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth-token")?.value;
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  const user = db.prepare(
    "SELECT id, email, firstName, lastName, role, avatarUrl FROM User WHERE id = ?"
  ).get(payload.userId) as { id: string; email: string; firstName: string; lastName: string; role: string; avatarUrl: string | null } | undefined;

  return user || null;
}
