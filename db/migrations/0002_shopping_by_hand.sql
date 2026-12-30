ALTER TABLE `shopping` ADD `by_hand` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `shopping` ADD `previous_use_by` text;--> statement-breakpoint
ALTER TABLE `shopping` ADD `previous_in_pantry` integer;