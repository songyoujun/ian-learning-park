import { env } from 'cloudflare:workers';

type DatabaseEnv = typeof env & { DB: D1Database };

const schemaStatements = [
  `CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY NOT NULL,
    username TEXT NOT NULL,
    username_normalized TEXT NOT NULL,
    password_hash TEXT,
    password_salt TEXT,
    failed_pin_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until TEXT,
    avatar TEXT NOT NULL DEFAULT '🦊',
    current_lesson INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    last_seen_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_normalized_unique
    ON profiles (username_normalized)`,
  `CREATE TABLE IF NOT EXISTS player_sessions (
    id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_player_sessions_profile_id
    ON player_sessions (profile_id)`,
  `CREATE TABLE IF NOT EXISTS admin_settings (
    id INTEGER PRIMARY KEY NOT NULL,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    recovery_email TEXT,
    must_change_password INTEGER NOT NULL DEFAULT 1,
    failed_password_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until TEXT,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS admin_sessions (
    id TEXT PRIMARY KEY NOT NULL,
    authenticated_user_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_admin_sessions_authenticated_user_id
    ON admin_sessions (authenticated_user_id)`,
  `CREATE TABLE IF NOT EXISTS admin_password_reset_tokens (
    token_hash TEXT PRIMARY KEY NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    used_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_admin_password_reset_tokens_expires_at
    ON admin_password_reset_tokens (expires_at)`,
  `CREATE TABLE IF NOT EXISTS curriculum_migrations (
    id TEXT PRIMARY KEY NOT NULL,
    applied_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS lesson_results (
    profile_id TEXT NOT NULL,
    lesson_index INTEGER NOT NULL,
    best_accuracy INTEGER NOT NULL,
    best_elapsed_ms INTEGER NOT NULL,
    correct_count INTEGER NOT NULL,
    mistakes INTEGER NOT NULL,
    attempts_count INTEGER NOT NULL DEFAULT 1,
    completed_at TEXT NOT NULL,
    PRIMARY KEY (profile_id, lesson_index),
    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_lesson_results_ranking
    ON lesson_results (lesson_index, best_accuracy DESC, best_elapsed_ms ASC)`,
  `CREATE TABLE IF NOT EXISTS alphabet_runs (
    id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL,
    elapsed_ms INTEGER NOT NULL,
    mistakes INTEGER NOT NULL,
    completed_at TEXT NOT NULL,
    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_alphabet_runs_profile
    ON alphabet_runs (profile_id, elapsed_ms, mistakes)`,
  `CREATE TABLE IF NOT EXISTS alphabet_guided_runs (
    id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL,
    elapsed_ms INTEGER NOT NULL,
    mistakes INTEGER NOT NULL,
    completed_at TEXT NOT NULL,
    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_alphabet_guided_runs_profile
    ON alphabet_guided_runs (profile_id, elapsed_ms, mistakes)`,
];

// Never share an in-flight D1 promise between Worker requests. If the request
// that started it is canceled, other requests can otherwise wait indefinitely.
let schemaReady = false;

const EXPANDED_ALPHABET_CURRICULUM = 'expanded-alphabet-practice-v2';

async function ensureExpandedAlphabetCurriculum(db: D1Database) {
  const applied = await db
    .prepare('SELECT id FROM curriculum_migrations WHERE id = ?')
    .bind(EXPANDED_ALPHABET_CURRICULUM)
    .first<{ id: string }>();
  if (applied) return;

  try {
    await db.batch([
      db
        .prepare(
          'INSERT INTO curriculum_migrations (id, applied_at) VALUES (?, ?)',
        )
        .bind(EXPANDED_ALPHABET_CURRICULUM, new Date().toISOString()),
      db.prepare(
        'UPDATE lesson_results SET lesson_index = lesson_index + 100 WHERE lesson_index >= 3',
      ),
      db.prepare(
        'UPDATE lesson_results SET lesson_index = 7 WHERE lesson_index = 2',
      ),
      db.prepare(
        'UPDATE lesson_results SET lesson_index = 3 WHERE lesson_index = 1',
      ),
      db.prepare(
        'UPDATE lesson_results SET lesson_index = lesson_index - 95 WHERE lesson_index >= 103',
      ),
      db.prepare(
        `UPDATE profiles
         SET current_lesson = CASE
           WHEN current_lesson >= 3 THEN current_lesson + 5
           WHEN current_lesson = 2 THEN 4
           ELSE current_lesson
         END`,
      ),
    ]);
  } catch (error) {
    const completedByAnotherRequest = await db
      .prepare('SELECT id FROM curriculum_migrations WHERE id = ?')
      .bind(EXPANDED_ALPHABET_CURRICULUM)
      .first<{ id: string }>();
    if (!completedByAnotherRequest) throw error;
  }
}

