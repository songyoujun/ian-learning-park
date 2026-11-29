import {
  ADMIN_PASSWORD_MAX_LENGTH,
  ADMIN_PASSWORD_MIN_LENGTH,
  adminSessionCookie,
  createAdminSession,
  isSameOrigin,
  isValidAdminPassword,
  isValidRecoveryEmail,
  requireAdminAccess,
  verifyAdminPassword,
} from '@/lib/admin-auth';
import { getDatabase } from '@/lib/database';
import { createPasswordRecord } from '@/lib/password';

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: '请求来源无效' }, { status: 403 });
  }
  const access = await requireAdminAccess(request);
  if (!access) {
    return Response.json({ error: '请重新输入管理密码' }, { status: 401 });
  }

  let body: {
    recoveryEmail?: unknown;
    currentPassword?: unknown;
    newPassword?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: '设置内容无效' }, { status: 400 });
  }

  const recoveryEmail =
    typeof body.recoveryEmail === 'string'
      ? body.recoveryEmail.trim().toLowerCase()
      : '';
  const currentPassword =
    typeof body.currentPassword === 'string' ? body.currentPassword : '';
  const newPassword =
    typeof body.newPassword === 'string' ? body.newPassword : '';
  if (!isValidRecoveryEmail(recoveryEmail)) {
    return Response.json({ error: '请输入有效的重置邮箱' }, { status: 400 });
  }
  if (newPassword && !isValidAdminPassword(newPassword)) {
    return Response.json(
      {
        error: `新密码需要 ${ADMIN_PASSWORD_MIN_LENGTH}—${ADMIN_PASSWORD_MAX_LENGTH} 个字符`,
      },
      { status: 400 },
    );
  }
  if (newPassword && !(await verifyAdminPassword(currentPassword))) {
    return Response.json({ error: '当前管理密码不正确' }, { status: 401 });
  }

  const db = getDatabase();
  const now = new Date().toISOString();
  if (!newPassword) {
    await db
      .prepare(
        `UPDATE admin_settings
         SET recovery_email = ?, updated_at = ?
         WHERE id = 1`,
      )
      .bind(recoveryEmail, now)
      .run();
    return Response.json(
      { ok: true, recoveryEmail },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const passwordRecord = await createPasswordRecord(newPassword);
  await db.batch([
    db
      .prepare(
        `UPDATE admin_settings
         SET password_hash = ?, password_salt = ?, recovery_email = ?,
             must_change_password = 0, failed_password_attempts = 0,
             locked_until = NULL, updated_at = ?
         WHERE id = 1`,
      )
      .bind(passwordRecord.hash, passwordRecord.salt, recoveryEmail, now),
    db.prepare('DELETE FROM admin_sessions'),
  ]);
  const sessionId = await createAdminSession(access.user.id);
  return Response.json(
    { ok: true, recoveryEmail, passwordChanged: true },
    {
      headers: {
        'Cache-Control': 'no-store',
        'Set-Cookie': adminSessionCookie(request, sessionId),
      },
    },
  );
}
