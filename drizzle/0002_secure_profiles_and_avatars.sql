CREATE TABLE `player_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`profile_id` text NOT NULL,
	`created_at` text NOT NULL,
	`expires_at` text NOT NULL,
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_player_sessions_profile_id` ON `player_sessions` (`profile_id`);--> statement-breakpoint
ALTER TABLE `profiles` ADD `password_hash` text;--> statement-breakpoint
ALTER TABLE `profiles` ADD `password_salt` text;--> statement-breakpoint
ALTER TABLE `profiles` ADD `avatar` text DEFAULT '🦊' NOT NULL;