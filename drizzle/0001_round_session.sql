CREATE TABLE `round_change` (
	`round_id` text NOT NULL,
	`position` integer NOT NULL,
	`change` text NOT NULL,
	PRIMARY KEY(`round_id`, `position`),
	FOREIGN KEY (`round_id`) REFERENCES `round`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `round_session` (
	`round_id` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`selection` text,
	`editing` integer NOT NULL,
	`cursor` integer NOT NULL,
	FOREIGN KEY (`round_id`) REFERENCES `round`(`id`) ON UPDATE no action ON DELETE cascade
);
