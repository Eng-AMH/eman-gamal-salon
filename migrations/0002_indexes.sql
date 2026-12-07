-- 0002 indexes (idempotent). Runs after 0001, which already contains every column.
CREATE INDEX IF NOT EXISTS ib ON bookings(branch_id,date);
CREATE INDEX IF NOT EXISTS ix_bk_bs ON bookings(branch_id,status);
CREATE INDEX IF NOT EXISTS ix_bk_sc ON bookings(status,created);
CREATE INDEX IF NOT EXISTS ix_bk_ph ON bookings(phone);
CREATE INDEX IF NOT EXISTS ix_bk_day ON bookings(date);
CREATE INDEX IF NOT EXISTS ix_bk_slot ON bookings(branch_id,date,station,start_min);
CREATE INDEX IF NOT EXISTS ix_ord_c ON orders(created);
CREATE INDEX IF NOT EXISTS ix_ord_day ON orders(branch_id,day);
CREATE UNIQUE INDEX IF NOT EXISTS ux_bk_ref ON bookings(ref);
CREATE UNIQUE INDEX IF NOT EXISTS ux_bk_cref ON bookings(client_ref);
CREATE UNIQUE INDEX IF NOT EXISTS ux_ord_cref ON orders(client_ref);
