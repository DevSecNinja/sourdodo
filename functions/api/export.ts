// GET /api/export?format=json|csv — full dataset export (FR-025, Principle IV).
//   json (default): one document with every entity.
//   csv: a zip archive with one CSV per table (application/zip).

import type { Env } from './_lib';
import { json, error } from './_lib';
import type {
  StarterRow,
  FeedingRow,
  RecipeRow,
  RecipeIngredientRow,
  BakeRow,
  ScheduleRow,
  ScheduleStepRow,
  ExportBundle,
} from '../../src/core/types';
import {
  mapStarter,
  mapFeeding,
  mapRecipeIngredient,
  mapBake,
  mapScheduleStep,
} from './_lib';

async function fetchAll(env: Env) {
  const [starters, feedings, recipes, ingredients, bakes, schedules, steps] = await Promise.all([
    env.DB.prepare('SELECT * FROM starters ORDER BY created_at').all<StarterRow>(),
    env.DB.prepare('SELECT * FROM feedings ORDER BY fed_at').all<FeedingRow>(),
    env.DB.prepare('SELECT * FROM recipes ORDER BY created_at').all<RecipeRow>(),
    env.DB.prepare('SELECT * FROM recipe_ingredients ORDER BY recipe_id, sort_order').all<RecipeIngredientRow>(),
    env.DB.prepare('SELECT * FROM bakes ORDER BY bake_date').all<BakeRow>(),
    env.DB.prepare('SELECT * FROM schedules ORDER BY created_at').all<ScheduleRow>(),
    env.DB.prepare('SELECT * FROM schedule_steps ORDER BY schedule_id, sort_order').all<ScheduleStepRow>(),
  ]);
  return {
    starters: starters.results ?? [],
    feedings: feedings.results ?? [],
    recipes: recipes.results ?? [],
    ingredients: ingredients.results ?? [],
    bakes: bakes.results ?? [],
    schedules: schedules.results ?? [],
    steps: steps.results ?? [],
  };
}

function buildBundle(data: Awaited<ReturnType<typeof fetchAll>>): ExportBundle {
  return {
    exportedAt: new Date().toISOString(),
    starters: data.starters.map(mapStarter),
    feedings: data.feedings.map(mapFeeding),
    recipes: data.recipes.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      levainHydrationPercent: r.levain_hydration_percent,
      ingredients: data.ingredients
        .filter((i) => i.recipe_id === r.id)
        .map(mapRecipeIngredient),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    })),
    recipeIngredients: data.ingredients.map((i) => ({
      ...mapRecipeIngredient(i),
      recipeId: i.recipe_id,
    })),
    bakes: data.bakes.map(mapBake),
    schedules: data.schedules.map((s) => ({
      id: s.id,
      name: s.name,
      targetBakeAt: s.target_bake_at,
      recipeId: s.recipe_id,
      createdAt: s.created_at,
    })),
    scheduleSteps: data.steps.map((s) => ({
      ...mapScheduleStep(s),
      scheduleId: s.schedule_id,
    })),
  };
}

// --- CSV helpers ------------------------------------------------------------

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]!);
  const lines = [headers.map(csvCell).join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => csvCell(row[h])).join(','));
  }
  return lines.join('\r\n');
}

// --- Minimal store-only (uncompressed) ZIP writer ---------------------------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]!) & 0xff]! ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

function makeZip(entries: ZipEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  const u16 = (n: number) => new Uint8Array([n & 0xff, (n >>> 8) & 0xff]);
  const u32 = (n: number) =>
    new Uint8Array([n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff]);

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const crc = crc32(entry.data);
    const size = entry.data.length;

    const localHeader = concat([
      u32(0x04034b50), // local file header signature
      u16(20), // version needed
      u16(0), // flags
      u16(0), // compression: store
      u16(0), // mod time
      u16(0), // mod date
      u32(crc),
      u32(size), // compressed size
      u32(size), // uncompressed size
      u16(nameBytes.length),
      u16(0), // extra length
      nameBytes,
    ]);
    chunks.push(localHeader, entry.data);

    const centralHeader = concat([
      u32(0x02014b50), // central dir header signature
      u16(20), // version made by
      u16(20), // version needed
      u16(0), // flags
      u16(0), // compression
      u16(0), // mod time
      u16(0), // mod date
      u32(crc),
      u32(size),
      u32(size),
      u16(nameBytes.length),
      u16(0), // extra length
      u16(0), // comment length
      u16(0), // disk number start
      u16(0), // internal attrs
      u32(0), // external attrs
      u32(offset), // local header offset
      nameBytes,
    ]);
    central.push(centralHeader);
    offset += localHeader.length + entry.data.length;
  }

  const centralBytes = concat(central);
  const end = concat([
    u32(0x06054b50), // end of central dir signature
    u16(0), // disk number
    u16(0), // disk with central dir
    u16(entries.length),
    u16(entries.length),
    u32(centralBytes.length),
    u32(offset),
    u16(0), // comment length
  ]);

  return concat([...chunks, centralBytes, end]);
}

function concat(arrays: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const a of arrays) total += a.length;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const a of arrays) {
    out.set(a, pos);
    pos += a.length;
  }
  return out;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const format = url.searchParams.get('format') ?? 'json';

  const data = await fetchAll(env);

  if (format === 'json') {
    const bundle = buildBundle(data);
    return json(bundle, 200, {
      'content-disposition': 'attachment; filename="sourdodo-export.json"',
    });
  }

  if (format === 'csv') {
    const encoder = new TextEncoder();
    const tables: Record<string, Record<string, unknown>[]> = {
      starters: data.starters as unknown as Record<string, unknown>[],
      feedings: data.feedings as unknown as Record<string, unknown>[],
      recipes: data.recipes as unknown as Record<string, unknown>[],
      recipe_ingredients: data.ingredients as unknown as Record<string, unknown>[],
      bakes: data.bakes as unknown as Record<string, unknown>[],
      schedules: data.schedules as unknown as Record<string, unknown>[],
      schedule_steps: data.steps as unknown as Record<string, unknown>[],
    };
    const entries: ZipEntry[] = Object.entries(tables).map(([name, rows]) => ({
      name: `${name}.csv`,
      data: encoder.encode(toCsv(rows)),
    }));
    const zip = makeZip(entries);
    return new Response(zip as unknown as BodyInit, {
      status: 200,
      headers: {
        'content-type': 'application/zip',
        'content-disposition': 'attachment; filename="sourdodo-export.zip"',
      },
    });
  }

  return error('validation_error', 'format must be "json" or "csv"', 400);
};
