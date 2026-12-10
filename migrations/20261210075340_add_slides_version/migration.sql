PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_presentations` (
	`id` text PRIMARY KEY NOT NULL,
	`join_code` text NOT NULL UNIQUE,
	`presenter_token_hash` text NOT NULL UNIQUE,
	`created_at` integer NOT NULL,
	`presentation_name` text NOT NULL,
	`presenter_name` text DEFAULT '' NOT NULL,
	`page_count` integer NOT NULL,
	`scripts` text DEFAULT '{}' NOT NULL,
	`slides_completed_at` integer,
	`slides_version` text NOT NULL,
	`pending_slides_version` text,
	`pending_page_count` integer
);
--> statement-breakpoint
INSERT INTO `__new_presentations`(`id`, `join_code`, `presenter_token_hash`, `created_at`, `presentation_name`, `presenter_name`, `page_count`, `scripts`, `slides_completed_at`, `slides_version`) SELECT `id`, `join_code`, `presenter_token_hash`, `created_at`, `presentation_name`, `presenter_name`, `page_count`, `scripts`, `slides_completed_at`, lower(hex(randomblob(16))) FROM `presentations`;--> statement-breakpoint
DROP TABLE `presentations`;--> statement-breakpoint
ALTER TABLE `__new_presentations` RENAME TO `presentations`;--> statement-breakpoint
PRAGMA foreign_keys=ON;
