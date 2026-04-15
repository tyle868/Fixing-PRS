-- MySQL baseline: full schema (replaces legacy SQLite + partial migrations).
-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `username` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `password` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PREntry` (
    `id` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `activity` VARCHAR(191) NULL,
    `amount` DOUBLE NOT NULL,
    `endUser` VARCHAR(191) NOT NULL,
    `purchaseOrderNo` VARCHAR(191) NULL,
    `purchaseRequestNo` VARCHAR(191) NULL,
    `remarks` VARCHAR(191) NULL,
    `prNo` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL,
    `month` INTEGER NOT NULL,
    `year` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `PREntry_endUser_idx`(`endUser`),
    INDEX `PREntry_month_year_idx`(`month`, `year`),
    INDEX `PREntry_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `POEntry` (
    `id` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NOT NULL,
    `activity` VARCHAR(191) NOT NULL,
    `amount` DOUBLE NOT NULL,
    `endUser` VARCHAR(191) NOT NULL,
    `purchaseRequestNo` VARCHAR(191) NULL,
    `poNo` VARCHAR(191) NULL,
    `month` INTEGER NOT NULL,
    `year` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `POEntry_endUser_idx`(`endUser`),
    INDEX `POEntry_month_year_idx`(`month`, `year`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OfficeBudget` (
    `office` VARCHAR(191) NOT NULL,
    `budget` DOUBLE NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`office`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MonthlyPurchaseLimit` (
    `year` INTEGER NOT NULL,
    `month` INTEGER NOT NULL,
    `prLimit` DOUBLE NOT NULL,
    `poLimit` DOUBLE NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`year`, `month`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
