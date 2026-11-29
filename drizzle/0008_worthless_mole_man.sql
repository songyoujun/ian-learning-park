ALTER TABLE `word_rain_runs` ADD `total_words` integer DEFAULT 24 NOT NULL;--> statement-breakpoint
ALTER TABLE `word_rain_runs` ADD `interval_seconds` integer DEFAULT 3 NOT NULL;--> statement-breakpoint
ALTER TABLE `word_rain_runs` ADD `config_key` text DEFAULT 'legacy' NOT NULL;--> statement-breakpoint
CREATE INDEX `idx_word_rain_config` ON `word_rain_runs` (`profile_id`,`config_key`,`interval_seconds`);