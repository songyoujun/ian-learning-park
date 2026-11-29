import {
  ensureDatabase,
  getDatabase,
  getSessionProfileId,
} from '@/lib/database';

const LESSON_COUNT = 19;

type ResultRow = {
  best_accuracy: number;
  best_elapsed_ms: number;
  correct_count: number;
  mistakes: number;
};

type RankingRow = {
  profile_id: string;
  username: string;
  avatar: string;
  accuracy: number;
  elapsed_ms: number;
};

function parseLesson(url: string) {
  const raw = Number(new URL(url).searchParams.get('lesson'));
  return Number.isInteger(raw) && raw >= 0 && raw < LESSON_COUNT ? raw : null;
}

async function leaderboard(
  lessonIndex: number,
  currentProfileId: string | null,
) {
  const rows = await getDatabase()
    .prepare(
      `SELECT lr.profile_id, p.username, p.avatar, lr.best_accuracy AS accuracy,
              lr.best_elapsed_ms AS elapsed_ms
       FROM lesson_results lr
       JOIN profiles p ON p.id = lr.profile_id
       WHERE lr.lesson_index = ?
       ORDER BY lr.best_accuracy DESC, lr.best_elapsed_ms ASC, lr.completed_at ASC
       LIMIT 10`,
    )
    .bind(lessonIndex)
    .all<RankingRow>();

  return rows.results.map((row, index) => ({
    rank: index + 1,
    username: row.username,
    avatar: row.avatar,
    accuracy: row.accuracy,
    elapsedMs: row.elapsed_ms,
    isCurrentUser: row.profile_id === currentProfileId,
  }));
}

export async function GET(request: Request) {
  await ensureDatabase();
  const profileId = await getSessionProfileId(request);
  if (!profileId) {
    return Response.json(
      { error: '请先登录 Ian’s Learning Park' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  const lessonIndex = parseLesson(request.url);
  if (lessonIndex === null) {
    return Response.json({ error: '关卡编号无效' }, { status: 400 });
  }

  return Response.json(
    {
      leaderboard: await leaderboard(lessonIndex, profileId),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function POST(request: Request) {
  await ensureDatabase();
  const profileId = await getSessionProfileId(request);
  if (!profileId) {
    return Response.json({ error: '请重新登录' }, { status: 401 });
  }

  const profile = await getDatabase()
    .prepare('SELECT id FROM profiles WHERE id = ?')
    .bind(profileId)
    .first<{ id: string }>();
  if (!profile) {
    return Response.json({ error: '队员档案不存在' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: '成绩数据无效' }, { status: 400 });
  }

  const lessonIndex = Number(body.lessonIndex);
  const elapsedMs = Math.round(Number(body.elapsedMs));
  const accuracy = Math.round(Number(body.accuracy));
  const correctCount = Math.round(Number(body.correctCount));
  const mistakes = Math.round(Number(body.mistakes));

  if (
    !Number.isInteger(lessonIndex) ||
    lessonIndex < 0 ||
    lessonIndex >= LESSON_COUNT ||
    !Number.isFinite(elapsedMs) ||
    elapsedMs < 250 ||
    elapsedMs > 3_600_000 ||
    !Number.isInteger(accuracy) ||
    accuracy < 0 ||
    accuracy > 100 ||
    !Number.isInteger(correctCount) ||
    correctCount < 1 ||
    correctCount > 10_000 ||
    !Number.isInteger(mistakes) ||
    mistakes < 0 ||
    mistakes > 10_000
  ) {
    return Response.json({ error: '成绩数据无效' }, { status: 400 });
  }

  const db = getDatabase();
  const existing = await db
    .prepare(
      `SELECT best_accuracy, best_elapsed_ms, correct_count, mistakes
       FROM lesson_results
       WHERE profile_id = ? AND lesson_index = ?`,
    )
    .bind(profileId, lessonIndex)
    .first<ResultRow>();
  const isBetter =
    !existing ||
    accuracy > existing.best_accuracy ||
    (accuracy === existing.best_accuracy &&
      elapsedMs < existing.best_elapsed_ms);
  const now = new Date().toISOString();

  if (!existing) {
    await db.batch([
      db
        .prepare(
          `INSERT INTO lesson_results
            (profile_id, lesson_index, best_accuracy, best_elapsed_ms,
             correct_count, mistakes, attempts_count, completed_at)
           VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
        )
        .bind(
          profileId,
          lessonIndex,
          accuracy,
          elapsedMs,
          correctCount,
          mistakes,
          now,
        ),
      db
        .prepare(
          `UPDATE profiles
           SET current_lesson = MAX(current_lesson, ?), last_seen_at = ?
           WHERE id = ?`,
        )
        .bind(lessonIndex + 1, now, profileId),
    ]);
  } else if (isBetter) {
    await db.batch([
      db
        .prepare(
          `UPDATE lesson_results
           SET best_accuracy = ?, best_elapsed_ms = ?, correct_count = ?,
               mistakes = ?, attempts_count = attempts_count + 1, completed_at = ?
           WHERE profile_id = ? AND lesson_index = ?`,
        )
        .bind(
          accuracy,
          elapsedMs,
          correctCount,
          mistakes,
          now,
          profileId,
          lessonIndex,
        ),
      db
        .prepare(
          `UPDATE profiles
           SET current_lesson = MAX(current_lesson, ?), last_seen_at = ?
           WHERE id = ?`,
        )
        .bind(lessonIndex + 1, now, profileId),
    ]);
  } else {
    await db.batch([
      db
        .prepare(
          `UPDATE lesson_results
           SET attempts_count = attempts_count + 1
           WHERE profile_id = ? AND lesson_index = ?`,
        )
        .bind(profileId, lessonIndex),
      db
        .prepare(
          `UPDATE profiles
           SET current_lesson = MAX(current_lesson, ?), last_seen_at = ?
           WHERE id = ?`,
        )
        .bind(lessonIndex + 1, now, profileId),
    ]);
  }

  const best =
    isBetter || !existing
      ? { best_accuracy: accuracy, best_elapsed_ms: elapsedMs }
      : existing;
  const rankRow = await db
    .prepare(
      `SELECT 1 + COUNT(*) AS rank
       FROM lesson_results
       WHERE lesson_index = ?
         AND (best_accuracy > ? OR (best_accuracy = ? AND best_elapsed_ms < ?))`,
    )
    .bind(
      lessonIndex,
      best.best_accuracy,
      best.best_accuracy,
      best.best_elapsed_ms,
    )
    .first<{ rank: number }>();

  return Response.json(
    {
      saved: true,
      isPersonalBest: isBetter,
      rank: rankRow?.rank ?? 1,
      leaderboard: await leaderboard(lessonIndex, profileId),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
