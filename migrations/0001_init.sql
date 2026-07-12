-- Migration 0001: Sourdodo MVP initial schema (Cloudflare D1 / SQLite)
-- Authoritative schema per specs/001-sourdodo-mvp/data-model.md.
-- One shared household dataset; no per-user partitioning.
-- Timestamps are ISO-8601 UTC strings; weights are grams (REAL);
-- intervals/durations are minutes (INTEGER). PKs are text UUIDs from the API.

PRAGMA foreign_keys = ON;

CREATE TABLE starters (
  id                        TEXT PRIMARY KEY,
  name                      TEXT NOT NULL,
  flour_type                TEXT NOT NULL,
  created_at                TEXT NOT NULL,
  feeding_interval_minutes  INTEGER NOT NULL DEFAULT 1440,
  notes                     TEXT,
  updated_at                TEXT NOT NULL,
  CHECK (length(name) > 0),
  CHECK (length(flour_type) > 0),
  CHECK (feeding_interval_minutes > 0)
);

CREATE TABLE feedings (
  id           TEXT PRIMARY KEY,
  starter_id   TEXT NOT NULL REFERENCES starters(id) ON DELETE CASCADE,
  fed_at       TEXT NOT NULL,
  flour_grams  REAL NOT NULL,
  water_grams  REAL NOT NULL,
  notes        TEXT,
  created_at   TEXT NOT NULL,
  CHECK (flour_grams >= 0),
  CHECK (water_grams >= 0)
);
CREATE INDEX idx_feedings_starter_fedat ON feedings(starter_id, fed_at);

CREATE TABLE recipes (
  id                        TEXT PRIMARY KEY,
  name                      TEXT NOT NULL,
  description               TEXT,
  levain_hydration_percent  REAL NOT NULL DEFAULT 100,
  created_at                TEXT NOT NULL,
  updated_at                TEXT NOT NULL,
  CHECK (length(name) > 0),
  CHECK (levain_hydration_percent >= 0)
);

CREATE TABLE recipe_ingredients (
  id             TEXT PRIMARY KEY,
  recipe_id      TEXT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  kind           TEXT NOT NULL CHECK (kind IN ('flour','water','salt','levain','other')),
  baker_percent  REAL NOT NULL,
  sort_order     INTEGER NOT NULL DEFAULT 0,
  CHECK (length(name) > 0),
  CHECK (baker_percent >= 0)
);
CREATE INDEX idx_recipe_ingredients_recipe ON recipe_ingredients(recipe_id, sort_order);

CREATE TABLE bakes (
  id          TEXT PRIMARY KEY,
  bake_date   TEXT NOT NULL,
  recipe_id   TEXT REFERENCES recipes(id) ON DELETE SET NULL,
  starter_id  TEXT REFERENCES starters(id) ON DELETE SET NULL,
  rating      INTEGER CHECK (rating IS NULL OR (rating BETWEEN 1 AND 5)),
  notes       TEXT,
  crumb       TEXT,
  crust       TEXT,
  rise        TEXT,
  created_at  TEXT NOT NULL
);
CREATE INDEX idx_bakes_date ON bakes(bake_date);

CREATE TABLE schedules (
  id              TEXT PRIMARY KEY,
  name            TEXT,
  target_bake_at  TEXT NOT NULL,
  recipe_id       TEXT REFERENCES recipes(id) ON DELETE SET NULL,
  created_at      TEXT NOT NULL
);

CREATE TABLE schedule_steps (
  id                TEXT PRIMARY KEY,
  schedule_id       TEXT NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
  name              TEXT NOT NULL,
  duration_minutes  INTEGER NOT NULL,
  sort_order        INTEGER NOT NULL,
  CHECK (length(name) > 0),
  CHECK (duration_minutes >= 0),
  UNIQUE (schedule_id, sort_order)
);
CREATE INDEX idx_schedule_steps_schedule ON schedule_steps(schedule_id, sort_order);
