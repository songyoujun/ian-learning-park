import {
  createAdminResetToken,
  ensureAdminSettings,
  hashAdminResetToken,
  isSameOrigin,
  maskEmail,
} from '@/lib/admin-auth';
import { getChatGPTUserFromRequest, isAdminEmail } from '@/app/chatgpt-auth';
import { sendAdminPasswordResetEmail } from '@/lib/admin-email';
import { getDatabase } from '@/lib/database';

const RESET_TOKEN_DURATION_MS = 30 * 60 * 1000;
const RESET_REQUEST_COOLDOWN_MS = 60 * 1000;

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: '请求来源无效' }, { status: 403 });
  }
  const user = getChatGPTUserFromRequest(request);
  if (!user || !isAdminEmail(user.email)) {
    return Response.json({ error: '没有管理权限' }, { status: 403 });
  }

  const settings = await ensureAdminSettings();
  if (!settings.recovery_email) {
    return Response.json(
      { error: '还没有设置重置邮箱，请联系站点维护者' },
      { status: 409 },
    );
  }

  const db = getDatabase();
  const now = new Date();
  const cooldownStart = new Date(
    now.getTime() - RESET_REQUEST_COOLDOWN_MS,
  ).toISOString();
  const recent = await db
    .prepare(
      `SELECT token_hash
       FROM admin_password_reset_tokens
       WHERE created_at > ?
       LIMIT 1`,
    )
    .bind(cooldownStart)
    .first<{ token_hash: string }>();
  if (recent) {
    return Response.json(
      { error: '邮件刚刚已经发送，请稍后再试' },
      { status: 429 },
    );
  }

  const token = createAdminResetToken();
  const tokenHash = await hashAdminResetToken(token);
  const expiresAt = new Date(
    now.getTime() + RESET_TOKEN_DURATION_MS,
  ).toISOString();
  await db.batch([
    db
      .prepare(
        `INSERT INTO admin_password_reset_tokens
          (token_hash, created_at, expires_at, used_at)
         VALUES (?, ?, ?, NULL)`,
      )
      .bind(tokenHash, now.toISOString(), expiresAt),
    db
      .prepare(
        `DELETE FROM admin_password_reset_tokens
         WHERE expires_at <= ? OR used_at IS NOT NULL`,
      )
      .bind(now.toISOString()),
  ]);

  const resetUrl = new URL('/admin/reset', request.url);
  resetUrl.searchParams.set('token', token);
  try {
    await sendAdminPasswordResetEmail({
      to: settings.recovery_email,
      resetUrl: resetUrl.toString(),
      idempotencyKey: tokenHash,
      language: /(?:^|;\s*)park_language=en(?:;|$)/.test(
        request.headers.get('cookie') || '',
      )
        ? 'en'
        : 'zh',
    });
  } catch (error) {
    await db
      .prepare('DELETE FROM admin_password_reset_tokens WHERE token_hash = ?')
      .bind(tokenHash)
      .run();
    const message =
      error instanceof Error && error.message === 'RESET_EMAIL_NOT_CONFIGURED'
        ? '邮件重置服务尚未启用，请联系站点维护者'
        : '重置邮件暂时发送失败，请稍后再试';
    return Response.json({ error: message }, { status: 503 });
  }

  return Response.json(
    { ok: true, maskedEmail: maskEmail(settings.recovery_email) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
