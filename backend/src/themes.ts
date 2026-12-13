import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { S3Client } from '@aws-sdk/client-s3';
import { GameError, Theme } from './engine/types.js';

export const s3 = new S3Client({});

function themesDir(): string {
  const candidates = [
    process.env.THEMES_DIR,
    process.env.LAMBDA_TASK_ROOT && join(process.env.LAMBDA_TASK_ROOT, 'themes'),
    join(process.cwd(), 'themes'),
  ].filter(Boolean) as string[];
  const found = candidates.find((d) => existsSync(d));
  if (!found) throw new Error('themes directory not found');
  return found;
}

let builtIn: Map<string, Theme> | null = null;
export function builtInThemes(): Map<string, Theme> {
  if (builtIn) return builtIn;
  const dir = themesDir();
  const map = new Map<string, Theme>();
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    if (!name.isDirectory()) continue;
    const file = join(dir, name.name, 'theme.json');
    if (!existsSync(file)) continue;
    const t = JSON.parse(readFileSync(file, 'utf8')) as Theme;
    validateTheme(t);
    map.set(t.id, t);
  }
  builtIn = map;
  return map;
}

export function validateTheme(t: Theme) {
  if (!t.id || !/^[a-z0-9-]{3,40}$/.test(t.id)) throw new Error(`invalid theme id ${t.id}`);
  if (!Array.isArray(t.cards) || t.cards.length < 16) throw new Error(`theme ${t.id} needs >= 16 cards`);
  const ids = new Set(t.cards.map((c) => c.id));
  if (ids.size !== t.cards.length) throw new Error(`theme ${t.id} has duplicate card ids`);
  for (const l of t.levels) {
    for (const id of l.cardIds) if (!ids.has(id)) throw new Error(`theme ${t.id} level ${l.id} references unknown card ${id}`);
    if (l.cardIds.length < 16) throw new Error(`theme ${t.id} level ${l.id} needs >= 16 cards to deal a 4x4 board`);
  }
  if (t.roomNames !== undefined && (!Array.isArray(t.roomNames) || t.roomNames.some((n) => typeof n !== 'string' || !n.trim() || n.length > 30))) {
    throw new Error(`theme ${t.id} roomNames must be non-empty strings of at most 30 characters`);
  }
  for (const c of t.cards) {
    if (c.desc !== undefined && (typeof c.desc !== 'string' || !c.desc.trim() || c.desc.length > 160)) throw new Error(`theme ${t.id} card ${c.id} desc must be a non-empty string of at most 160 characters`);
  }
  for (const q of t.trivia ?? []) {
    if (!q.q || !Array.isArray(q.opts) || q.opts.length < 2 || !(q.correct >= 0 && q.correct < q.opts.length)) throw new Error(`theme ${t.id} has an invalid trivia question`);
  }
}

/** Themes are files in the repo (themes/<id>/theme.json). New ones are made with `npm run generate:theme`. */
export async function loadTheme(id: string): Promise<Theme> {
  const b = builtInThemes().get(id);
  if (b) return b;
  throw new GameError('no-theme', 'Temática no encontrada.', 404);
}
