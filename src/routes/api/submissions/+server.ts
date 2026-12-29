import { json } from '@sveltejs/kit';
import {
  DOMAIN_ORDER,
  type DifficultyLevel,
  type DomainGroup,
  type Format,
  type ProjectPrep,
} from '#lib/catalog.ts';
import {
  getAuthenticatedOwner,
  getDb,
  NO_STORE_HEADERS,
} from '#lib/server/auth.ts';
import { enrichTutorial } from '#lib/server/project-intel.ts';
import {
  countPendingSubmissions,
  listAllSubmissions,
  rowToTutorial,
  type SubmissionRow,
} from '#lib/server/submissions.ts';
import type { RequestHandler } from './$types';

const DOMAIN_SET = new Set<string>(DOMAIN_ORDER);

function cleanList(raw: unknown, maxItems = 6): string[] {
  const parts = Array.isArray(raw)
    ? raw.map((x) => String(x))
    : typeof raw === 'string'
      ? raw.split(/[,;\n]+/)
      : [];
  return parts
    .map((s) => s.trim().slice(0, 100))
    .filter(Boolean)
    .slice(0, maxItems);
}

export const GET: RequestHandler = async ({ platform, cookies }) => {
  const db = getDb(platform);
  const owner = await getAuthenticatedOwner(db, cookies);
  if (!owner || !db) {
    return json(
      { error: 'Unauthorized' },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const submissions = await listAllSubmissions(db);
  return json({ submissions }, { headers: NO_STORE_HEADERS });
};

export const POST: RequestHandler = async ({ request, platform, cookies }) => {
  const db = getDb(platform);
  if (!db) {
    return json(
      { error: 'Database unavailable' },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    title?: string;
    url?: string;
    languages?: string[] | string;
    domain?: string;
    topicName?: string;
    difficulty?: number;
    format?: string;
    submittedBy?: string;
    prep?: {
      math?: string[] | string;
      dsa?: string[] | string;
      core?: string[] | string;
      tip?: string;
    };
  } | null;

  const title = (body?.title ?? '').trim().slice(0, 180);
  const rawUrl = (body?.url ?? '').trim().slice(0, 500);
  const topicName =
    (body?.topicName ?? '').trim().slice(0, 60) || 'Uncategorized';
  const domainRaw = (body?.domain ?? '').trim();
  const domain: DomainGroup = DOMAIN_SET.has(domainRaw)
    ? (domainRaw as DomainGroup)
    : 'Systems';
  const difficultyNum = Number(body?.difficulty);
  const difficulty: DifficultyLevel =
    difficultyNum >= 1 && difficultyNum <= 4
      ? (Math.round(difficultyNum) as DifficultyLevel)
      : 2;
  const format: Format | null =
    body?.format === 'video' || body?.format === 'pdf' ? body.format : null;
  const submittedBy = (body?.submittedBy ?? '').trim().slice(0, 60) || null;

  const languagesRaw = Array.isArray(body?.languages)
    ? body.languages.map((x) => String(x))
    : typeof body?.languages === 'string'
      ? body.languages.split(/[/,]+/)
      : [];
  const languages = languagesRaw
    .map((l) => l.trim().slice(0, 32))
    .filter(Boolean)
    .slice(0, 4);

  if (title.length < 3) {
    return json(
      { error: 'Title must be at least 3 characters' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl);
    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
      throw new Error('Invalid protocol');
    }
  } catch {
    return json(
      { error: 'Please provide a valid http(s) URL' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (languages.length === 0) {
    return json(
      { error: 'Please enter at least one programming language' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const normalizedUrl = parsedUrl.href;
  const existing = await db
    .prepare('SELECT id, status FROM community_submissions WHERE url = ?')
    .bind(normalizedUrl)
    .first<{ id: number; status: string }>();

  if (existing && existing.status !== 'rejected') {
    return json(
      {
        error:
          existing.status === 'approved'
            ? 'This project URL is already published'
            : 'This project URL is already pending review',
      },
      { status: 409, headers: NO_STORE_HEADERS },
    );
  }

  const owner = await getAuthenticatedOwner(db, cookies);

  if (!owner) {
    const pendingCount = await countPendingSubmissions(db);
    if (pendingCount >= 200) {
      return json(
        { error: 'Moderation queue is full; try again later' },
        { status: 429, headers: NO_STORE_HEADERS },
      );
    }
  }

  const enriched = enrichTutorial(title, normalizedUrl, topicName, languages);
  const userMath = cleanList(body?.prep?.math);
  const userDsa = cleanList(body?.prep?.dsa);
  const userCore = cleanList(body?.prep?.core);
  const userTip = (body?.prep?.tip ?? '').trim().slice(0, 280);

  const prep: ProjectPrep = {
    math: userMath.length > 0 ? userMath : enriched.prep.math,
    dsa: userDsa.length > 0 ? userDsa : enriched.prep.dsa,
    core: userCore.length > 0 ? userCore : enriched.prep.core,
    tip: userTip || enriched.prep.tip,
  };

  const status = owner ? 'approved' : 'pending';
  const isOwnerBypass = owner ? 1 : 0;
  const reviewedAt = owner ? new Date().toISOString() : null;

  if (existing && existing.status === 'rejected') {
    await db
      .prepare(
        `UPDATE community_submissions
         SET title = ?, languages_json = ?, format = ?, topic_name = ?, domain = ?, difficulty = ?, prep_json = ?, submitted_by = ?, status = ?, is_owner_bypass = ?, created_at = datetime('now'), reviewed_at = ?
         WHERE id = ?`,
      )
      .bind(
        title,
        JSON.stringify(languages),
        format,
        topicName,
        domain,
        difficulty,
        JSON.stringify(prep),
        submittedBy,
        status,
        isOwnerBypass,
        reviewedAt,
        existing.id,
      )
      .run();
  } else {
    await db
      .prepare(
        `INSERT INTO community_submissions
         (title, url, languages_json, format, topic_name, domain, difficulty, prep_json, submitted_by, status, is_owner_bypass, reviewed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        title,
        normalizedUrl,
        JSON.stringify(languages),
        format,
        topicName,
        domain,
        difficulty,
        JSON.stringify(prep),
        submittedBy,
        status,
        isOwnerBypass,
        reviewedAt,
      )
      .run();
  }

  const saved = await db
    .prepare('SELECT * FROM community_submissions WHERE url = ?')
    .bind(normalizedUrl)
    .first<SubmissionRow>();

  return json(
    {
      ok: true,
      status,
      bypassed: Boolean(owner),
      tutorial: owner && saved ? rowToTutorial(saved) : undefined,
    },
    { status: 201, headers: NO_STORE_HEADERS },
  );
};

export const PATCH: RequestHandler = async ({ request, platform, cookies }) => {
  const db = getDb(platform);
  const owner = await getAuthenticatedOwner(db, cookies);
  if (!owner || !db) {
    return json(
      { error: 'Unauthorized' },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    id?: number;
    action?: 'approve' | 'reject' | 'delete';
  } | null;

  const id = Number(body?.id);
  const action = body?.action;

  if (!Number.isInteger(id) || id <= 0) {
    return json(
      { error: 'Invalid submission ID' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (action === 'approve') {
    await db
      .prepare(
        "UPDATE community_submissions SET status = 'approved', reviewed_at = datetime('now') WHERE id = ?",
      )
      .bind(id)
      .run();
    const row = await db
      .prepare('SELECT * FROM community_submissions WHERE id = ?')
      .bind(id)
      .first<SubmissionRow>();
    return json(
      {
        ok: true,
        id,
        action,
        tutorial: row ? rowToTutorial(row) : undefined,
      },
      { headers: NO_STORE_HEADERS },
    );
  }

  if (action === 'reject') {
    await db
      .prepare(
        "UPDATE community_submissions SET status = 'rejected', reviewed_at = datetime('now') WHERE id = ?",
      )
      .bind(id)
      .run();
    return json({ ok: true, id, action }, { headers: NO_STORE_HEADERS });
  }

  if (action === 'delete') {
    await db
      .prepare('DELETE FROM community_submissions WHERE id = ?')
      .bind(id)
      .run();
    return json({ ok: true, id, action }, { headers: NO_STORE_HEADERS });
  }

  return json(
    { error: 'Invalid action' },
    { status: 400, headers: NO_STORE_HEADERS },
  );
};
