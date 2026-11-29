CREATE TABLE `lesson_results` (
	`profile_id` text NOT NULL,
	`lesson_index` integer NOT NULL,
	`best_accuracy` integer NOT NULL,
	`best_elapsed_ms` integer NOT NULL,
	`correct_count` integer NOT NULL,
	`mistakes` integer NOT NULL,
	`attempts_count` integer DEFAULT 1 NOT NULL,
	`completed_at` text NOT NULL,
	PRIMARY KEY(`profile_id`, `lesson_index`),
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`username` text NOT NULL,
	`username_normalized` text NOT NULL,
	`current_lesson` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`last_seen_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `profiles_username_normalized_unique` ON `profiles` (`username_normalized`);