-- 0004 (v5.12) staff belong to a branch; invoices can be linked to a booking.
-- Run once on an existing database (the worker also applies these at boot, errors for "duplicate column" are ignored).
ALTER TABLE staff ADD COLUMN branch_id int;
ALTER TABLE orders ADD COLUMN booking_id int;
CREATE UNIQUE INDEX IF NOT EXISTS ux_ord_bk ON orders(booking_id) WHERE booking_id IS NOT NULL AND status='paid';
-- AFTER this: open /admin > Staff (الخبيرات) and assign EVERY existing staff member to a branch.
-- Until a branch has at least one active staff member, online/manual booking for it is closed.
