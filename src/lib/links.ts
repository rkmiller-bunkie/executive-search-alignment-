import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";

/** A new private-link token: 32 random bytes, URL-safe. Never stored, only its hash. */
export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Tokens are exactly 43 URL-safe characters; reject anything else before touching the database. */
export function isWellFormedToken(token: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}

/** The site's own address, for building links. SITE_URL wins if set (for a custom domain). */
export async function siteOrigin(): Promise<string> {
  const configured = process.env.SITE_URL?.replace(/\/+$/, "");
  if (configured) return configured;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export function assessmentUrl(origin: string, token: string): string {
  return `${origin}/a/${token}`;
}
