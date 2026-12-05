-- ============================================================
-- Camerata Stradivari — Esquema MySQL
-- Base de datos: camerata
-- Compatible con Prisma (provider = mysql)
-- Importar: mysql -u root -p < schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS `camerata`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `camerata`;

-- ------------------------------------------------------------
-- Usuarios (ADMIN / VENDEDOR / PUERTA)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `User` (
  `id` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `passwordHash` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `role` ENUM('ADMIN', 'VENDEDOR', 'PUERTA') NOT NULL,
  `active` BOOLEAN NOT NULL DEFAULT TRUE,
  `deviceId` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `User_email_key` (`email`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Eventos (incluye plantilla y posición del QR)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `Event` (
  `id` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `description` VARCHAR(191) NULL,
  `eventDate` DATETIME(3) NOT NULL,
  `price` DECIMAL(65, 30) NOT NULL,
  `imageUrl` VARCHAR(191) NULL,
  `capacity` INT NULL,
  `status` ENUM('ACTIVE', 'CANCELLED', 'FINISHED') NOT NULL DEFAULT 'ACTIVE',
  `templateQrX` INT NULL,
  `templateQrY` INT NULL,
  `templateQrSize` INT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Ventas
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `Sale` (
  `id` VARCHAR(191) NOT NULL,
  `eventId` VARCHAR(191) NOT NULL,
  `sellerId` VARCHAR(191) NOT NULL,
  `buyerName` VARCHAR(191) NOT NULL,
  `buyerDni` VARCHAR(191) NULL,
  `buyerEmail` VARCHAR(191) NULL,
  `buyerPhone` VARCHAR(191) NULL,
  `sector` VARCHAR(191) NULL,
  `row` VARCHAR(191) NULL,
  `seat` VARCHAR(191) NULL,
  `quantity` INT NOT NULL DEFAULT 1,
  `transferProofUrl` VARCHAR(191) NULL,
  `status` ENUM('CONFIRMED', 'CANCELLED') NOT NULL DEFAULT 'CONFIRMED',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `Sale_eventId_idx` (`eventId`),
  INDEX `Sale_sellerId_idx` (`sellerId`),
  INDEX `Sale_status_idx` (`status`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Entradas / QR (VALIDO | USADO | ANULADO)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `Ticket` (
  `id` VARCHAR(191) NOT NULL,
  `saleId` VARCHAR(191) NOT NULL,
  `eventId` VARCHAR(191) NOT NULL,
  `code` VARCHAR(191) NOT NULL,
  `signature` VARCHAR(191) NOT NULL,
  `status` ENUM('VALIDO', 'USADO', 'ANULADO') NOT NULL DEFAULT 'VALIDO',
  `usedAt` DATETIME(3) NULL,
  `scannedByUserId` VARCHAR(191) NULL,
  `scannedDeviceId` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `Ticket_code_key` (`code`),
  PRIMARY KEY (`id`),
  INDEX `Ticket_eventId_idx` (`eventId`),
  INDEX `Ticket_saleId_idx` (`saleId`),
  INDEX `Ticket_status_idx` (`status`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Refresh tokens
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `RefreshToken` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `tokenHash` VARCHAR(191) NOT NULL,
  `expiresAt` DATETIME(3) NOT NULL,
  `revokedAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `RefreshToken_tokenHash_key` (`tokenHash`),
  PRIMARY KEY (`id`),
  INDEX `RefreshToken_userId_idx` (`userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Auditoría
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `AuditLog` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NULL,
  `action` VARCHAR(191) NOT NULL,
  `entity` VARCHAR(191) NOT NULL,
  `entityId` VARCHAR(191) NULL,
  `metadata` VARCHAR(191) NULL,
  `ip` VARCHAR(191) NULL,
  `userAgent` VARCHAR(191) NULL,
  `deviceId` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `AuditLog_userId_idx` (`userId`),
  INDEX `AuditLog_createdAt_idx` (`createdAt`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Claves foráneas
-- ------------------------------------------------------------
ALTER TABLE `Sale`
  ADD CONSTRAINT `Sale_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `Event`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `Sale_sellerId_fkey` FOREIGN KEY (`sellerId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `Ticket`
  ADD CONSTRAINT `Ticket_saleId_fkey` FOREIGN KEY (`saleId`) REFERENCES `Sale`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `Ticket_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `Event`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `Ticket_scannedByUserId_fkey` FOREIGN KEY (`scannedByUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `RefreshToken`
  ADD CONSTRAINT `RefreshToken_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `AuditLog`
  ADD CONSTRAINT `AuditLog_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
