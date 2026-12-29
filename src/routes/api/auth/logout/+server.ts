import { json } from '@sveltejs/kit';
import {
  clearSessionCookie,
  getDb,
  SESSION_COOKIE,
  sha256Hex,
} from '#lib/server/auth.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ platform, cookies, url }) => {
  const db = getDb(platform);
  const token = cookies.get(SESSION_COOKIE);
  if (db && token) {
    const tokenHash = await sha256Hex(token);
    await db
      .prepare('DELETE FROM sessions WHERE token_hash = ?')
      .bind(tokenHash)
      .run();
  }

  clearSessionCookie(cookies, url.protocol === 'https:');
  return json({ ok: true });
};
