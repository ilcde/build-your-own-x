import { json } from '@sveltejs/kit';
import {
  clearSessionCookie,
  getDb,
  isHttpsRequest,
  NO_STORE_HEADERS,
  SESSION_COOKIE,
  sha256Hex,
} from '#lib/server/auth.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({
  request,
  platform,
  cookies,
  url,
}) => {
  const db = getDb(platform);
  const token = cookies.get(SESSION_COOKIE);
  if (db && token) {
    const tokenHash = await sha256Hex(token);
    await db
      .prepare('DELETE FROM sessions WHERE token_hash = ?')
      .bind(tokenHash)
      .run();
  }

  clearSessionCookie(cookies, isHttpsRequest(url, request));
  return json({ ok: true }, { headers: NO_STORE_HEADERS });
};
