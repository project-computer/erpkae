-- 003: money moves from whole baht to satang (1 baht = 100 satang), the smallest unit.
-- Columns are renamed so no query can silently mix the two units. Every existing row was entered
-- in whole baht, so it is multiplied by 100. SQLite INTEGER is 64-bit: up to ~92 trillion baht.

ALTER TABLE tasks RENAME COLUMN budget TO budget_satang;
ALTER TABLE tasks RENAME COLUMN actual_cost TO actual_cost_satang;
ALTER TABLE inventory_items RENAME COLUMN unit_price TO unit_price_satang;
ALTER TABLE requisitions RENAME COLUMN snapshot_price TO snapshot_price_satang;
ALTER TABLE requisitions RENAME COLUMN total_cost TO total_cost_satang;

UPDATE tasks
   SET budget_satang = budget_satang * 100,
       actual_cost_satang = actual_cost_satang * 100;

UPDATE inventory_items
   SET unit_price_satang = unit_price_satang * 100;

UPDATE requisitions
   SET snapshot_price_satang = snapshot_price_satang * 100,
       total_cost_satang = total_cost_satang * 100;
