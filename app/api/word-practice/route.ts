import {
  ensureDatabase,
  getDatabase,
  getSessionProfileId,
} from '@/lib/database';
import { findWordUnit, wordAccuracy } from '@/lib/common-words';

async function progress(profileId: string) {
  const rows = await getDatabase()
    .prepare(
      `SELECT unit_id AS unitId, MAX(accuracy) AS bestAccuracy, COUNT(*) AS attempts
     FROM word_practice_runs WHERE profile_id = ? GROUP BY unit_id`,
    )
    .bind(profileId)
    .all();
  return Response.json(
    { units: rows.results },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function GET(request: Request) {
  await ensureDatabase();
  const profileId = await getSessionProfileId(request);
  if (!profileId)
    return Response.json({ error: '请重新登录后读取进度' }, { status: 401 });
  return progress(profileId);
}

export async function POST(request: Request) {
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) {
    return Response.json({ error: '请求来源无效' }, { status: 403 });
  }
  await ensureDatabase();
  const profileId = await getSessionProfileId(request);
  if (!profileId)
    return Response.json({ error: '请重新登录后保存进度' }, { status: 401 });
  let body: Record<string, unknown> | null;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const unit = findWordUnit(body?.unitId);
  if (
    !body ||
    !unit ||
    typeof body.id !== 'string' ||
    !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(body.id) ||
    typeof body.mistakes !== 'number' ||
    !Number.isInteger(body.mistakes) ||
    body.mistakes < 0 ||
    body.mistakes > 100_000 ||
    body.completedWords !== unit.words.length
  ) {
    return Response.json({ error: '请完成整组单词后再保存' }, { status: 400 });
  }
  await getDatabase()
    .prepare(
      `INSERT INTO word_practice_runs (id, profile_id, unit_id, accuracy, mistakes, completed_at)
     VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING`,
    )
    .bind(
      body.id,
      profileId,
      unit.id,
      wordAccuracy(unit, body.mistakes),
      body.mistakes,
      new Date().toISOString(),
    )
    .run();
  return progress(profileId);
}
