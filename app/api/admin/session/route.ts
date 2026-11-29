import {
  adminSessionCookie,
  clearAdminSessionCookie,
  createAdminSession,
  deleteAdminSession,
  ensureAdminSettings,
  isSameOrigin,
} from '@/lib/admin-auth';
import { getChatGPTUserFromRequest, isAdminEmail } from '@/app/chatgpt-auth';
import { getDatabase } from '@/lib/database';
import { verifyPassword } from '@/lib/password';

const LOGIN_ATTEMPT_LIMIT = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: '请求来源无效' }, { status: 403 });
  }
  const user = getChatGPTUserFromRequest(request);
  if (!user || !isAdminEmail(user.email)) {
    return Response.json({ error: '没有管理权限' }, { status: 403 });
  }

  let body: { password?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: '请输入管理密码' }, { status: 400 });
  }
  const password = typeof body.password === 'string' ? body.password : '';
  if (password.length < 1 || password.length > 72) {
    return Response.json({ error: '管理密码不正确' }, { status: 401 });
  }

  const settings = await ensureAdminSettings();
  const lockExpiresAt = settings.locked_until
    ? new Date(settings.locked_until).getTime()
    : 0;
  if (lockExpiresAt > Date.now()) {
    return Response.json(
      { error: '尝试次数过多，请 15 分钟后再试' },
      { status: 429 },
    );
  }

  const matches = await verifyPassword(
    password,
    settings.password_hash,
    settings.password_salt,
  );
  const db = getDatabase();
  if (!matches) {
    const failedAttempts =
      settings.locked_until && lockExpiresAt <= Date.now()
        ? 1
        : settings.failed_password_attempts + 1;
    const lockedUntil =
      failedAttempts >= LOGIN_ATTEMPT_LIMIT
        ? new Date(Date.now() + LOCK_DURATION_MS).toISOString()
        : null;
    await db
      .prepare(
        `UPDATE admin_settings
         SET failed_password_attempts = ?, locked_until = ?
         WHERE id = 1`,
      )
      .bind(failedAttempts, lockedUntil)
      .run();
    return Response.json(
      {
        error: lockedUntil
          ? '尝试次数过多，请 15 分钟后再试'
          : '管理密码不正确',
      },
      { status: lockedUntil ? 429 : 401 },
    );
  }

  await db
    .prepare(
      `UPDATE admin_settings
       SET failed_password_attempts = 0, locked_until = NULL
       WHERE id = 1`,
    )
    .run();
  const sessionId = await createAdminSession(user.id);
  return Response.json(
    { ok: true, mustChangePassword: Boolean(settings.must_change_password) },
    {
      headers: {
        'Cache-Control': 'no-store',
        'Set-Cookie': adminSessionCookie(request, sessionId),
      },
    },
  );
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: '请求来源无效' }, { status: 403 });
  }
  await deleteAdminSession(request);
  return Response.json(
    { ok: true },
    { headers: { 'Set-Cookie': clearAdminSessionCookie(request) } },
  );
}
