PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_exclamations` (
	`id` text PRIMARY KEY NOT NULL,
	`presentation_id` text NOT NULL,
	`slide_number` integer NOT NULL,
	`position_x` real,
	`position_y` real,
	`kind` text NOT NULL,
	`text` text,
	`username` text,
	`sent_at` integer NOT NULL,
	CONSTRAINT "exclamations_position_pair" CHECK(("position_x" IS NULL) = ("position_y" IS NULL))
);
--> statement-breakpoint
INSERT INTO `__new_exclamations`(`id`, `presentation_id`, `slide_number`, `position_x`, `position_y`, `kind`, `text`, `username`, `sent_at`) SELECT `id`, `presentation_id`, `slide_number`, `position_x`, `position_y`, `kind`, `text`, `username`, `sent_at` FROM `exclamations`;--> statement-breakpoint
DROP TABLE `exclamations`;--> statement-breakpoint
ALTER TABLE `__new_exclamations` RENAME TO `exclamations`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `exclamations_presentation_id_sent_at_idx` ON `exclamations` (`presentation_id`,`sent_at`);