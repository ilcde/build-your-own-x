import { json } from '@sveltejs/kit';
import {
  getAuthenticatedOwner,
  getDb,
  NO_STORE_HEADERS,
} from '#lib/server/auth.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, platform, cookies }) => {
  const db = getDb(platform);
  const owner = await getAuthenticatedOwner(db, cookies);
  if (!owner || !db) {
    return json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    projectKey?: string;
    completed?: boolean;
  } | null;

  const projectKey = body?.projectKey?.trim() ?? '';
  const completed = Boolean(body?.completed);

  if (!projectKey || projectKey.length > 512) {
    return json({ error: 'Invalid project key' }, { status: 400 });
  }

  if (completed) {
    await db
      .prepare(
        'INSERT OR IGNORE INTO completed_projects (project_key) VALUES (?)',
      )
      .bind(projectKey)
      .run();
  } else {
    await db
      .prepare('DELETE FROM completed_projects WHERE project_key = ?')
      .bind(projectKey)
      .run();
  }

  return json(
    { ok: true, projectKey, completed },
    { headers: NO_STORE_HEADERS },
  );
};
