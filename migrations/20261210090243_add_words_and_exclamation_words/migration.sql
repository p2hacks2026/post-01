CREATE TABLE `exclamation_words` (
	`exclamation_id` text NOT NULL,
	`word_id` text NOT NULL,
	`presentation_id` text NOT NULL,
	CONSTRAINT `exclamation_words_pk` PRIMARY KEY(`exclamation_id`, `word_id`)
);
--> statement-breakpoint
CREATE TABLE `words` (
	`id` text PRIMARY KEY NOT NULL,
	`presentation_id` text NOT NULL,
	`text` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `exclamation_words_presentation_id_idx` ON `exclamation_words` (`presentation_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `words_presentation_id_text_idx` ON `words` (`presentation_id`,`text`);--> statement-breakpoint
INSERT INTO `words`(`id`, `presentation_id`, `text`, `created_at`) SELECT lower(hex(randomblob(16))), `presentation_id`, trim(`text`), min(`sent_at`) FROM `exclamations` WHERE `text` IS NOT NULL AND trim(`text`) <> '' GROUP BY `presentation_id`, trim(`text`);--> statement-breakpoint
INSERT INTO `exclamation_words`(`exclamation_id`, `word_id`, `presentation_id`) SELECT `exclamations`.`id`, `words`.`id`, `exclamations`.`presentation_id` FROM `exclamations` JOIN `words` ON `words`.`presentation_id` = `exclamations`.`presentation_id` AND `words`.`text` = trim(`exclamations`.`text`);
