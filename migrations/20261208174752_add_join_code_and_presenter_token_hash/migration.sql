PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_presentations` (
	`id` text PRIMARY KEY NOT NULL,
	`join_code` text NOT NULL UNIQUE,
	`presenter_token_hash` text NOT NULL UNIQUE,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_presentations`(`id`, `created_at`) SELECT `id`, `created_at` FROM `presentations`;--> statement-breakpoint
DROP TABLE `presentations`;--> statement-breakpoint
ALTER TABLE `__new_presentations` RENAME TO `presentations`;--> statement-breakpoint
PRAGMA foreign_keys=ON;