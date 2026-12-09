CREATE TABLE `exclamations` (
	`id` text PRIMARY KEY NOT NULL,
	`presentation_id` text NOT NULL,
	`slide_number` integer NOT NULL,
	`position_x` real NOT NULL,
	`position_y` real NOT NULL,
	`kind` text NOT NULL,
	`text` text,
	`username` text,
	`sent_at` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `presentations` ADD `pdf_filename` text;--> statement-breakpoint
ALTER TABLE `presentations` ADD `page_count` integer;--> statement-breakpoint
ALTER TABLE `presentations` ADD `scripts` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
CREATE INDEX `exclamations_presentation_id_sent_at_idx` ON `exclamations` (`presentation_id`,`sent_at`);