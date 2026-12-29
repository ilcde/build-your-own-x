import { json } from '@sveltejs/kit';
import {
  getAuthenticatedOwner,
  getDb,
  listCompletedKeys,
  NO_STORE_HEADERS,
} from '#lib/server/auth.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ platform, cookies }) => {
  const db = getDb(platform);
  const owner = await getAuthenticatedOwner(db, cookies);
  if (!owner || !db) {
    return json(
      { authenticated: false, email: null, completedKeys: [] },
      { headers: NO_STORE_HEADERS },
    );
  }

  const completedKeys = await listCompletedKeys(db);
  return json(
    {
      authenticated: true,
      email: owner.email,
      completedKeys,
    },
    { headers: NO_STORE_HEADERS },
  );
};
