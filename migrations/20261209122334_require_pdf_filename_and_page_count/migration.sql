PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_presentations` (
	`id` text PRIMARY KEY NOT NULL,
	`join_code` text NOT NULL UNIQUE,
	`presenter_token_hash` text NOT NULL UNIQUE,
	`created_at` integer NOT NULL,
	`pdf_filename` text NOT NULL,
	`page_count` integer NOT NULL,
	`scripts` text DEFAULT '{}' NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_presentations`(`id`, `join_code`, `presenter_token_hash`, `created_at`, `pdf_filename`, `page_count`, `scripts`) SELECT `id`, `join_code`, `presenter_token_hash`, `created_at`, `pdf_filename`, `page_count`, `scripts` FROM `presentations` WHERE `pdf_filename` IS NOT NULL AND `page_count` IS NOT NULL;--> statement-breakpoint
DROP TABLE `presentations`;--> statement-breakpoint
ALTER TABLE `__new_presentations` RENAME TO `presentations`;--> statement-breakpoint
PRAGMA foreign_keys=ON;