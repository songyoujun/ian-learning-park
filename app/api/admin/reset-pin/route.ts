import { isSameOrigin, requireAdminAccess } from '@/lib/admin-auth';
import { ensureDatabase, getDatabase } from '@/lib/database';
import { createPasswordRecord } from '@/lib/password';

function generatePin() {
  const values = crypto.getRandomValues(new Uint16Array(1));
  return String(values[0] % 10_000).padStart(4, '0');
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: '请求来源无效' }, { status: 403 });
  }
  if (!(await requireAdminAccess(request))) {
    return Response.json({ error: '请重新输入管理密码' }, { status: 401 });
  }

  let body: { profileId?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: '请选择要重置的用户' }, { status: 400 });
  }
  if (typeof body.profileId !== 'string' || body.profileId.length > 64) {
    return Response.json({ error: '用户信息无效' }, { status: 400 });
  }

  await ensureDatabase();
  const db = getDatabase();
  const profile = await db
    .prepare('SELECT id FROM profiles WHERE id = ?')
    .bind(body.profileId)
    .first<{ id: string }>();
  if (!profile) {
    return Response.json({ error: '没有找到这个用户' }, { status: 404 });
  }

  const pin = generatePin();
  const passwordRecord = await createPasswordRecord(pin);
  await db.batch([
    db
      .prepare(
        `UPDATE profiles
         SET password_hash = ?, password_salt = ?,
             failed_pin_attempts = 0, locked_until = NULL
         WHERE id = ?`,
      )
      .bind(passwordRecord.hash, passwordRecord.salt, profile.id),
    db
      .prepare('DELETE FROM player_sessions WHERE profile_id = ?')
      .bind(profile.id),
  ]);

  return Response.json({ pin }, { headers: { 'Cache-Control': 'no-store' } });
}
