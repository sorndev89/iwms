CREATE TABLE `accounting_settings` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`setting_key` varchar(100) NOT NULL,
	`account_id` bigint NOT NULL,
	`description` varchar(255),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `accounting_settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `accounting_settings_setting_key_unique` UNIQUE(`setting_key`)
);
--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`user_id` bigint NOT NULL,
	`action` varchar(50) NOT NULL,
	`table_name` varchar(100),
	`record_id` bigint,
	`old_values` text,
	`new_values` text,
	`description` text,
	`ip_address` varchar(45),
	`user_agent` text,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `accounting_settings` ADD CONSTRAINT `accounting_settings_account_id_accounts_id_fk` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;