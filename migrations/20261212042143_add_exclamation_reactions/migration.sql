CREATE TABLE `exclamation_reactions` (
	`exclamation_id` text NOT NULL,
	`kind` text NOT NULL,
	`audience_id` text NOT NULL,
	`presentation_id` text NOT NULL,
	CONSTRAINT `exclamation_reactions_pk` PRIMARY KEY(`exclamation_id`, `kind`, `audience_id`)
);
--> statement-breakpoint
CREATE INDEX `exclamation_reactions_presentation_id_idx` ON `exclamation_reactions` (`presentation_id`);