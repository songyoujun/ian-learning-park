import {
  ensureDatabase,
  getDatabase,
  getSessionProfileId,
} from '@/lib/database';

import { findWordUnit } from '@/lib/common-words';

const mathBranches = new Set([
  'patterns',
  'reverse',
  'logic',
  'paths',
  'count',
  'turns',
  'blocks',
  'shapes',
  'measure',
  'draw',
  'table',
  'simpler',
  'guess',
  'act',
  'missing',
  'calendar',
]);
const notes = new Set(
  'G3 A3 B3 C4 Cs4 D4 E4 F4 Fs4 G4 A4 B4 C5 Cs5 D5 E5 F5 Fs5 G5 A5 B5'.split(
    ' ',
  ),
);

function validItem(branch: string, item: string) {
  const [theme, node] = branch.split('.');
  if (theme === 'math')
    return (
      mathBranches.has(node) && (item === 'lesson' || /^[0-3]$/.test(item))
    );
  if (branch === 'violin.fingers') return /^[GDAE]$/.test(item);
  if (/^violin\.(open|staff|first|review)$/.test(branch))
    return notes.has(item);
  if (branch === 'alphabet.race') return ['guided', 'blind'].includes(item);
  if (branch === 'alphabet.rain') return item === 'full';
  if (branch === 'alphabet.words') return Boolean(findWordUnit(item));
  return branch === 'alphabet.dictation' && /^[0-4]$/.test(item);
}

const json = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });

export async function GET(request: Request) {
  await ensureDatabase();
  const id = await getSessionProfileId(request);
  if (!id) return json({ error: '请登录学习账号' }, 401);
  const db = getDatabase();
  const [items, profile, courses, races, words, rain] = await Promise.all([
    db
      .prepare(
        'SELECT branch,item,solved,independent,review,stamp FROM skill_items WHERE profile_id=?',
      )
      .bind(id)
      .all(),
    db
      .prepare(
        'SELECT id,username,avatar,current_lesson AS currentLesson FROM profiles WHERE id=?',
      )
      .bind(id)
      .first(),
    db
      .prepare('SELECT lesson_index FROM lesson_results WHERE profile_id=?')
      .bind(id)
      .all<{ lesson_index: number }>(),
    db
      .prepare(
        'SELECT EXISTS(SELECT 1 FROM alphabet_runs WHERE profile_id=?) AS blind, EXISTS(SELECT 1 FROM alphabet_guided_runs WHERE profile_id=?) AS guided',
      )
      .bind(id, id)
      .first(),
    db
      .prepare(
        'SELECT DISTINCT unit_id FROM word_practice_runs WHERE profile_id=?',
      )
      .bind(id)
      .all<{ unit_id: string }>(),
    db
      .prepare(
        'SELECT EXISTS(SELECT 1 FROM word_rain_runs WHERE profile_id=? AND hits=total_words) AS n',
      )
      .bind(id)
      .first<{ n: number }>(),
  ]);
  return json({
    profile,
    items: items.results,
    alphabet: {
      lessons: courses.results.map((r) => r.lesson_index),
      races,
      words: words.results.map((r) => r.unit_id),
      rain: rain?.n ?? 0,
    },
  });
}

export async function POST(request: Request) {
  const origin = request.headers.get('Origin');
  if (origin && new URL(request.url).origin !== origin)
    return json({ error: '来源无效' }, 403);
  await ensureDatabase();
  const id = await getSessionProfileId(request);
  if (!id) return json({ error: '请重新登录' }, 401);
  const data = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (data?.owner !== id) return json({ error: '学习账号已切换' }, 409);
  const { branch, item, outcome, stamp } = data;
  if (
    typeof branch !== 'string' ||
    branch.split('.').length !== 2 ||
    typeof item !== 'string' ||
    !validItem(branch, item) ||
    typeof outcome !== 'string' ||
    !['solve', 'assist', 'miss'].includes(outcome) ||
    typeof stamp !== 'string' ||
    !/^\d{13}-[a-f0-9-]{36}$/.test(stamp)
  )
    return json({ error: '学习记录格式无效' }, 400);
  await getDatabase()
    .prepare(`INSERT INTO skill_items (profile_id,branch,item,solved,independent,review,stamp)
    VALUES(?,?,?,?,?,?,?) ON CONFLICT(profile_id,branch,item) DO UPDATE SET
    solved=MAX(solved,excluded.solved), independent=MAX(independent,excluded.independent),
    review=CASE WHEN excluded.stamp >= stamp THEN excluded.review ELSE review END,
    stamp=MAX(stamp,excluded.stamp)`)
    .bind(
      id,
      branch,
      item,
      +(outcome !== 'miss'),
      +(outcome === 'solve'),
      +(outcome !== 'solve'),
      stamp,
    )
    .run();
  return json({ saved: true });
}
