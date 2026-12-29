import { json } from '@sveltejs/kit';
import {
  createSession,
  getDb,
  isHttpsRequest,
  listCompletedKeys,
  NO_STORE_HEADERS,
  setSessionCookie,
  verifyPassword,
} from '#lib/server/auth.ts';
import { countPendingSubmissions } from '#lib/server/submissions.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({
  request,
  platform,
  cookies,
  url,
}) => {
  const db = getDb(platform);
  if (!db) {
    return json(
      { error: 'Database unavailable' },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    email?: string;
    password?: string;
  } | null;

  const email = body?.email?.trim().toLowerCase() ?? '';
  const password = body?.password ?? '';

  if (!email || !password) {
    return json(
      { error: 'Email and password are required' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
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
    return json(
      { error: 'Invalid email or password' },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const { token, expiresAt } = await createSession(db, owner.id);
  setSessionCookie(cookies, token, expiresAt, isHttpsRequest(url, request));

  const [completedKeys, pendingCount] = await Promise.all([
    listCompletedKeys(db),
    countPendingSubmissions(db),
  ]);
  return json(
    {
      authenticated: true,
      email: owner.email,
      completedKeys,
      pendingCount,
    },
    { headers: NO_STORE_HEADERS },
  );
};
