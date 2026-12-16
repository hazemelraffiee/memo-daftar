CREATE TABLE `mark` (
	`id` text PRIMARY KEY NOT NULL,
	`round_id` text NOT NULL,
	`type` text NOT NULL,
	`start_word` integer NOT NULL,
	`end_word` integer NOT NULL,
	`word_count` integer NOT NULL,
	`text_snapshot` text NOT NULL,
	`quran_data_version` text NOT NULL,
	`linked_ayah` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`round_id`) REFERENCES `round`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "mark_type" CHECK("mark"."type" IN ('forgot', 'wrong_word', 'skipped', 'vowel', 'tajweed', 'hesitation', 'mutashabih')),
	CONSTRAINT "mark_bounds" CHECK("mark"."start_word" >= 1 AND "mark"."start_word" <= "mark"."end_word" AND "mark"."end_word" <= 77429 AND "mark"."word_count" = "mark"."end_word" - "mark"."start_word" + 1),
	CONSTRAINT "mark_link" CHECK("mark"."linked_ayah" IS NULL OR ("mark"."type" = 'mutashabih' AND "mark"."linked_ayah" BETWEEN 1 AND 6236)),
	CONSTRAINT "mark_snapshot" CHECK(json_valid("mark"."text_snapshot") AND json_type("mark"."text_snapshot") = 'array' AND json_array_length("mark"."text_snapshot") > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `mark_span` ON `mark` (`round_id`,`type`,`start_word`,`end_word`);--> statement-breakpoint
CREATE TABLE `passage` (
	`id` text PRIMARY KEY NOT NULL,
	`profile_id` text NOT NULL,
	`start_ayah` integer NOT NULL,
	`end_ayah` integer NOT NULL,
	`created_at` integer NOT NULL,
	`last_round_at` integer,
	FOREIGN KEY (`profile_id`) REFERENCES `profile`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "passage_bounds" CHECK("passage"."start_ayah" >= 1 AND "passage"."start_ayah" <= "passage"."end_ayah" AND "passage"."end_ayah" <= 6236)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `passage_range` ON `passage` (`profile_id`,`start_ayah`,`end_ayah`);--> statement-breakpoint
CREATE UNIQUE INDEX `passage_owner` ON `passage` (`id`,`profile_id`);--> statement-breakpoint
CREATE TABLE `profile` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`color` text NOT NULL,
	`created_at` integer NOT NULL,
	`archived_at` integer
);
--> statement-breakpoint
CREATE TABLE `round` (
	`id` text PRIMARY KEY NOT NULL,
	`profile_id` text NOT NULL,
	`passage_id` text NOT NULL,
	`status` text NOT NULL,
	`started_at` integer NOT NULL,
	`ended_at` integer,
	`active_ms` integer DEFAULT 0 NOT NULL,
	`revealed_start_ayah` integer NOT NULL,
	`revealed_end_ayah` integer NOT NULL,
	`quran_data_version` text NOT NULL,
	FOREIGN KEY (`profile_id`) REFERENCES `profile`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`passage_id`,`profile_id`) REFERENCES `passage`(`id`,`profile_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "round_status" CHECK("round"."status" IN ('active','done')),
	CONSTRAINT "round_duration" CHECK("round"."active_ms" >= 0),
	CONSTRAINT "revealed_bounds" CHECK("round"."revealed_start_ayah" >= 1 AND "round"."revealed_start_ayah" <= "round"."revealed_end_ayah" AND "round"."revealed_end_ayah" <= 6236)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_active_round` ON `round` (`profile_id`) WHERE "round"."status" = 'active';--> statement-breakpoint
CREATE INDEX `round_history` ON `round` (`passage_id`,`started_at`);--> statement-breakpoint
CREATE INDEX `profile_rounds` ON `round` (`profile_id`,`started_at`);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `setting` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
