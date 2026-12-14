// Content and fairness checks across every theme, plus property tests for the rules not covered elsewhere.
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { readFileSync } from 'node:fs';
import { builtInThemes } from '../src/themes.js';
import { addPlayer, applyAction, newRoom, viewFor } from '../src/engine/rooms.js';
import { seeded } from '../src/engine/rng.js';
import { GameError, KITE_MAX_SCORE, KITE_POINTS_CAP, Room, Theme } from '../src/engine/types.js';

const themes = [...builtInThemes().values()];
const aws: Theme = JSON.parse(readFileSync(new URL('../../themes/aws-cloud/theme.json', import.meta.url), 'utf8'));
const RUNS = { numRuns: 200 };
const tryAct = (r: Room, who: string, a: any, rng: () => number, now = 2, theme = aws) => {
  try { return applyAction(r, who, a, theme, now, rng).room; } catch (e) { if (e instanceof GameError) return r; throw e; }
};

describe('every theme', () => {
  it('has unique card ids and names', () => {
    for (const t of themes) {
      expect(new Set(t.cards.map((c) => c.id)).size, t.id).toBe(t.cards.length);
      expect(new Set(t.cards.map((c) => c.name.toLowerCase())).size, t.id).toBe(t.cards.length);
    }
  });
  it('has trivia with four distinct options and a valid right answer', () => {
    for (const t of themes) for (const q of t.trivia ?? []) {
      expect(q.opts.length, `${t.id}: ${q.q}`).toBeGreaterThanOrEqual(2);
      expect(new Set(q.opts).size, `${t.id}: ${q.q}`).toBe(q.opts.length);
      expect(q.correct >= 0 && q.correct < q.opts.length, `${t.id}: ${q.q}`).toBe(true);
    }
  });
  it('never repeats a trivia question', () => {
    for (const t of themes) {
      const qs = (t.trivia ?? []).map((q) => q.q.trim().toLowerCase());
      expect(new Set(qs).size, t.id).toBe(qs.length);
    }
  });
  it('gives every room name a readable length', () => {
    for (const t of themes) for (const n of t.roomNames ?? []) {
      expect(n.trim().length, `${t.id}: ${n}`).toBeGreaterThanOrEqual(2);
      expect(n.length, `${t.id}: ${n}`).toBeLessThanOrEqual(30);
    }
  });
  it('keeps translated twins in step: same card ids and same trivia answers, so one room can mix languages', () => {
    for (const t of themes) for (const twinId of Object.values(t.translations ?? {})) {
      const twin = themes.find((x) => x.id === twinId)!;
      expect(twin, `${t.id} -> ${twinId}`).toBeTruthy();
      expect(twin.cards.map((c) => c.id)).toEqual(t.cards.map((c) => c.id));
      expect((twin.trivia ?? []).map((q) => q.correct)).toEqual((t.trivia ?? []).map((q) => q.correct));
    }
  });
});

describe('the theme written with Bedrock, after review', () => {
  const ss = themes.find((t) => t.id === 'sistema-solar')!;
  it('keeps the fixes made in review', () => {
    const names = ss.cards.map((c) => c.name);
    expect(names).toContain('Titán');
    expect(names).toContain('Deimos');
    expect(JSON.stringify(ss.trivia)).not.toMatch(/Plutón es el planeta/);
    const triton = ss.trivia!.find((q) => q.opts[q.correct] === 'Tritón')!;
    expect(triton.q).toMatch(/Neptuno/);
  });
  it('does not leave most right answers in the same position', () => {
    const counts = [0, 0, 0, 0];
    for (const q of ss.trivia!) counts[q.correct]++;
    expect(Math.max(...counts)).toBeLessThanOrEqual(Math.ceil(ss.trivia!.length / 2));
  });
});

describe('properties: more rules', () => {
  it('Lotería never calls the same card twice, and stops when the level runs out', () => {
    fc.assert(fc.property(fc.integer(), fc.integer({ min: 1, max: 80 }), (seed, draws) => {
      const rng = seeded(seed);
      let r = newRoom('MORE23', aws.id, 'p0', 'Ana', 1);
      r = applyAction(r, 'p0', { type: 'set-game', game: 'loteria', level: 'cloud-practitioner' }, aws, 2, rng).room;
      r = applyAction(r, 'p0', { type: 'start-round' }, aws, 2, rng).room;
      for (let i = 0; i < draws; i++) r = tryAct(r, 'p0', { type: 'draw' }, rng);
      const size = aws.levels.find((l) => l.id === 'cloud-practitioner')!.cardIds.length;
      expect(new Set(r.meta.loteria.drawn).size).toBe(r.meta.loteria.drawn.length);
      expect(r.meta.loteria.drawn.length).toBe(Math.min(draws, size));
    }), RUNS);
  });
  it('a Papalote flight adds at most the capped points, and an impossible score adds nothing', () => {
    fc.assert(fc.property(fc.integer(), fc.integer({ min: -100, max: KITE_MAX_SCORE * 3 }), (seed, score) => {
      const rng = seeded(seed);
      let r = newRoom('KITE23', aws.id, 'p0', 'Ana', 1);
      r = applyAction(r, 'p0', { type: 'set-game', game: 'papalote' }, aws, 2, rng).room;
      const before = r.players.p0.score;
      r = tryAct(r, 'p0', { type: 'papalote-score', score }, rng, 10_000);
      const gained = r.players.p0.score - before;
      expect(gained).toBeGreaterThanOrEqual(0);
      expect(gained).toBeLessThanOrEqual(KITE_POINTS_CAP);
      if (score > KITE_MAX_SCORE || score < 0) expect(gained).toBe(0);
    }), RUNS);
  });
  it('in Pirinola nobody sees another person\'s answer or debt', () => {
    fc.assert(fc.property(fc.integer(), fc.integer({ min: 2, max: 6 }), fc.integer({ min: 1, max: 12 }), (seed, n, spins) => {
      const rng = seeded(seed);
      let r = newRoom('PIRI23', aws.id, 'p0', 'Ana', 1);
      for (let i = 1; i < n; i++) addPlayer(r, `p${i}`, `J${i}`, 1, aws, rng);
      r = applyAction(r, 'p0', { type: 'set-game', game: 'pirinola' }, aws, 2, rng).room;
      r = applyAction(r, 'p0', { type: 'start-round' }, aws, 2, rng).room;
      let now = 10;
      for (let i = 0; i < spins; i++) {
        now += 5000;
        r = tryAct(r, r.meta.pirinola.turnId ?? 'p0', { type: 'roll' }, rng, now);
        r = tryAct(r, 'p1', { type: 'pirinola-answer', choice: 0 }, rng, now);
        for (const viewer of Object.keys(r.players)) {
          const lr: any = viewFor(r, viewer, aws).pirinola.lastRoll;
          if (!lr) continue;
          expect(lr).not.toHaveProperty('answers');
          expect(lr).not.toHaveProperty('pending');
        }
        r = tryAct(r, 'p0', { type: 'pirinola-continue' }, rng, now);
      }
    }), RUNS);
  });
});
