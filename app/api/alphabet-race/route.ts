import {
  ensureDatabase,
  getDatabase,
  getSessionProfileId,
} from '@/lib/database';

type Mode = 'blind' | 'guided';
function parseMode(value: unknown): Mode | null {
  if (value === undefined || value === null || value === 'blind')
    return 'blind';
  return value === 'guided' ? 'guided' : null;
}
const resultTable = (mode: Mode) =>
  mode === 'guided' ? 'alphabet_guided_runs' : 'alphabet_runs';

async function personalBests(profileId: string, mode: Mode) {
  const db = getDatabase();
  const table = resultTable(mode);
  const [fastest, flawless] = await Promise.all([
    db
      .prepare(
        `SELECT elapsed_ms AS elapsedMs, mistakes FROM ${table} WHERE profile_id = ? ORDER BY elapsed_ms ASC, mistakes ASC LIMIT 1`,
      )
      .bind(profileId)
      .first(),
    db
      .prepare(
        `SELECT MIN(elapsed_ms) AS elapsedMs FROM ${table} WHERE profile_id = ? AND mistakes = 0`,
      )
      .bind(profileId)
      .first<{ elapsedMs: number | null }>(),
  ]);
  return { fastest, flawlessMs: flawless?.elapsedMs ?? null };
}

export async function GET(request: Request) {
  await ensureDatabase();
  const profileId = await getSessionProfileId(request);
  if (!profileId)
    return Response.json({ error: '请重新登录' }, { status: 401 });
  const mode = parseMode(new URL(request.url).searchParams.get('mode'));
  if (!mode) return Response.json({ error: '练习模式无效' }, { status: 400 });
  return Response.json(await personalBests(profileId, mode), {
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function POST(request: Request) {
  await ensureDatabase();
  const profileId = await getSessionProfileId(request);
  if (!profileId)
    return Response.json({ error: '请重新登录后保存成绩' }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: '成绩数据无效' }, { status: 400 });
  }
  const mode = parseMode(body?.mode);
  if (
    !mode ||
    !body ||
    typeof body !== 'object' ||
    typeof body.id !== 'string' ||
    !/^[0-9a-f-]{36}$/i.test(body.id) ||
    typeof body.elapsedMs !== 'number' ||
    !Number.isInteger(body.elapsedMs) ||
    body.elapsedMs < 1 ||
    body.elapsedMs > 86_400_000 ||
    typeof body.mistakes !== 'number' ||
    !Number.isInteger(body.mistakes) ||
    body.mistakes < 0 ||
    body.mistakes > 100_000 ||
    body.completedLetters !== 26
  ) {
    return Response.json(
      { error: '请完成小写 a 到 z 挑战后再保存' },
      { status: 400 },
    );
  }
  // A retry reuses the run ID, so it cannot create duplicate results.
  await getDatabase()
    .prepare(`INSERT INTO ${resultTable(mode)} (id, profile_id, elapsed_ms, mistakes, completed_at)
    VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING`)
    .bind(
      body.id,
      profileId,
      body.elapsedMs,
      body.mistakes,
      new Date().toISOString(),
    )
    .run();
  return Response.json(await personalBests(profileId, mode), {
    headers: { 'Cache-Control': 'no-store' },
  });
}
