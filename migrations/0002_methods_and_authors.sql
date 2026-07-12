-- Migration 0002: starter method reference + entry attribution (who did it).
-- Adds optional columns; existing rows keep NULL. SQLite ALTER TABLE ADD COLUMN
-- is safe and non-destructive.

ALTER TABLE starters ADD COLUMN method_id TEXT;
ALTER TABLE feedings ADD COLUMN fed_by TEXT;
ALTER TABLE bakes ADD COLUMN baked_by TEXT;
