-- 0005 (v5.13) staff needed per service, walk-in reserve per branch, several staff per invoice.
-- The worker applies these at boot (duplicate-column errors are ignored); run by hand only if you manage D1 manually.
ALTER TABLE services ADD COLUMN staff_need int DEFAULT 1;
ALTER TABLE bookings ADD COLUMN staff_need int DEFAULT 1;
ALTER TABLE branches ADD COLUMN walkin_staff int DEFAULT 0;
CREATE TABLE IF NOT EXISTS order_staff(order_id int NOT NULL,staff_id int NOT NULL,PRIMARY KEY(order_id,staff_id));
CREATE INDEX IF NOT EXISTS ix_os_staff ON order_staff(staff_id);
INSERT OR IGNORE INTO order_staff(order_id,staff_id) SELECT id,staff_id FROM orders WHERE staff_id IS NOT NULL;
-- staff.comm is no longer used (commission removed); the column stays harmlessly.
