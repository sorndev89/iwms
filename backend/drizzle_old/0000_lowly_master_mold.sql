CREATE TABLE `accounts` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`code` varchar(50) NOT NULL,
	`name_la` varchar(255) NOT NULL,
	`name_en` varchar(255),
	`parent_id` bigint,
	`level` tinyint DEFAULT 1,
	`type` varchar(20) NOT NULL DEFAULT 'asset',
	`is_active` boolean DEFAULT true,
	`notes` text,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` timestamp,
	CONSTRAINT `accounts_id` PRIMARY KEY(`id`),
	CONSTRAINT `accounts_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `adjustment_items` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`adjustment_id` bigint NOT NULL,
	`stock_id` bigint,
	`material_id` bigint NOT NULL,
	`location_id` bigint NOT NULL,
	`system_qty` int DEFAULT 0,
	`physical_qty` int DEFAULT 0,
	`variance` int DEFAULT 0,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `adjustment_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `branches` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`code` varchar(50),
	`address` text,
	`phone` varchar(50),
	`is_active` boolean DEFAULT true,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` timestamp,
	CONSTRAINT `branches_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `categories` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`account_id` bigint,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` timestamp,
	CONSTRAINT `categories_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `companies` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`address` text,
	`phone` varchar(50),
	`email` varchar(100),
	`logo` varchar(255),
	`tax_id` varchar(50),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `companies_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `customers` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`contact_person` varchar(100),
	`phone` varchar(50),
	`email` varchar(100),
	`address` text,
	`tax_id` varchar(50),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` timestamp,
	CONSTRAINT `customers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cycle_count_attachments` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`cycle_count_id` bigint NOT NULL,
	`file_name` varchar(255) NOT NULL,
	`file_path` varchar(500) NOT NULL,
	`file_type` varchar(50),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cycle_count_attachments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cycle_count_items` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`cycle_count_id` bigint NOT NULL,
	`stock_id` bigint,
	`material_id` bigint NOT NULL,
	`location_id` bigint NOT NULL,
	`system_qty` int DEFAULT 0,
	`counted_qty` int DEFAULT 0,
	`variance` int DEFAULT 0,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cycle_count_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cycle_counts` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`count_code` varchar(50) NOT NULL,
	`warehouse_id` bigint NOT NULL,
	`user_id` bigint NOT NULL,
	`count_date` date NOT NULL,
	`status` varchar(20) DEFAULT 'pending',
	`scope` varchar(20) NOT NULL,
	`scope_details` json,
	`notes` text,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cycle_counts_id` PRIMARY KEY(`id`),
	CONSTRAINT `cycle_counts_count_code_unique` UNIQUE(`count_code`)
);
--> statement-breakpoint
CREATE TABLE `goods_issue_note_items` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`gin_id` bigint NOT NULL,
	`material_id` bigint NOT NULL,
	`issued_quantity` int NOT NULL,
	`location_id` bigint,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `goods_issue_note_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `goods_issue_notes` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`mr_id` bigint NOT NULL,
	`issued_by_id` bigint NOT NULL,
	`warehouse_id` bigint,
	`gin_number` varchar(50),
	`issue_date` date NOT NULL,
	`status` varchar(30) DEFAULT 'pending',
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `goods_issue_notes_id` PRIMARY KEY(`id`),
	CONSTRAINT `goods_issue_notes_gin_number_unique` UNIQUE(`gin_number`)
);
--> statement-breakpoint
CREATE TABLE `goods_receipt_note_items` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`goods_receipt_note_id` bigint NOT NULL,
	`material_id` bigint NOT NULL,
	`quantity` decimal(15,2) NOT NULL,
	`unit_price` decimal(15,2) NOT NULL DEFAULT '0',
	`unit_id` bigint NOT NULL,
	`lot_number` varchar(100),
	`location_id` bigint NOT NULL,
	`remark` text,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `goods_receipt_note_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `goods_receipt_notes` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`grn_number` varchar(50) NOT NULL,
	`po_id` bigint NOT NULL,
	`warehouse_id` bigint NOT NULL,
	`receipt_date` date NOT NULL,
	`status` varchar(30) DEFAULT 'pending',
	`notes` text,
	`received_by` bigint NOT NULL,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `goods_receipt_notes_id` PRIMARY KEY(`id`),
	CONSTRAINT `goods_receipt_notes_grn_number_unique` UNIQUE(`grn_number`)
);
--> statement-breakpoint
CREATE TABLE `inventory_adjustments` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`adjustment_number` varchar(50) NOT NULL,
	`warehouse_id` bigint NOT NULL,
	`adjust_date` date NOT NULL,
	`status` varchar(30) DEFAULT 'pending',
	`reason` text,
	`notes` text,
	`user_id` bigint NOT NULL,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `inventory_adjustments_id` PRIMARY KEY(`id`),
	CONSTRAINT `inventory_adjustments_adjustment_number_unique` UNIQUE(`adjustment_number`)
);
--> statement-breakpoint
CREATE TABLE `inventory_stock` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`material_id` bigint NOT NULL,
	`warehouse_id` bigint NOT NULL,
	`location_id` bigint NOT NULL,
	`current_quantity` int DEFAULT 0,
	`lot_number` varchar(100),
	`expiry_date` date,
	`barcode_id` varchar(100),
	`unit_cost` decimal(15,2),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `inventory_stock_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `inventory_transactions` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`stock_id` bigint NOT NULL,
	`material_id` bigint NOT NULL,
	`warehouse_id` bigint,
	`transaction_type` varchar(20) NOT NULL,
	`quantity` int NOT NULL,
	`cost_at_time` decimal(15,2),
	`reference_type` varchar(50),
	`reference_id` bigint,
	`reference_number` varchar(100),
	`user_id` bigint NOT NULL,
	`transaction_datetime` datetime NOT NULL,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `inventory_transactions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `job_attachments` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`job_id` bigint NOT NULL,
	`file_name` varchar(255) NOT NULL,
	`file_path` varchar(500) NOT NULL,
	`file_type` varchar(100),
	`file_size` bigint,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `job_attachments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `journal_entries` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`date` date NOT NULL,
	`reference_number` varchar(100),
	`description` varchar(255),
	`total_amount` decimal(15,2) DEFAULT '0',
	`status` varchar(20) DEFAULT 'draft',
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `journal_entries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `journal_entry_lines` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`journal_entry_id` bigint NOT NULL,
	`account_id` bigint NOT NULL,
	`debit` decimal(15,2) DEFAULT '0',
	`credit` decimal(15,2) DEFAULT '0',
	`description` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `journal_entry_lines_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `locations` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`warehouse_id` bigint NOT NULL,
	`name` varchar(255) NOT NULL,
	`code` varchar(50),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` timestamp,
	CONSTRAINT `locations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `material_requisitions` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`job_id` bigint,
	`requester_id` bigint NOT NULL,
	`warehouse_id` bigint NOT NULL,
	`mrf_number` varchar(50),
	`status` varchar(30) NOT NULL DEFAULT 'pending',
	`type` varchar(30) DEFAULT 'withdrawal',
	`branch_id` bigint,
	`destination_location` varchar(255),
	`reference_number` varchar(100),
	`reference_date` date,
	`debit_account_code` varchar(50) DEFAULT '6025',
	`credit_account_code` varchar(50) DEFAULT '1312',
	`notes` text,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `material_requisitions_id` PRIMARY KEY(`id`),
	CONSTRAINT `material_requisitions_mrf_number_unique` UNIQUE(`mrf_number`)
);
--> statement-breakpoint
CREATE TABLE `materials` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`category_id` bigint NOT NULL,
	`unit_id` bigint NOT NULL,
	`name_la` varchar(255) NOT NULL,
	`name_en` varchar(255),
	`barcode` varchar(100),
	`avg_cost` decimal(15,2) DEFAULT '0',
	`reorder_point` int DEFAULT 0,
	`requires_lot_number` boolean DEFAULT false,
	`costing_method` varchar(30) DEFAULT 'weighted_average',
	`track_expiry_date` boolean DEFAULT false,
	`image` text,
	`expiry_date` date,
	`deleted_at` timestamp,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `materials_id` PRIMARY KEY(`id`),
	CONSTRAINT `materials_barcode_unique` UNIQUE(`barcode`)
);
--> statement-breakpoint
CREATE TABLE `mr_items` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`mr_id` bigint NOT NULL,
	`material_id` bigint NOT NULL,
	`requested_qty` int NOT NULL,
	`remark` text,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `mr_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `project_jobs` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`job_number` varchar(50) NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`start_date` date,
	`end_date` date,
	`status` varchar(30) DEFAULT 'active',
	`expense_account_id` bigint,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` timestamp,
	CONSTRAINT `project_jobs_id` PRIMARY KEY(`id`),
	CONSTRAINT `project_jobs_job_number_unique` UNIQUE(`job_number`)
);
--> statement-breakpoint
CREATE TABLE `purchase_order_items` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`purchase_order_id` bigint NOT NULL,
	`material_id` bigint NOT NULL,
	`quantity` int NOT NULL,
	`unit_price` decimal(15,2) NOT NULL,
	`sub_total` decimal(15,2) NOT NULL,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `purchase_order_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `purchase_orders` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`po_number` varchar(50) NOT NULL,
	`supplier_id` bigint NOT NULL,
	`warehouse_id` bigint NOT NULL,
	`user_id` bigint,
	`order_date` date NOT NULL,
	`status` varchar(30) DEFAULT 'pending',
	`total_amount` decimal(15,2) DEFAULT '0',
	`debit_account_id` bigint,
	`credit_account_id` bigint,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `purchase_orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `purchase_orders_po_number_unique` UNIQUE(`po_number`)
);
--> statement-breakpoint
CREATE TABLE `roles` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`permissions` json,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` timestamp,
	CONSTRAINT `roles_id` PRIMARY KEY(`id`),
	CONSTRAINT `roles_name_unique` UNIQUE(`name`)
);
--> statement-breakpoint
CREATE TABLE `sales_order_items` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`sales_order_id` bigint NOT NULL,
	`material_id` bigint NOT NULL,
	`quantity` int NOT NULL,
	`unit_price` decimal(15,2) NOT NULL,
	`sub_total` decimal(15,2) NOT NULL,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sales_order_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sales_orders` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`order_number` varchar(50) NOT NULL,
	`customer_id` bigint NOT NULL,
	`warehouse_id` bigint,
	`order_date` date NOT NULL,
	`status` varchar(30) DEFAULT 'pending',
	`total_amount` decimal(15,2) DEFAULT '0',
	`notes` text,
	`user_id` bigint,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sales_orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `sales_orders_order_number_unique` UNIQUE(`order_number`)
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`key` varchar(100) NOT NULL,
	`value` text,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `settings_key_unique` UNIQUE(`key`)
);
--> statement-breakpoint
CREATE TABLE `suppliers` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`contact_person` varchar(100),
	`phone` varchar(50),
	`email` varchar(100),
	`address` text,
	`is_internal` boolean DEFAULT false,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` timestamp,
	CONSTRAINT `suppliers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `units` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`abbreviation` varchar(20),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` timestamp,
	CONSTRAINT `units_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`first_name` varchar(100) NOT NULL,
	`last_name` varchar(100),
	`username` varchar(50) NOT NULL,
	`gender` varchar(20) NOT NULL,
	`profile_image` varchar(255),
	`phone_number` varchar(20) NOT NULL,
	`email` varchar(100) NOT NULL,
	`role_id` bigint NOT NULL,
	`warehouse_id` bigint,
	`status` varchar(20) DEFAULT 'active',
	`email_verified_at` timestamp,
	`password` varchar(255) NOT NULL,
	`remember_token` varchar(100),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` timestamp,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_username_unique` UNIQUE(`username`),
	CONSTRAINT `users_phone_number_unique` UNIQUE(`phone_number`),
	CONSTRAINT `users_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `warehouses` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`code` varchar(50),
	`location` varchar(255),
	`is_active` boolean DEFAULT true,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` timestamp,
	CONSTRAINT `warehouses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `adjustment_items` ADD CONSTRAINT `adjustment_items_adjustment_id_inventory_adjustments_id_fk` FOREIGN KEY (`adjustment_id`) REFERENCES `inventory_adjustments`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `adjustment_items` ADD CONSTRAINT `adjustment_items_stock_id_inventory_stock_id_fk` FOREIGN KEY (`stock_id`) REFERENCES `inventory_stock`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `adjustment_items` ADD CONSTRAINT `adjustment_items_material_id_materials_id_fk` FOREIGN KEY (`material_id`) REFERENCES `materials`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `adjustment_items` ADD CONSTRAINT `adjustment_items_location_id_locations_id_fk` FOREIGN KEY (`location_id`) REFERENCES `locations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `categories` ADD CONSTRAINT `categories_account_id_accounts_id_fk` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cycle_count_attachments` ADD CONSTRAINT `cycle_count_attachments_cycle_count_id_cycle_counts_id_fk` FOREIGN KEY (`cycle_count_id`) REFERENCES `cycle_counts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cycle_count_items` ADD CONSTRAINT `cycle_count_items_cycle_count_id_cycle_counts_id_fk` FOREIGN KEY (`cycle_count_id`) REFERENCES `cycle_counts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cycle_count_items` ADD CONSTRAINT `cycle_count_items_stock_id_inventory_stock_id_fk` FOREIGN KEY (`stock_id`) REFERENCES `inventory_stock`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cycle_count_items` ADD CONSTRAINT `cycle_count_items_material_id_materials_id_fk` FOREIGN KEY (`material_id`) REFERENCES `materials`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cycle_count_items` ADD CONSTRAINT `cycle_count_items_location_id_locations_id_fk` FOREIGN KEY (`location_id`) REFERENCES `locations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cycle_counts` ADD CONSTRAINT `cycle_counts_warehouse_id_warehouses_id_fk` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cycle_counts` ADD CONSTRAINT `cycle_counts_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `goods_issue_note_items` ADD CONSTRAINT `goods_issue_note_items_gin_id_goods_issue_notes_id_fk` FOREIGN KEY (`gin_id`) REFERENCES `goods_issue_notes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `goods_issue_note_items` ADD CONSTRAINT `goods_issue_note_items_material_id_materials_id_fk` FOREIGN KEY (`material_id`) REFERENCES `materials`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `goods_issue_note_items` ADD CONSTRAINT `goods_issue_note_items_location_id_locations_id_fk` FOREIGN KEY (`location_id`) REFERENCES `locations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `goods_issue_notes` ADD CONSTRAINT `goods_issue_notes_mr_id_material_requisitions_id_fk` FOREIGN KEY (`mr_id`) REFERENCES `material_requisitions`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `goods_issue_notes` ADD CONSTRAINT `goods_issue_notes_issued_by_id_users_id_fk` FOREIGN KEY (`issued_by_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `goods_issue_notes` ADD CONSTRAINT `goods_issue_notes_warehouse_id_warehouses_id_fk` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `goods_receipt_note_items` ADD CONSTRAINT `goods_receipt_note_items_material_id_materials_id_fk` FOREIGN KEY (`material_id`) REFERENCES `materials`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `goods_receipt_note_items` ADD CONSTRAINT `goods_receipt_note_items_unit_id_units_id_fk` FOREIGN KEY (`unit_id`) REFERENCES `units`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `goods_receipt_note_items` ADD CONSTRAINT `goods_receipt_note_items_location_id_locations_id_fk` FOREIGN KEY (`location_id`) REFERENCES `locations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `goods_receipt_note_items` ADD CONSTRAINT `grn_items_grn_fk` FOREIGN KEY (`goods_receipt_note_id`) REFERENCES `goods_receipt_notes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `goods_receipt_notes` ADD CONSTRAINT `goods_receipt_notes_po_id_purchase_orders_id_fk` FOREIGN KEY (`po_id`) REFERENCES `purchase_orders`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `goods_receipt_notes` ADD CONSTRAINT `goods_receipt_notes_warehouse_id_warehouses_id_fk` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `goods_receipt_notes` ADD CONSTRAINT `goods_receipt_notes_received_by_users_id_fk` FOREIGN KEY (`received_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inventory_adjustments` ADD CONSTRAINT `inventory_adjustments_warehouse_id_warehouses_id_fk` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inventory_adjustments` ADD CONSTRAINT `inventory_adjustments_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inventory_stock` ADD CONSTRAINT `inventory_stock_material_id_materials_id_fk` FOREIGN KEY (`material_id`) REFERENCES `materials`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inventory_stock` ADD CONSTRAINT `inventory_stock_warehouse_id_warehouses_id_fk` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inventory_stock` ADD CONSTRAINT `inventory_stock_location_id_locations_id_fk` FOREIGN KEY (`location_id`) REFERENCES `locations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inventory_transactions` ADD CONSTRAINT `inventory_transactions_stock_id_inventory_stock_id_fk` FOREIGN KEY (`stock_id`) REFERENCES `inventory_stock`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inventory_transactions` ADD CONSTRAINT `inventory_transactions_material_id_materials_id_fk` FOREIGN KEY (`material_id`) REFERENCES `materials`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inventory_transactions` ADD CONSTRAINT `inventory_transactions_warehouse_id_warehouses_id_fk` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inventory_transactions` ADD CONSTRAINT `inventory_transactions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `job_attachments` ADD CONSTRAINT `job_attachments_job_id_project_jobs_id_fk` FOREIGN KEY (`job_id`) REFERENCES `project_jobs`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `journal_entry_lines` ADD CONSTRAINT `journal_entry_lines_journal_entry_id_journal_entries_id_fk` FOREIGN KEY (`journal_entry_id`) REFERENCES `journal_entries`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `journal_entry_lines` ADD CONSTRAINT `journal_entry_lines_account_id_accounts_id_fk` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `locations` ADD CONSTRAINT `locations_warehouse_id_warehouses_id_fk` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `material_requisitions` ADD CONSTRAINT `material_requisitions_job_id_project_jobs_id_fk` FOREIGN KEY (`job_id`) REFERENCES `project_jobs`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `material_requisitions` ADD CONSTRAINT `material_requisitions_requester_id_users_id_fk` FOREIGN KEY (`requester_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `material_requisitions` ADD CONSTRAINT `material_requisitions_warehouse_id_warehouses_id_fk` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `material_requisitions` ADD CONSTRAINT `material_requisitions_branch_id_branches_id_fk` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `materials` ADD CONSTRAINT `materials_category_id_categories_id_fk` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `materials` ADD CONSTRAINT `materials_unit_id_units_id_fk` FOREIGN KEY (`unit_id`) REFERENCES `units`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `mr_items` ADD CONSTRAINT `mr_items_mr_id_material_requisitions_id_fk` FOREIGN KEY (`mr_id`) REFERENCES `material_requisitions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `mr_items` ADD CONSTRAINT `mr_items_material_id_materials_id_fk` FOREIGN KEY (`material_id`) REFERENCES `materials`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `project_jobs` ADD CONSTRAINT `project_jobs_expense_account_id_accounts_id_fk` FOREIGN KEY (`expense_account_id`) REFERENCES `accounts`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `purchase_order_items` ADD CONSTRAINT `purchase_order_items_purchase_order_id_purchase_orders_id_fk` FOREIGN KEY (`purchase_order_id`) REFERENCES `purchase_orders`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `purchase_order_items` ADD CONSTRAINT `purchase_order_items_material_id_materials_id_fk` FOREIGN KEY (`material_id`) REFERENCES `materials`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `purchase_orders` ADD CONSTRAINT `purchase_orders_supplier_id_suppliers_id_fk` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `purchase_orders` ADD CONSTRAINT `purchase_orders_warehouse_id_warehouses_id_fk` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `purchase_orders` ADD CONSTRAINT `purchase_orders_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `purchase_orders` ADD CONSTRAINT `purchase_orders_debit_account_id_accounts_id_fk` FOREIGN KEY (`debit_account_id`) REFERENCES `accounts`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `purchase_orders` ADD CONSTRAINT `purchase_orders_credit_account_id_accounts_id_fk` FOREIGN KEY (`credit_account_id`) REFERENCES `accounts`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sales_order_items` ADD CONSTRAINT `sales_order_items_sales_order_id_sales_orders_id_fk` FOREIGN KEY (`sales_order_id`) REFERENCES `sales_orders`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sales_order_items` ADD CONSTRAINT `sales_order_items_material_id_materials_id_fk` FOREIGN KEY (`material_id`) REFERENCES `materials`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sales_orders` ADD CONSTRAINT `sales_orders_customer_id_customers_id_fk` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sales_orders` ADD CONSTRAINT `sales_orders_warehouse_id_warehouses_id_fk` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sales_orders` ADD CONSTRAINT `sales_orders_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `users` ADD CONSTRAINT `users_role_id_roles_id_fk` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `users` ADD CONSTRAINT `users_warehouse_id_warehouses_id_fk` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE no action ON UPDATE no action;