CREATE TABLE `assistants` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`access_hash` text NOT NULL,
	`access_until` integer NOT NULL,
	`refresh_hash` text NOT NULL,
	`refresh_until` integer NOT NULL,
	`old_refresh_hash` text,
	`old_refresh_until` integer,
	`used_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `assistants_access_hash_unique` ON `assistants` (`access_hash`);--> statement-breakpoint
CREATE UNIQUE INDEX `assistants_refresh_hash_unique` ON `assistants` (`refresh_hash`);--> statement-breakpoint
CREATE TABLE `connect_codes` (
	`hash` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`until` integer NOT NULL,
	`wrong_tries` integer DEFAULT 0 NOT NULL,
	`redirect_uri` text,
	`challenge` text
);
--> statement-breakpoint
ALTER TABLE `items` ADD `to_check` integer DEFAULT false NOT NULL;