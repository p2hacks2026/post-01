ALTER TABLE `presentations` RENAME COLUMN `pdf_filename` TO `presentation_name`;--> statement-breakpoint
ALTER TABLE `presentations` ADD `presenter_name` text DEFAULT '' NOT NULL;