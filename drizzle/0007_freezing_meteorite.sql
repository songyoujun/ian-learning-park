CREATE TABLE `word_rain_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`profile_id` text NOT NULL,
	`elapsed_ms` integer NOT NULL,
	`hits` integer NOT NULL,
	`completed_at` text NOT NULL,
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_word_rain_profile_time` ON `word_rain_runs` (`profile_id`,`completed_at`);