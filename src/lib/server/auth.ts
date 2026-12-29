import type { D1Database } from '@cloudflare/workers-types';
import type { Cookies } from '@sveltejs/kit';
import { env as workerEnv } from 'cloudflare:workers';

export function getDb(platform?: App.Platform): D1Database | undefined {
  return workerEnv?.DB ?? platform?.env?.DB;
}

export const SESSION_COOKIE = 'byox_session';
const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;
const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000;
const PBKDF2_ITERATIONS = 100_000;

export const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
  Vary: 'Cookie',
} as const;

export type OwnerSession = {
  id: number;
  email: string;
};

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export function randomHex(byteLength = 32): string {
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  return toHex(buf);
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return toHex(new Uint8Array(digest));
}

export async function hashPassword(
  password: string,
  saltHex = randomHex(16),
): Promise<{ hashHex: string; saltHex: string }> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const saltBytes = fromHex(saltHex);
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  return { hashHex: toHex(new Uint8Array(derived)), saltHex };
}

export async function verifyPassword(
  password: string,
  storedHashHex: string,
  saltHex: string,
): Promise<boolean> {
  const { hashHex } = await hashPassword(password, saltHex);
  return constantTimeEqual(fromHex(hashHex), fromHex(storedHashHex));
}

export async function createSession(
  db: D1Database,
  userId: number,
): Promise<{ token: string; expiresAt: number }> {
  const token = randomHex(32);
  const tokenHash = await sha256Hex(token);
  const expiresAt = Date.now() + SESSION_TTL_MS;

  await db
    .prepare(
      'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)',
    )
    .bind(tokenHash, userId, expiresAt)
    .run();

  return { token, expiresAt };
}

export async function getAuthenticatedOwner(
  db: D1Database | undefined,
  cookies: Cookies,
): Promise<OwnerSession | null> {
  if (!db) return null;
  const token = cookies.get(SESSION_COOKIE);
  if (!token) return null;

  const tokenHash = await sha256Hex(token);
  const row = await db
    .prepare(
      `SELECT o.id, o.email, s.expires_at
       FROM sessions s
       JOIN owner_account o ON o.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .bind(tokenHash)
    .first<{ id: number; email: string; expires_at: number }>();

  if (!row) return null;
  if (row.expires_at <= Date.now()) {
    await db
      .prepare('DELETE FROM sessions WHERE token_hash = ?')
      .bind(tokenHash)
      .run();
    return null;
  }

  return { id: row.id, email: row.email };
}

export async function listCompletedKeys(db: D1Database): Promise<string[]> {
  const result = await db
    .prepare('SELECT project_key FROM completed_projects')
    .all<{ project_key: string }>();
  return (result.results ?? []).map((r) => r.project_key);
}

export function isHttpsRequest(url: URL, request: Request): boolean {
  return (
    url.protocol === 'https:' ||
    request.headers.get('x-forwarded-proto') === 'https'
  );
}

export function setSessionCookie(
  cookies: Cookies,
  token: string,
  expiresAt: number,
  isHttps: boolean,
) {
  cookies.set(SESSION_COOKIE, token, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    maxAge: SESSION_TTL_SECONDS,
    expires: new Date(expiresAt),
  });
}

export function clearSessionCookie(cookies: Cookies, isHttps: boolean) {
  cookies.delete(SESSION_COOKIE, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
  });
}
