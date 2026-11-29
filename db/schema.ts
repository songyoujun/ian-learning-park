import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

export const profiles = sqliteTable(
  'profiles',
  {
    id: text('id').primaryKey(),
    username: text('username').notNull(),
    usernameNormalized: text('username_normalized').notNull(),
    passwordHash: text('password_hash'),
    passwordSalt: text('password_salt'),
    failedPinAttempts: integer('failed_pin_attempts').notNull().default(0),
    lockedUntil: text('locked_until'),
    avatar: text('avatar').notNull().default('🦊'),
    currentLesson: integer('current_lesson').notNull().default(0),
    createdAt: text('created_at').notNull(),
    lastSeenAt: text('last_seen_at').notNull(),
  },
  (table) => [
    uniqueIndex('profiles_username_normalized_unique').on(
      table.usernameNormalized,
    ),
  ],
);

export const playerSessions = sqliteTable(
  'player_sessions',
  {
    id: text('id').primaryKey(),
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    createdAt: text('created_at').notNull(),
    expiresAt: text('expires_at').notNull(),
  },
  (table) => [index('idx_player_sessions_profile_id').on(table.profileId)],
);

export const adminSettings = sqliteTable('admin_settings', {
  id: integer('id').primaryKey(),
  passwordHash: text('password_hash').notNull(),
  passwordSalt: text('password_salt').notNull(),
  recoveryEmail: text('recovery_email'),
  mustChangePassword: integer('must_change_password', {
    mode: 'boolean',
  })
    .notNull()
    .default(true),
  failedPasswordAttempts: integer('failed_password_attempts')
    .notNull()
    .default(0),
  lockedUntil: text('locked_until'),
  updatedAt: text('updated_at').notNull(),
});

export const adminSessions = sqliteTable(
  'admin_sessions',
  {
    id: text('id').primaryKey(),
    authenticatedUserId: text('authenticated_user_id').notNull(),
    createdAt: text('created_at').notNull(),
    expiresAt: text('expires_at').notNull(),
  },
  (table) => [
    index('idx_admin_sessions_authenticated_user_id').on(
      table.authenticatedUserId,
    ),
  ],
);

export const adminPasswordResetTokens = sqliteTable(
  'admin_password_reset_tokens',
  {
    tokenHash: text('token_hash').primaryKey(),
    createdAt: text('created_at').notNull(),
    expiresAt: text('expires_at').notNull(),
    usedAt: text('used_at'),
  },
  (table) => [
    index('idx_admin_password_reset_tokens_expires_at').on(table.expiresAt),
  ],
);

export const lessonResults = sqliteTable(
  'lesson_results',
  {
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    lessonIndex: integer('lesson_index').notNull(),
    bestAccuracy: integer('best_accuracy').notNull(),
    bestElapsedMs: integer('best_elapsed_ms').notNull(),
    correctCount: integer('correct_count').notNull(),
    mistakes: integer('mistakes').notNull(),
    attemptsCount: integer('attempts_count').notNull().default(1),
    completedAt: text('completed_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.profileId, table.lessonIndex] }),
    index('idx_lesson_results_ranking').on(
      table.lessonIndex,
      table.bestAccuracy,
      table.bestElapsedMs,
    ),
  ],
);

export const curriculumMigrations = sqliteTable('curriculum_migrations', {
  id: text('id').primaryKey(),
  appliedAt: text('applied_at').notNull(),
});

export const wordPracticeRuns = sqliteTable(
  'word_practice_runs',
  {
    id: text('id').primaryKey(),
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    unitId: text('unit_id').notNull(),
    accuracy: integer('accuracy').notNull(),
    mistakes: integer('mistakes').notNull(),
    completedAt: text('completed_at').notNull(),
  },
  (table) => [
    index('idx_word_practice_profile_unit').on(table.profileId, table.unitId),
  ],
);

export const wordRainRuns = sqliteTable(
  'word_rain_runs',
  {
    id: text('id').primaryKey(),
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    elapsedMs: integer('elapsed_ms').notNull(),
    hits: integer('hits').notNull(),
    completedAt: text('completed_at').notNull(),
    totalWords: integer('total_words').notNull().default(24),
    intervalSeconds: integer('interval_seconds').notNull().default(3),
    configKey: text('config_key').notNull().default('legacy'),
  },
  (table) => [
    index('idx_word_rain_profile_time').on(table.profileId, table.completedAt),
    index('idx_word_rain_config').on(
      table.profileId,
      table.configKey,
      table.intervalSeconds,
    ),
  ],
);

export const skillItems = sqliteTable('skill_items', {
  profileId: text('profile_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }),
  branch: text('branch').notNull(),
  item: text('item').notNull(),
  solved: integer('solved').notNull(),
  independent: integer('independent').notNull(),
  review: integer('review').notNull(),
  stamp: text('stamp').notNull(),
}, t => [primaryKey({columns:[t.profileId,t.branch,t.item]})]);
