import {
  ensureDatabase,
  getDatabase,
  getSessionProfileId,
} from '@/lib/database';

const validKey = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const validInterval = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= 1 &&
  value <= 30;

async function records(profileId: string, key: string, interval: number) {
  const db = getDatabase();
  const [best, recent] = await Promise.all([
    db
      .prepare(
        'SELECT MIN(elapsed_ms) AS elapsedMs FROM word_rain_runs WHERE profile_id = ? AND config_key = ? AND interval_seconds = ? AND hits = total_words',
      )
      .bind(profileId, key, interval)
      .first<{ elapsedMs: number | null }>(),
    db
      .prepare(
        'SELECT elapsed_ms AS elapsedMs, hits, total_words AS totalWords, completed_at AS completedAt FROM word_rain_runs WHERE profile_id = ? AND config_key = ? AND interval_seconds = ? ORDER BY completed_at DESC, id DESC LIMIT 10',
      )
      .bind(profileId, key, interval)
      .all(),
  ]);
  return Response.json(
    { fastestFullMs: best?.elapsedMs ?? null, recent: recent.results },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function GET(request: Request) {
  await ensureDatabase();
  const profileId = await getSessionProfileId(request);
  if (!profileId)
    return Response.json({ error: '请重新登录后读取记录' }, { status: 401 });
  const url = new URL(request.url);
  const key = url.searchParams.get('configKey');
  const interval = Number(url.searchParams.get('intervalSeconds'));
  if (!validKey(key) || !validInterval(interval))
    return Response.json({ error: '练习设置无效' }, { status: 400 });
  return records(profileId, key, interval);
}

export async function POST(request: Request) {
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin)
    return Response.json({ error: '请求来源无效' }, { status: 403 });
  await ensureDatabase();
  const profileId = await getSessionProfileId(request);
  if (!profileId)
    return Response.json({ error: '请重新登录后保存记录' }, { status: 401 });
  let body: Record<string, unknown> | null;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  if (
    !body ||
    typeof body.id !== 'string' ||
    !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(body.id) ||
    typeof body.elapsedMs !== 'number' ||
    !Number.isInteger(body.elapsedMs) ||
    body.elapsedMs < 1 ||
    body.elapsedMs > 86_400_000 ||
    typeof body.totalWords !== 'number' ||
    !Number.isInteger(body.totalWords) ||
    body.totalWords < 1 ||
    body.totalWords > 60 ||
    typeof body.hits !== 'number' ||
    !Number.isInteger(body.hits) ||
    body.hits < 0 ||
    body.hits > body.totalWords ||
    body.completedWords !== body.totalWords ||
    !validKey(body.configKey) ||
    !validInterval(body.intervalSeconds)
  ) {
    return Response.json({ error: '请完成全部单词后再保存' }, { status: 400 });
  }
  await getDatabase()
    .prepare(
      'INSERT INTO word_rain_runs (id, profile_id, elapsed_ms, hits, completed_at, total_words, interval_seconds, config_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING',
    )
    .bind(
      body.id,
      profileId,
      body.elapsedMs,
      body.hits,
      new Date().toISOString(),
      body.totalWords,
      body.intervalSeconds,
      body.configKey,
    )
    .run();
  return records(profileId, body.configKey, body.intervalSeconds);
}
