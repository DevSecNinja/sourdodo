-- Sourdodo DEMO seed data (idempotent-friendly).
-- Run with: npm run d1:seed  (wrangler d1 execute sourdodo --local --file=./scripts/seed.sql)
--
-- Timestamps use strftime(... 'now' ...) so the demo is always relative to when
-- you seed: one starter is deliberately OVERDUE, one recently fed, and the
-- sample schedule targets a near-future bake time. Output is ISO-8601 UTC
-- (matching the app's format) via the trailing 'Z'.

-- Clear existing data (children first for FK safety).
DELETE FROM schedule_steps;
DELETE FROM schedules;
DELETE FROM recipe_ingredients;
DELETE FROM bakes;
DELETE FROM feedings;
DELETE FROM recipes;
DELETE FROM starters;

-- ---------------------------------------------------------------------------
-- Starters
-- ---------------------------------------------------------------------------
-- Doughston: 24h interval, last fed 30h ago => OVERDUE (shows the due badge).
INSERT INTO starters (id, name, flour_type, created_at, feeding_interval_minutes, notes, method_id, updated_at)
VALUES (
  '11111111-1111-4111-8111-111111111111',
  'Doughston',
  'Rye',
  strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-45 days'),
  1440,
  'Our rye workhorse. Lively and a little sour.',
  'rye-sour',
  strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-30 hours')
);

-- Wheatley: 12h interval, last fed 3h ago => not due yet.
INSERT INTO starters (id, name, flour_type, created_at, feeding_interval_minutes, notes, method_id, updated_at)
VALUES (
  '22222222-2222-4222-8222-222222222222',
  'Wheatley',
  'AP wheat',
  strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-12 days'),
  720,
  'Fast and mild. Great for sandwich loaves.',
  'forkish',
  strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-3 hours')
);

-- ---------------------------------------------------------------------------
-- Feedings (several per starter; latest determines "due")
-- ---------------------------------------------------------------------------
INSERT INTO feedings (id, starter_id, fed_at, flour_grams, water_grams, notes, fed_by, created_at) VALUES
  ('aaaaaaa1-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111',
    strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-6 days'), 50, 50, 'Doubled in 5h.', 'JP', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-6 days')),
  ('aaaaaaa1-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111',
    strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-3 days'), 50, 50, 'Nice dome.', 'Ly', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-3 days')),
  ('aaaaaaa1-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111',
    strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-30 hours'), 60, 60, 'Bubbly and tangy.', 'JP', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-30 hours')),
  ('bbbbbbb2-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222',
    strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-2 days'), 40, 40, NULL, 'Ly', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-2 days')),
  ('bbbbbbb2-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222',
    strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-20 hours'), 40, 40, 'Peaked at 4h.', 'JP', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-20 hours')),
  ('bbbbbbb2-0000-4000-8000-000000000003', '22222222-2222-4222-8222-222222222222',
    strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-3 hours'), 40, 40, 'Fresh feed.', 'Ly', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-3 hours'));

-- ---------------------------------------------------------------------------
-- Recipes + ingredients (baker's percentages; flour sums to 100)
-- ---------------------------------------------------------------------------
INSERT INTO recipes (id, name, description, levain_hydration_percent, created_at, updated_at) VALUES
  ('33333333-3333-4333-8333-333333333333', 'Everyday Sourdough',
    'A dependable 72% hydration country loaf.', 100,
    strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-20 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-20 days')),
  ('44444444-4444-4444-8444-444444444444', 'Seeded Whole Wheat',
    'Hearty 78% hydration with a seed soaker.', 100,
    strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-15 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-15 days'));

INSERT INTO recipe_ingredients (id, recipe_id, name, kind, baker_percent, sort_order) VALUES
  ('c0000001-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333', 'Bread flour', 'flour', 100, 0),
  ('c0000001-0000-4000-8000-000000000002', '33333333-3333-4333-8333-333333333333', 'Water', 'water', 72, 1),
  ('c0000001-0000-4000-8000-000000000003', '33333333-3333-4333-8333-333333333333', 'Salt', 'salt', 2, 2),
  ('c0000001-0000-4000-8000-000000000004', '33333333-3333-4333-8333-333333333333', 'Levain', 'levain', 20, 3),
  ('c0000002-0000-4000-8000-000000000001', '44444444-4444-4444-8444-444444444444', 'Bread flour', 'flour', 80, 0),
  ('c0000002-0000-4000-8000-000000000002', '44444444-4444-4444-8444-444444444444', 'Whole wheat', 'flour', 20, 1),
  ('c0000002-0000-4000-8000-000000000003', '44444444-4444-4444-8444-444444444444', 'Water', 'water', 78, 2),
  ('c0000002-0000-4000-8000-000000000004', '44444444-4444-4444-8444-444444444444', 'Salt', 'salt', 2.2, 3),
  ('c0000002-0000-4000-8000-000000000005', '44444444-4444-4444-8444-444444444444', 'Levain', 'levain', 20, 4),
  ('c0000002-0000-4000-8000-000000000006', '44444444-4444-4444-8444-444444444444', 'Mixed seeds', 'other', 8, 5);

-- ---------------------------------------------------------------------------
-- Schedule toward a near-future bake (default 7-step process)
-- ---------------------------------------------------------------------------
INSERT INTO schedules (id, name, target_bake_at, recipe_id, created_at)
VALUES (
  '55555555-5555-4555-8555-555555555555',
  'Weekend boule',
  strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '+14 hours'),
  '33333333-3333-4333-8333-333333333333',
  strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-1 hours')
);

INSERT INTO schedule_steps (id, schedule_id, name, duration_minutes, sort_order) VALUES
  ('d0000001-0000-4000-8000-000000000000', '55555555-5555-4555-8555-555555555555', 'Feed', 0, 0),
  ('d0000001-0000-4000-8000-000000000001', '55555555-5555-4555-8555-555555555555', 'Levain ready', 300, 1),
  ('d0000001-0000-4000-8000-000000000002', '55555555-5555-4555-8555-555555555555', 'Mix', 15, 2),
  ('d0000001-0000-4000-8000-000000000003', '55555555-5555-4555-8555-555555555555', 'Bulk', 240, 3),
  ('d0000001-0000-4000-8000-000000000004', '55555555-5555-4555-8555-555555555555', 'Shape', 15, 4),
  ('d0000001-0000-4000-8000-000000000005', '55555555-5555-4555-8555-555555555555', 'Proof', 120, 5),
  ('d0000001-0000-4000-8000-000000000006', '55555555-5555-4555-8555-555555555555', 'Bake', 45, 6);

-- ---------------------------------------------------------------------------
-- Past bakes (logbook)
-- ---------------------------------------------------------------------------
INSERT INTO bakes (id, bake_date, recipe_id, starter_id, rating, notes, crumb, crust, rise, baked_by, created_at) VALUES
  ('66666666-6666-4666-8666-666666666666',
    strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-7 days'),
    '33333333-3333-4333-8333-333333333333', '11111111-1111-4111-8111-111111111111',
    4, 'Great oven spring, a touch under-proofed.', 'Open and even', 'Deep mahogany', 'Good', 'JP',
    strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-7 days')),
  ('77777777-7777-4777-8777-777777777777',
    strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-14 days'),
    '44444444-4444-4444-8444-444444444444', '22222222-2222-4222-8222-222222222222',
    5, 'Best whole-wheat yet. Nutty and moist.', 'Tight but soft', 'Crisp', 'Excellent', 'Ly',
    strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-14 days'));
