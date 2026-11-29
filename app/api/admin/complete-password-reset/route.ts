import {
  ADMIN_PASSWORD_MAX_LENGTH,
  ADMIN_PASSWORD_MIN_LENGTH,
  adminSessionCookie,
  createAdminSession,
  ensureAdminSettings,
  hashAdminResetToken,
  isSameOrigin,
  isValidAdminPassword,
} from '@/lib/admin-auth';
import { getChatGPTUserFromRequest, isAdminEmail } from '@/app/chatgpt-auth';
import { getDatabase } from '@/lib/database';
import { createPasswordRecord } from '@/lib/password';

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{40,64}$/;

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: '请求来源无效' }, { status: 403 });
  }
  const user = getChatGPTUserFromRequest(request);
  if (!user || !isAdminEmail(user.email)) {
    return Response.json({ error: '没有管理权限' }, { status: 403 });
  }

  let body: { token?: unknown; newPassword?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: '重置链接无效' }, { status: 400 });
  }
  const token = typeof body.token === 'string' ? body.token : '';
  const newPassword =
    typeof body.newPassword === 'string' ? body.newPassword : '';
  if (!TOKEN_PATTERN.test(token)) {
    return Response.json({ error: '重置链接无效' }, { status: 400 });
  }
  if (!isValidAdminPassword(newPassword)) {
    return Response.json(
      {
        error: `新密码需要 ${ADMIN_PASSWORD_MIN_LENGTH}—${ADMIN_PASSWORD_MAX_LENGTH} 个字符`,
      },
      { status: 400 },
    );
  }

  await ensureAdminSettings();
  const db = getDatabase();
  const tokenHash = await hashAdminResetToken(token);
  const now = new Date().toISOString();
  const resetRecord = await db
    .prepare(
      `SELECT token_hash
       FROM admin_password_reset_tokens
       WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?`,
    )
    .bind(tokenHash, now)
    .first<{ token_hash: string }>();
  if (!resetRecord) {
    return Response.json(
      { error: '重置链接已失效，请重新申请邮件' },
      { status: 410 },
    );
  }

  const passwordRecord = await createPasswordRecord(newPassword);
  const claimMarker = `claim:${crypto.randomUUID()}`;
  const [claimResult] = await db.batch([
    db
      .prepare(
        `UPDATE admin_password_reset_tokens
         SET used_at = ?
         WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?`,
      )
      .bind(claimMarker, tokenHash, now),
    db
      .prepare(
        `UPDATE admin_settings
         SET password_hash = ?, password_salt = ?, must_change_password = 0,
             failed_password_attempts = 0, locked_until = NULL, updated_at = ?
         WHERE id = 1 AND EXISTS (
           SELECT 1 FROM admin_password_reset_tokens
           WHERE token_hash = ? AND used_at = ?
         )`,
      )
      .bind(
        passwordRecord.hash,
        passwordRecord.salt,
        now,
        tokenHash,
        claimMarker,
      ),
    db
      .prepare(
        `DELETE FROM admin_sessions
         WHERE EXISTS (
           SELECT 1 FROM admin_password_reset_tokens
           WHERE token_hash = ? AND used_at = ?
         )`,
      )
      .bind(tokenHash, claimMarker),
  ]);
  if (!claimResult.success || claimResult.meta.changes !== 1) {
    return Response.json(
      { error: '重置链接已失效，请重新申请邮件' },
      { status: 410 },
    );
  }
  const sessionId = await createAdminSession(user.id);
  return Response.json(
    { ok: true },
    {
      headers: {
        'Cache-Control': 'no-store',
        'Set-Cookie': adminSessionCookie(request, sessionId),
      },
    },
  );
}
