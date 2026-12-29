import type { D1Database } from '@cloudflare/workers-types';
import {
  DIFFICULTY_LABELS,
  type DifficultyLevel,
  type DomainGroup,
  type Format,
  type ProjectPrep,
  type Tutorial,
} from '#lib/catalog.ts';

export type SubmissionRow = {
  id: number;
  title: string;
  url: string;
  languages_json: string;
  format: string | null;
  topic_name: string;
  domain: string;
  difficulty: number;
  prep_json: string;
  submitted_by: string | null;
  status: 'pending' | 'approved' | 'rejected';
  is_owner_bypass: number;
  created_at: string;
  reviewed_at: string | null;
};

export type ClientSubmission = {
  id: number;
  title: string;
  url: string;
  languages: string[];
  format?: Format;
  topicName: string;
  domain: DomainGroup;
  difficulty: DifficultyLevel;
  difficultyLabel: (typeof DIFFICULTY_LABELS)[DifficultyLevel];
  prep: ProjectPrep;
  submittedBy: string | null;
  status: 'pending' | 'approved' | 'rejected';
  isOwnerBypass: boolean;
  createdAt: string;
  reviewedAt: string | null;
};

function slugifyTopic(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug ? `build-your-own-${slug}` : 'uncategorized';
}

export function rowToClientSubmission(row: SubmissionRow): ClientSubmission {
  const languages = JSON.parse(row.languages_json) as string[];
  const prep = JSON.parse(row.prep_json) as ProjectPrep;
  const difficulty = Math.min(
    4,
    Math.max(1, row.difficulty),
  ) as DifficultyLevel;
  const format =
    row.format === 'video' || row.format === 'pdf' ? row.format : undefined;

  return {
    id: row.id,
    title: row.title,
    url: row.url,
    languages,
    ...(format && { format }),
    topicName: row.topic_name,
    domain: row.domain as DomainGroup,
    difficulty,
    difficultyLabel: DIFFICULTY_LABELS[difficulty],
    prep,
    submittedBy: row.submitted_by,
    status: row.status,
    isOwnerBypass: row.is_owner_bypass === 1,
    createdAt: row.created_at,
    reviewedAt: row.reviewed_at,
  };
}

export function rowToTutorial(row: SubmissionRow): Tutorial {
  const sub = rowToClientSubmission(row);
  let host = 'community';
  try {
    host = new URL(sub.url).hostname.replace(/^www\./, '');
  } catch {}

  return {
    title: sub.title,
    url: sub.url,
    host,
    languages: sub.languages,
    ...(sub.format && { format: sub.format }),
    topicId: slugifyTopic(sub.topicName),
    topicName: sub.topicName,
    domain: sub.domain,
    difficulty: sub.difficulty,
    difficultyLabel: sub.difficultyLabel,
    prep: sub.prep,
  };
}

export async function listApprovedTutorials(
  db: D1Database,
): Promise<Tutorial[]> {
  const result = await db
    .prepare(
      `SELECT id, title, url, languages_json, format, topic_name, domain, difficulty, prep_json, submitted_by, status, is_owner_bypass, created_at, reviewed_at
       FROM community_submissions
       WHERE status = 'approved'
       ORDER BY id DESC`,
    )
    .all<SubmissionRow>();
  return (result.results ?? []).map(rowToTutorial);
}

export async function countPendingSubmissions(db: D1Database): Promise<number> {
  const row = await db
    .prepare(
      "SELECT count(*) AS cnt FROM community_submissions WHERE status = 'pending'",
    )
    .first<{ cnt: number }>();
  return row?.cnt ?? 0;
}

export async function listAllSubmissions(
  db: D1Database,
): Promise<ClientSubmission[]> {
  const result = await db
    .prepare(
      `SELECT id, title, url, languages_json, format, topic_name, domain, difficulty, prep_json, submitted_by, status, is_owner_bypass, created_at, reviewed_at
       FROM community_submissions
       ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, id DESC
       LIMIT 200`,
    )
    .all<SubmissionRow>();
  return (result.results ?? []).map(rowToClientSubmission);
}
