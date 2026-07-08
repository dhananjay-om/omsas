-- Phase 12: Add payment_method to orders + confirmed order status

-- Add confirmed to the order_status enum (must happen before column add)
ALTER TYPE "order_status" ADD VALUE IF NOT EXISTS 'confirmed' BEFORE 'authorized';

-- Add payment_method column to orders
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "payment_method" VARCHAR(40) NOT NULL DEFAULT 'cod';
