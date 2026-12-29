import { json } from '@sveltejs/kit';
import { getAuthenticatedOwner, listCompletedKeys } from '#lib/server/auth.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ platform, cookies }) => {
  const db = platform?.env?.DB;
  const owner = await getAuthenticatedOwner(db, cookies);
  if (!owner || !db) {
    return json({ authenticated: false, email: null, completedKeys: [] });
  }

  const completedKeys = await listCompletedKeys(db);
  return json({
    authenticated: true,
    email: owner.email,
    completedKeys,
  });
};
