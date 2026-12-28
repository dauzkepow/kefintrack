PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_transactions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`type` text NOT NULL,
	`amount` integer NOT NULL,
	`fee` integer DEFAULT 0 NOT NULL,
	`occurred_at` integer NOT NULL,
	`category_id` integer,
	`store` text,
	`note` text,
	`source` text NOT NULL,
	`photo_file` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_transactions`("id", "type", "amount", "fee", "occurred_at", "category_id", "store", "note", "source", "photo_file", "created_at") SELECT "id", "type", "amount", "fee", "occurred_at", "category_id", "store", "note", "source", "photo_file", "created_at" FROM `transactions`;--> statement-breakpoint
DROP TABLE `transactions`;--> statement-breakpoint
ALTER TABLE `__new_transactions` RENAME TO `transactions`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `transactions_occurred_at_index` ON `transactions` (`occurred_at`);