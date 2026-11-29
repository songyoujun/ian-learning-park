CREATE TABLE `admin_password_reset_tokens` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`expires_at` text NOT NULL,
	`used_at` text
);
--> statement-breakpoint
CREATE INDEX `idx_admin_password_reset_tokens_expires_at` ON `admin_password_reset_tokens` (`expires_at`);--> statement-breakpoint
CREATE TABLE `admin_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`authenticated_user_id` text NOT NULL,
	`created_at` text NOT NULL,
	`expires_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_admin_sessions_authenticated_user_id` ON `admin_sessions` (`authenticated_user_id`);--> statement-breakpoint
CREATE TABLE `admin_settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`password_hash` text NOT NULL,
	`password_salt` text NOT NULL,
	`recovery_email` text,
	`must_change_password` integer DEFAULT true NOT NULL,
	`failed_password_attempts` integer DEFAULT 0 NOT NULL,
	`locked_until` text,
	`updated_at` text NOT NULL
);
