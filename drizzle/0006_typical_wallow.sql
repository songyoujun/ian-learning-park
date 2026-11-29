CREATE TABLE `word_practice_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`profile_id` text NOT NULL,
	`unit_id` text NOT NULL,
	`accuracy` integer NOT NULL,
	`mistakes` integer NOT NULL,
	`completed_at` text NOT NULL,
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_word_practice_profile_unit` ON `word_practice_runs` (`profile_id`,`unit_id`);