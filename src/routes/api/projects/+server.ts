import { json } from '@sveltejs/kit';
import { getDb, NO_STORE_HEADERS } from '#lib/server/auth.ts';
import { listApprovedTutorials } from '#lib/server/submissions.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ platform }) => {
  const db = getDb(platform);
  if (!db) {
    return json({ projects: [] }, { headers: NO_STORE_HEADERS });
  }

  const projects = await listApprovedTutorials(db);
  return json({ projects }, { headers: NO_STORE_HEADERS });
};
