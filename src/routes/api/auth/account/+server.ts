import { json } from '@sveltejs/kit';
import {
  getAuthenticatedOwner,
  getDb,
  hashPassword,
  NO_STORE_HEADERS,
  verifyPassword,
} from '#lib/server/auth.ts';
import type { RequestHandler } from './$types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PATCH: RequestHandler = async ({ request, platform, cookies }) => {
  const db = getDb(platform);
  const owner = await getAuthenticatedOwner(db, cookies);
  if (!owner || !db) {
    return json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    currentPassword?: string;
    newEmail?: string;
    newPassword?: string;
  } | null;

  const currentPassword = body?.currentPassword ?? '';
  const newEmail = body?.newEmail?.trim().toLowerCase() ?? '';
  const newPassword = body?.newPassword ?? '';

  if (!currentPassword) {
    return json({ error: 'Current password is required' }, { status: 400 });
  }

  if (!newEmail && !newPassword) {
    return json(
      { error: 'Provide a new email or a new password' },
      { status: 400 },
    );
  }

  if (newEmail && !EMAIL_RE.test(newEmail)) {
    return json({ error: 'Invalid email format' }, { status: 400 });
  }

  if (newPassword && newPassword.length < 8) {
    return json(
      { error: 'New password must be at least 8 characters' },
      { status: 400 },
    );
  }

  const account = await db
    .prepare(
      'SELECT id, email, password_hash, password_salt FROM owner_account WHERE id = ?',
    )
    .bind(owner.id)
    .first<{
      id: number;
      email: string;
      password_hash: string;
      password_salt: string;
    }>();

  if (
    !account ||
    !(await verifyPassword(
      currentPassword,
      account.password_hash,
      account.password_salt,
    ))
  ) {
    return json({ error: 'Current password is incorrect' }, { status: 403 });
  }

  const updatedEmail = newEmail || account.email;
  let updatedHash = account.password_hash;
  let updatedSalt = account.password_salt;

  if (newPassword) {
    const hashed = await hashPassword(newPassword);
    updatedHash = hashed.hashHex;
    updatedSalt = hashed.saltHex;
  }

  await db
    .prepare(
      `UPDATE owner_account
       SET email = ?, password_hash = ?, password_salt = ?, updated_at = datetime('now')
       WHERE id = ?`,
    )
    .bind(updatedEmail, updatedHash, updatedSalt, owner.id)
    .run();

  return json({ ok: true, email: updatedEmail }, { headers: NO_STORE_HEADERS });
};
