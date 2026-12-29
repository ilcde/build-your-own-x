import { json } from '@sveltejs/kit';
import {
  createSession,
  getDb,
  listCompletedKeys,
  setSessionCookie,
  verifyPassword,
} from '#lib/server/auth.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({
  request,
  platform,
  cookies,
  url,
}) => {
  const db = getDb(platform);
  if (!db) {
    return json({ error: 'Database unavailable' }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as {
    email?: string;
    password?: string;
  } | null;

  const email = body?.email?.trim().toLowerCase() ?? '';
  const password = body?.password ?? '';

  if (!email || !password) {
    return json({ error: 'Email and password are required' }, { status: 400 });
  }

  const owner = await db
    .prepare(
      'SELECT id, email, password_hash, password_salt FROM owner_account WHERE lower(email) = ?',
    )
    .bind(email)
    .first<{
      id: number;
      email: string;
      password_hash: string;
      password_salt: string;
    }>();

  if (
    !owner ||
    !(await verifyPassword(password, owner.password_hash, owner.password_salt))
  ) {
    return json({ error: 'Invalid email or password' }, { status: 401 });
  }

  const { token, expiresAt } = await createSession(db, owner.id);
  setSessionCookie(cookies, token, expiresAt, url.protocol === 'https:');

  const completedKeys = await listCompletedKeys(db);
  return json({
    authenticated: true,
    email: owner.email,
    completedKeys,
  });
};
