import { DEFAULT_PLAYER_AVATAR, PLAYER_AVATARS } from '@/lib/avatars';
import {
  clearSessionCookie,
  createPlayerSession,
  deletePlayerSession,
  ensureDatabase,
  getDatabase,
  getSessionProfileId,
  sessionCookie,
} from '@/lib/database';
import { createPasswordRecord, verifyPassword } from '@/lib/password';

const USERNAME_PATTERN = /^[\p{L}\p{N}_-]{2,16}$/u;
const PIN_PATTERN = /^\d{4}$/;
const LEGACY_PASSWORD_PATTERN = /^.{4,64}$/;
const LOGIN_ATTEMPT_LIMIT = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

type ProfileRow = {
  id: string;
  username: string;
  password_hash: string | null;
  password_salt: string | null;
  failed_pin_attempts: number;
  locked_until: string | null;
  avatar: string;
  current_lesson: number;
};

async function profilePayload(profile: ProfileRow) {
  const db = getDatabase();
  const completed = await db
    .prepare(
      `SELECT lesson_index
       FROM lesson_results
       WHERE profile_id = ?
       ORDER BY lesson_index`,
    )
    .bind(profile.id)
    .all<{ lesson_index: number }>();

  return {
    id: profile.id,
    username: profile.username,
    avatar: profile.avatar || DEFAULT_PLAYER_AVATAR,
    currentLesson: profile.current_lesson,
    completedLessons: completed.results.map((row) => row.lesson_index),
  };
}

