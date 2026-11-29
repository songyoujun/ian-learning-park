import { env } from 'cloudflare:workers';
import {
  getChatGPTUserFromRequest,
  getConfiguredAdminEmail,
  isAdminEmail,
} from '@/app/chatgpt-auth';
import {
  ensureDatabase,
  getDatabase,
  readCookie,
  readCookieHeader,
} from '@/lib/database';
import { createPasswordRecord, verifyPassword } from '@/lib/password';

export const ADMIN_PASSWORD_MIN_LENGTH = 6;
export const ADMIN_PASSWORD_MAX_LENGTH = 72;

const ADMIN_COOKIE_NAME = 'typing_admin';
const ADMIN_SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

export type AdminSettingsRow = {
  password_hash: string;
  password_salt: string;
  recovery_email: string | null;
  must_change_password: number;
  failed_password_attempts: number;
  locked_until: string | null;
};

export async function ensureAdminSettings() {
  await ensureDatabase();
  const db = getDatabase();
  let settings = await readAdminSettings();
  if (settings) return settings;

  const initialPassword = (env as typeof env & { ADMIN_INITIAL_PASSWORD?: string }).ADMIN_INITIAL_PASSWORD;
  if (!initialPassword || !isValidAdminPassword(initialPassword)) {
    throw new Error('请设置有效的 ADMIN_INITIAL_PASSWORD 以初始化管理密码');
  }
  const passwordRecord = await createPasswordRecord(initialPassword);
  await db
    .prepare(
      `INSERT OR IGNORE INTO admin_settings
        (id, password_hash, password_salt, recovery_email,
         must_change_password, failed_password_attempts, locked_until, updated_at)
       VALUES (1, ?, ?, ?, 1, 0, NULL, ?)`,
    )
    .bind(
      passwordRecord.hash,
      passwordRecord.salt,
      getConfiguredAdminEmail(),
      new Date().toISOString(),
    )
    .run();
  settings = await readAdminSettings();
  if (!settings) throw new Error('管理密码初始化失败');
  return settings;
}

export async function readAdminSettings() {
  return getDatabase()
    .prepare(
      `SELECT password_hash, password_salt, recovery_email,
              must_change_password, failed_password_attempts, locked_until
       FROM admin_settings
       WHERE id = 1`,
    )
    .first<AdminSettingsRow>();
}

export async function isAdminSessionActive(
  sessionId: string | null,
  authenticatedUserId: string,
) {
  if (!sessionId) return false;
  await ensureAdminSettings();
  const session = await getDatabase()
    .prepare(
      `SELECT id
       FROM admin_sessions
       WHERE id = ? AND authenticated_user_id = ? AND expires_at > ?`,
    )
    .bind(sessionId, authenticatedUserId, new Date().toISOString())
    .first<{ id: string }>();
  return Boolean(session);
}

export async function isAdminSessionActiveFromCookie(
  cookieHeader: string,
  authenticatedUserId: string,
) {
  return isAdminSessionActive(
    readCookieHeader(cookieHeader, ADMIN_COOKIE_NAME),
    authenticatedUserId,
  );
}

export async function requireAdminAccess(request: Request) {
  const user = getChatGPTUserFromRequest(request);
  if (!user || !isAdminEmail(user.email)) return null;
  const sessionId = readCookie(request, ADMIN_COOKIE_NAME);
  if (!(await isAdminSessionActive(sessionId, user.id))) return null;
  return { user, sessionId: sessionId as string };
}

export async function createAdminSession(authenticatedUserId: string) {
  const db = getDatabase();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ADMIN_SESSION_DURATION_MS);
  const sessionId = crypto.randomUUID();
  await db.batch([
    db
      .prepare(
        `INSERT INTO admin_sessions
          (id, authenticated_user_id, created_at, expires_at)
         VALUES (?, ?, ?, ?)`,
      )
      .bind(
        sessionId,
        authenticatedUserId,
        now.toISOString(),
        expiresAt.toISOString(),
      ),
    db
      .prepare('DELETE FROM admin_sessions WHERE expires_at <= ?')
      .bind(now.toISOString()),
  ]);
  return sessionId;
}

export function adminSessionCookie(request: Request, sessionId: string) {
  const isSecure = new URL(request.url).protocol === 'https:';
  return [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(sessionId)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(ADMIN_SESSION_DURATION_MS / 1000)}`,
    isSecure ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');
}

export function clearAdminSessionCookie(request: Request) {
  const isSecure = new URL(request.url).protocol === 'https:';
  return [
    `${ADMIN_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
    isSecure ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');
}

export async function deleteAdminSession(request: Request) {
  const sessionId = readCookie(request, ADMIN_COOKIE_NAME);
  if (!sessionId) return;
  await ensureAdminSettings();
  await getDatabase()
    .prepare('DELETE FROM admin_sessions WHERE id = ?')
    .bind(sessionId)
    .run();
}

export async function verifyAdminPassword(password: string) {
  const settings = await ensureAdminSettings();
  return verifyPassword(
    password,
    settings.password_hash,
    settings.password_salt,
  );
}

export function isValidAdminPassword(password: string) {
  return (
    password.length >= ADMIN_PASSWORD_MIN_LENGTH &&
    password.length <= ADMIN_PASSWORD_MAX_LENGTH
  );
}

export function isValidRecoveryEmail(email: string) {
  return (
    email.length >= 5 &&
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

export function isSameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  return !origin || origin === new URL(request.url).origin;
}

export function maskEmail(email: string | null) {
  if (!email) return null;
  const [local, domain] = email.split('@');
  if (!local || !domain) return null;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(2, Math.min(6, local.length - visible.length)))}@${domain}`;
}

export function createAdminResetToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join(
    '',
  );
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

export async function hashAdminResetToken(token: string) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(token),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}
