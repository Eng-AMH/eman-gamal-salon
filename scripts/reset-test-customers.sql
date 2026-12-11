-- DATA-LOSING: deletes ALL bookings and customer notes/blocks. Needs Head approval. Backup first (scripts/backup.sh).
-- Use only if every booking in the database is test data. Invoices (orders) and revenue are NOT touched.
-- Not a migration; never runs automatically.
DELETE FROM bookings;
DELETE FROM cust;
