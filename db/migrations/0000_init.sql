CREATE TABLE `dishes` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`course` text NOT NULL,
	`minutes` integer NOT NULL,
	`servings` integer NOT NULL,
	`photo` text,
	`rating` integer,
	CONSTRAINT "rating_1_to_5" CHECK("dishes"."rating" BETWEEN 1 AND 5),
	CONSTRAINT "servings_positive" CHECK("dishes"."servings" > 0)
);
--> statement-breakpoint
CREATE TABLE `ingredients` (
	`id` integer PRIMARY KEY NOT NULL,
	`dish_id` integer NOT NULL,
	`item_id` integer NOT NULL,
	`position` integer NOT NULL,
	`quantity` real,
	`unit` text DEFAULT '' NOT NULL,
	`takes` real,
	`group` text,
	`optional` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`dish_id`) REFERENCES `dishes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `items` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`emoji` text DEFAULT '' NOT NULL,
	`place` text NOT NULL,
	`count` real,
	`unit` text DEFAULT '' NOT NULL,
	`restock_count` real,
	`state` text,
	`use_by` text,
	`section_id` integer,
	`price_cents` integer,
	`auto_add` integer DEFAULT true NOT NULL,
	FOREIGN KEY (`section_id`) REFERENCES `store_sections`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "counted_or_state" CHECK(("items"."count" IS NULL) <> ("items"."state" IS NULL)),
	CONSTRAINT "count_not_negative" CHECK("items"."count" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `items_name_unique` ON `items` (`name`);--> statement-breakpoint
CREATE TABLE `shopping` (
	`item_id` integer PRIMARY KEY NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`reason` text NOT NULL,
	`previous_count` real,
	`previous_state` text,
	`checked_on` text,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `step_ingredients` (
	`step_id` integer NOT NULL,
	`ingredient_id` integer NOT NULL,
	PRIMARY KEY(`step_id`, `ingredient_id`),
	FOREIGN KEY (`step_id`) REFERENCES `steps`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`ingredient_id`) REFERENCES `ingredients`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `steps` (
	`id` integer PRIMARY KEY NOT NULL,
	`dish_id` integer NOT NULL,
	`position` integer NOT NULL,
	`text` text NOT NULL,
	`timer_label` text,
	`timer_seconds` integer,
	FOREIGN KEY (`dish_id`) REFERENCES `dishes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `step_order` ON `steps` (`dish_id`,`position`);--> statement-breakpoint
CREATE TABLE `store_sections` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`position` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `store_sections_name_unique` ON `store_sections` (`name`);--> statement-breakpoint
CREATE TABLE `swap_items` (
	`swap_id` integer NOT NULL,
	`item_id` integer NOT NULL,
	`takes` real,
	PRIMARY KEY(`swap_id`, `item_id`),
	FOREIGN KEY (`swap_id`) REFERENCES `swaps`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `swaps` (
	`id` integer PRIMARY KEY NOT NULL,
	`ingredient_id` integer NOT NULL,
	FOREIGN KEY (`ingredient_id`) REFERENCES `ingredients`(`id`) ON UPDATE no action ON DELETE cascade
);