export function getDatabase() {
  return (env as DatabaseEnv).DB;
}

export async function ensureDatabase() {
  if (!schemaReady) {
    const db = getDatabase();
    await db.batch(schemaStatements.map((statement) => db.prepare(statement)));
    const columns = await db
      .prepare('PRAGMA table_info(profiles)')
      .all<{ name: string }>();
    const columnNames = new Set(
      columns.results.map((column) => column.name),
    );
    const upgrades: D1PreparedStatement[] = [];
    if (!columnNames.has('password_hash')) {
      upgrades.push(
        db.prepare('ALTER TABLE profiles ADD COLUMN password_hash TEXT'),
      );
    }
    if (!columnNames.has('password_salt')) {
      upgrades.push(
        db.prepare('ALTER TABLE profiles ADD COLUMN password_salt TEXT'),
      );
    }
    if (!columnNames.has('avatar')) {
      upgrades.push(
        db.prepare(
          "ALTER TABLE profiles ADD COLUMN avatar TEXT NOT NULL DEFAULT '🦊'",
        ),
      );
    }
    if (!columnNames.has('failed_pin_attempts')) {
      upgrades.push(
        db.prepare(
          'ALTER TABLE profiles ADD COLUMN failed_pin_attempts INTEGER NOT NULL DEFAULT 0',
        ),
      );
    }
    if (!columnNames.has('locked_until')) {
      upgrades.push(
        db.prepare('ALTER TABLE profiles ADD COLUMN locked_until TEXT'),
      );
    }
    if (upgrades.length > 0) await db.batch(upgrades);
    await ensureExpandedAlphabetCurriculum(db);
    await db.prepare('PRAGMA optimize').run();
    schemaReady = true;
  }
}

export function readCookie(request: Request, name: string) {
  const cookieHeader = request.headers.get('cookie') ?? '';
  for (const part of cookieHeader.split(';')) {
    const [key, ...valueParts] = part.trim().split('=');
    if (key === name) return decodeURIComponent(valueParts.join('='));
  }
  return null;
}

export function sessionCookie(request: Request, sessionId: string) {
  const isSecure = new URL(request.url).protocol === 'https:';
  return [
    `typing_player=${encodeURIComponent(sessionId)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=604800',
    isSecure ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');
}

export function clearSessionCookie(request: Request) {
  const isSecure = new URL(request.url).protocol === 'https:';
  return [
    'typing_player=',
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
    isSecure ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');
}

export function readCookieHeader(cookieHeader: string, name: string) {
  for (const part of cookieHeader.split(';')) {
    const [key, ...valueParts] = part.trim().split('=');
    if (key === name) return decodeURIComponent(valueParts.join('='));
  }
  return null;
}

export async function createPlayerSession(profileId: string) {
  const db = getDatabase();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const sessionId = crypto.randomUUID();
  await db.batch([
    db
      .prepare(
        `INSERT INTO player_sessions (id, profile_id, created_at, expires_at)
         VALUES (?, ?, ?, ?)`,
      )
      .bind(sessionId, profileId, now.toISOString(), expiresAt.toISOString()),
    db
      .prepare('DELETE FROM player_sessions WHERE expires_at <= ?')
      .bind(now.toISOString()),
  ]);
  return sessionId;
}

export async function getSessionProfileId(request: Request) {
  const sessionId = readCookie(request, 'typing_player');
  if (!sessionId) return null;
  const session = await getDatabase()
    .prepare(
      `SELECT profile_id
       FROM player_sessions
       WHERE id = ? AND expires_at > ?`,
    )
    .bind(sessionId, new Date().toISOString())
    .first<{ profile_id: string }>();
  return session?.profile_id ?? null;
}

export async function deletePlayerSession(request: Request) {
  const sessionId = readCookie(request, 'typing_player');
  if (!sessionId) return;
  await getDatabase()
    .prepare('DELETE FROM player_sessions WHERE id = ?')
    .bind(sessionId)
    .run();
}
