ALTER TABLE `accounts` MODIFY COLUMN `deleted_at` datetime;--> statement-breakpoint
ALTER TABLE `branches` MODIFY COLUMN `deleted_at` datetime;--> statement-breakpoint
ALTER TABLE `categories` MODIFY COLUMN `deleted_at` datetime;--> statement-breakpoint
ALTER TABLE `customers` MODIFY COLUMN `deleted_at` datetime;--> statement-breakpoint
ALTER TABLE `locations` MODIFY COLUMN `deleted_at` datetime;--> statement-breakpoint
ALTER TABLE `materials` MODIFY COLUMN `deleted_at` datetime;--> statement-breakpoint
ALTER TABLE `project_jobs` MODIFY COLUMN `deleted_at` datetime;--> statement-breakpoint
ALTER TABLE `roles` MODIFY COLUMN `deleted_at` datetime;--> statement-breakpoint
ALTER TABLE `suppliers` MODIFY COLUMN `deleted_at` datetime;--> statement-breakpoint
ALTER TABLE `units` MODIFY COLUMN `deleted_at` datetime;--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `deleted_at` datetime;--> statement-breakpoint
ALTER TABLE `warehouses` MODIFY COLUMN `deleted_at` datetime;