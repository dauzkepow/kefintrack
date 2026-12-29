ALTER TABLE `categories` ADD `icon_key` text;--> statement-breakpoint
UPDATE `categories` SET `icon_key` = 'food' WHERE `type` = 'expense' AND `name_key` = 'makan dan minum';--> statement-breakpoint
UPDATE `categories` SET `icon_key` = 'shopping' WHERE `type` = 'expense' AND `name_key` = 'belanja';--> statement-breakpoint
UPDATE `categories` SET `icon_key` = 'transport' WHERE `type` = 'expense' AND `name_key` = 'transportasi';--> statement-breakpoint
UPDATE `categories` SET `icon_key` = 'bills' WHERE `type` = 'expense' AND `name_key` = 'tagihan';--> statement-breakpoint
UPDATE `categories` SET `icon_key` = 'health' WHERE `type` = 'expense' AND `name_key` = 'kesehatan';--> statement-breakpoint
UPDATE `categories` SET `icon_key` = 'salary' WHERE `type` = 'income' AND `name_key` = 'gaji';--> statement-breakpoint
UPDATE `categories` SET `icon_key` = 'bonus' WHERE `type` = 'income' AND `name_key` = 'bonus';