export async function GET(request: Request) {
  await ensureDatabase();
  const profileId = await getSessionProfileId(request);
  if (!profileId) {
    return Response.json({ error: '请重新登录' }, { status: 401 });
  }

  const profile = await getDatabase()
    .prepare(
      `SELECT id, username, password_hash, password_salt, failed_pin_attempts,
              locked_until, avatar, current_lesson
       FROM profiles
       WHERE id = ?`,
    )
    .bind(profileId)
    .first<ProfileRow>();

  if (!profile) {
    return Response.json(
      { error: '队员档案不存在' },
      {
        status: 401,
        headers: { 'Set-Cookie': clearSessionCookie(request) },
      },
    );
  }

  return Response.json(
    { profile: await profilePayload(profile) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function POST(request: Request) {
  await ensureDatabase();

  let body: { action?: unknown; username?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: '请输入用户名和密码' }, { status: 400 });
  }

  const action = body.action;
  const username =
    typeof body.username === 'string'
      ? body.username.normalize('NFKC').trim()
      : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const usernameNormalized = username.toLocaleLowerCase('zh-CN');

  if (
    (action !== 'register' && action !== 'login') ||
    !USERNAME_PATTERN.test(username)
  ) {
    return Response.json(
      { error: '用户名需为 2—16 个字，可使用中英文、数字、_ 或 -' },
      { status: 400 },
    );
  }
  if (action === 'register' && !PIN_PATTERN.test(password)) {
    return Response.json({ error: '请设置一个 4 位数字 PIN' }, { status: 400 });
  }
  if (action === 'login' && !LEGACY_PASSWORD_PATTERN.test(password)) {
    return Response.json({ error: '请输入 4 位 PIN' }, { status: 400 });
  }

  const db = getDatabase();
  let profile = await db
    .prepare(
      `SELECT id, username, password_hash, password_salt, failed_pin_attempts,
              locked_until, avatar, current_lesson
       FROM profiles
       WHERE username_normalized = ?`,
    )
    .bind(usernameNormalized)
    .first<ProfileRow>();
  let upgradedPassword = false;

  if (action === 'register') {
    if (profile) {
      return Response.json(
        { error: '这个用户名已经有人使用，请换一个昵称' },
        { status: 409 },
      );
    }

    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const passwordRecord = await createPasswordRecord(password);
    await db
      .prepare(
        `INSERT INTO profiles
          (id, username, username_normalized, password_hash, password_salt,
           avatar, current_lesson, created_at, last_seen_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      )
      .bind(
        id,
        username,
        usernameNormalized,
        passwordRecord.hash,
        passwordRecord.salt,
        DEFAULT_PLAYER_AVATAR,
        now,
        now,
      )
      .run();
    profile = {
      id,
      username,
      password_hash: passwordRecord.hash,
      password_salt: passwordRecord.salt,
      failed_pin_attempts: 0,
      locked_until: null,
      avatar: DEFAULT_PLAYER_AVATAR,
      current_lesson: 0,
    };
  } else {
    if (!profile) {
      return Response.json({ error: '用户名或 PIN 不正确' }, { status: 401 });
    }

    if (
      profile.locked_until &&
      new Date(profile.locked_until).getTime() > Date.now()
    ) {
      return Response.json(
        { error: '尝试次数过多，请 15 分钟后再试，或请管理员重置 PIN' },
        { status: 429 },
      );
    }

    if (profile.password_hash && profile.password_salt) {
      const passwordMatches = await verifyPassword(
        password,
        profile.password_hash,
        profile.password_salt,
      );
      if (!passwordMatches) {
        const failedAttempts =
          (profile.locked_until ? 0 : profile.failed_pin_attempts) + 1;
        const lockedUntil =
          failedAttempts >= LOGIN_ATTEMPT_LIMIT
            ? new Date(Date.now() + LOCK_DURATION_MS).toISOString()
            : null;
        await db
          .prepare(
            `UPDATE profiles
             SET failed_pin_attempts = ?, locked_until = ?
             WHERE id = ?`,
          )
          .bind(failedAttempts, lockedUntil, profile.id)
          .run();
        return Response.json(
          {
            error: lockedUntil
              ? '尝试次数过多，请 15 分钟后再试，或请管理员重置 PIN'
              : '用户名或 PIN 不正确',
          },
          { status: lockedUntil ? 429 : 401 },
        );
      }
    } else {
      if (!PIN_PATTERN.test(password)) {
        return Response.json(
          { error: '旧账号首次登录，请输入一个新的 4 位数字 PIN' },
          { status: 400 },
        );
      }
      const passwordRecord = await createPasswordRecord(password);
      await db
        .prepare(
          `UPDATE profiles
           SET password_hash = ?, password_salt = ?
           WHERE id = ?`,
        )
        .bind(passwordRecord.hash, passwordRecord.salt, profile.id)
        .run();
      profile.password_hash = passwordRecord.hash;
      profile.password_salt = passwordRecord.salt;
      upgradedPassword = true;
    }

    await db
      .prepare(
        `UPDATE profiles
         SET last_seen_at = ?, failed_pin_attempts = 0, locked_until = NULL
         WHERE id = ?`,
      )
      .bind(new Date().toISOString(), profile.id)
      .run();
  }

  const sessionId = await createPlayerSession(profile.id);
  return Response.json(
    { profile: await profilePayload(profile), upgradedPassword },
    {
      headers: {
        'Cache-Control': 'no-store',
        'Set-Cookie': sessionCookie(request, sessionId),
      },
    },
  );
}

export async function PATCH(request: Request) {
  await ensureDatabase();
  const profileId = await getSessionProfileId(request);
  if (!profileId) {
    return Response.json({ error: '请重新登录' }, { status: 401 });
  }

  let body: { avatar?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: '请选择一个头像' }, { status: 400 });
  }
  if (
    typeof body.avatar !== 'string' ||
    !PLAYER_AVATARS.includes(body.avatar as (typeof PLAYER_AVATARS)[number])
  ) {
    return Response.json({ error: '请选择一个有效头像' }, { status: 400 });
  }

  const db = getDatabase();
  await db
    .prepare('UPDATE profiles SET avatar = ? WHERE id = ?')
    .bind(body.avatar, profileId)
    .run();
  const profile = await db
    .prepare(
      `SELECT id, username, password_hash, password_salt, failed_pin_attempts,
              locked_until, avatar, current_lesson
       FROM profiles
       WHERE id = ?`,
    )
    .bind(profileId)
    .first<ProfileRow>();

  if (!profile) {
    return Response.json({ error: '队员档案不存在' }, { status: 404 });
  }
  return Response.json(
    { profile: await profilePayload(profile) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function DELETE(request: Request) {
  await ensureDatabase();
  await deletePlayerSession(request);
  return Response.json(
    { ok: true },
    { headers: { 'Set-Cookie': clearSessionCookie(request) } },
  );
}
