CREATE TABLE IF NOT EXISTS `skill_items` (
	`profile_id` text NOT NULL,
	`branch` text NOT NULL,
	`item` text NOT NULL,
	`solved` integer NOT NULL,
	`independent` integer NOT NULL,
	`review` integer NOT NULL,
	`stamp` text NOT NULL,
	PRIMARY KEY(`profile_id`, `branch`, `item`),
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
