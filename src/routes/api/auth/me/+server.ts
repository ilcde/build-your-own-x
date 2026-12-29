import { json } from '@sveltejs/kit';
import {
  getAuthenticatedOwner,
  getDb,
  listCompletedKeys,
  NO_STORE_HEADERS,
} from '#lib/server/auth.ts';
import { countPendingSubmissions } from '#lib/server/submissions.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ platform, cookies }) => {
  const db = getDb(platform);
  const owner = await getAuthenticatedOwner(db, cookies);
  if (!owner || !db) {
    return json(
      {
        authenticated: false,
        email: null,
        completedKeys: [],
        pendingCount: 0,
      },
      { headers: NO_STORE_HEADERS },
    );
  }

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
