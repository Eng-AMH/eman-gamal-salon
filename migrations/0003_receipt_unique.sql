-- 0003 receipt numbers are unique per branch (worker now allocates max+1 inside the INSERT).
-- FAILS if two orders in one branch already share a receipt_no: check first with
--   SELECT branch_id,receipt_no,count(*) FROM orders GROUP BY 1,2 HAVING count(*)>1;
CREATE UNIQUE INDEX IF NOT EXISTS ux_ord_rcpt ON orders(branch_id,receipt_no);
