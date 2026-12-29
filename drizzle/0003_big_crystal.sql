PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_categories` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`name_key` text NOT NULL,
	`type` text NOT NULL,
	`system_key` text,
	`icon_key` text
);
--> statement-breakpoint
INSERT INTO `__new_categories`("id", "name", "name_key", "type", "system_key", "icon_key") SELECT "id", "name", "name_key", "type", "system_key", "icon_key" FROM `categories`;--> statement-breakpoint
DROP TABLE `categories`;--> statement-breakpoint
ALTER TABLE `__new_categories` RENAME TO `categories`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `categories_type_name_key_unique` ON `categories` (`type`,`name_key`);