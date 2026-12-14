// Property-based tests (fast-check): instead of one example, each rule is checked on hundreds of random games.
// The engine is pure and takes its randomness as a parameter, so every random game is reproducible from its seed.
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { readFileSync } from 'node:fs';
import { addPlayer, applyAction, newRoom, viewFor } from '../src/engine/rooms.js';
import { seeded } from '../src/engine/rng.js';
import { GameError, Room, Theme } from '../src/engine/types.js';
import { wordOf } from '../src/engine/deploy.js';

const theme: Theme = JSON.parse(readFileSync(new URL('../../themes/aws-cloud/theme.json', import.meta.url), 'utf8'));
const RUNS = { numRuns: 200 };

function room(players: number, seed: number) {
  const rng = seeded(seed);
  const r = newRoom('PROP23', theme.id, 'p0', 'Ana', 1);
  for (let i = 1; i < players; i++) addPlayer(r, `p${i}`, `J${i}`, 1, theme, rng);
  return { r, rng };
}
/** Applies an action; a refused move (GameError) leaves the room as it was, like the real API. */
const tryAct = (r: Room, who: string, a: any, rng: () => number, now = 2) => {
  try { return applyAction(r, who, a, theme, now, rng).room; } catch (e) { if (e instanceof GameError) return r; throw e; }
};
const chips = (r: Room) => Object.values(r.players).reduce((s, p) => s + p.chips, 0) + r.meta.pirinola.pot;

describe('properties: Lotería', () => {
  it('every board has 16 different cards of the chosen level, for any number of players', () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 16 }), fc.integer(), fc.constantFrom(...theme.levels.map((l) => l.id)), (n, seed, level) => {
      let { r, rng } = room(n, seed);
      r = applyAction(r, 'p0', { type: 'set-game', game: 'loteria', level }, theme, 2, rng).room;
      r = applyAction(r, 'p0', { type: 'start-round' }, theme, 2, rng).room;
      const allowed = new Set(theme.levels.find((l) => l.id === level)!.cardIds);
      for (const p of Object.values(r.players)) {
        expect(p.board).toHaveLength(16);
        expect(new Set(p.board).size).toBe(16);
        expect(p.board.every((id) => allowed.has(id))).toBe(true);
      }
    }), RUNS);
  });

  it('a claim is accepted only when every card of that board was really called', () => {
    fc.assert(fc.property(fc.integer(), fc.integer({ min: 0, max: 36 }), (seed, draws) => {
      let { r, rng } = room(2, seed);
      r = applyAction(r, 'p0', { type: 'set-game', game: 'loteria', level: 'cloud-practitioner' }, theme, 2, rng).room;
      r = applyAction(r, 'p0', { type: 'start-round' }, theme, 2, rng).room;
      for (let i = 0; i < draws; i++) r = tryAct(r, 'p0', { type: 'draw' }, rng);
      const called = new Set(r.meta.loteria.drawn);
      const complete = r.players.p1.board.every((id) => called.has(id));
      const after = tryAct(r, 'p1', { type: 'claim-loteria' }, rng);
      expect(after.meta.loteria.winnerId === 'p1').toBe(complete);
    }), RUNS);
  });

  it('no view ever contains the deck or another player\'s board', () => {
    fc.assert(fc.property(fc.integer(), fc.integer({ min: 2, max: 6 }), fc.integer({ min: 0, max: 20 }), (seed, n, draws) => {
      let { r, rng } = room(n, seed);
      r = applyAction(r, 'p0', { type: 'set-game', game: 'loteria' }, theme, 2, rng).room;
      r = applyAction(r, 'p0', { type: 'start-round' }, theme, 2, rng).room;
      for (let i = 0; i < draws; i++) r = tryAct(r, 'p0', { type: 'draw' }, rng);
      for (const viewer of Object.keys(r.players)) {
        const v: any = viewFor(r, viewer, theme);
        expect(JSON.stringify(v)).not.toContain('"deck"');
        expect(v.players.every((p: any) => !('board' in p))).toBe(true);
        expect(v.me.board).toEqual(r.players[viewer].board);
      }
    }), RUNS);
  });
});

describe('properties: Pirinola', () => {
  it('chips are never created or lost, whatever is spun, answered or skipped', () => {
    const move = fc.oneof(
      fc.constant({ kind: 'roll' as const }),
      fc.record({ kind: fc.constant('answer' as const), choice: fc.integer({ min: 0, max: 3 }), who: fc.integer({ min: 0, max: 5 }) }),
      fc.constant({ kind: 'continue' as const }),
    );
    fc.assert(fc.property(fc.integer(), fc.integer({ min: 2, max: 6 }), fc.array(move, { maxLength: 60 }), (seed, n, moves) => {
      let { r, rng } = room(n, seed);
      r = applyAction(r, 'p0', { type: 'set-game', game: 'pirinola' }, theme, 2, rng).room;
      r = applyAction(r, 'p0', { type: 'start-round' }, theme, 2, rng).room;
      const total = chips(r);
      let now = 10;
      for (const m of moves) {
        now += 5000;
        const turn = r.meta.pirinola.turnId ?? 'p0';
        if (m.kind === 'roll') r = tryAct(r, turn, { type: 'roll' }, rng, now);
        else if (m.kind === 'answer') r = tryAct(r, `p${m.who % n}`, { type: 'pirinola-answer', choice: m.choice }, rng, now);
        else r = tryAct(r, 'p0', { type: 'pirinola-continue' }, rng, now);
        expect(chips(r)).toBe(total);
        for (const p of Object.values(r.players)) expect(p.chips).toBeGreaterThanOrEqual(0);
      }
    }), RUNS);
  });
});

describe('properties: Deploy fallido', () => {
  it('while a round is open, no view contains the word, whatever letters are tried', () => {
    const letters = fc.array(fc.constantFrom(...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('')), { maxLength: 30 });
    fc.assert(fc.property(fc.integer(), fc.integer({ min: 1, max: 4 }), letters, (seed, n, tries) => {
      let { r, rng } = room(n, seed);
      r = applyAction(r, 'p0', { type: 'set-game', game: 'deploy' }, theme, 2, rng).room;
      r = applyAction(r, 'p0', { type: 'start-round' }, theme, 2, rng).room;
      for (const l of tries) {
        r = tryAct(r, r.meta.deploy.turnId ?? 'p0', { type: 'deploy-guess', letter: l }, rng);
        if (r.meta.deploy.result !== null) break; // round over: the answer may be shown now
        const word = wordOf(theme.cards.find((c) => c.id === r.meta.deploy.cardId)!).toLowerCase();
        for (const viewer of Object.keys(r.players)) {
          const v: any = viewFor(r, viewer, theme);
          const json = JSON.stringify(v).toLowerCase();
          expect(v.deploy.answer).toBeNull();
          expect(json).not.toContain('"cardid"');
          if (word.length > 3) expect(json).not.toContain(`"${word}"`);
          expect(v.deploy.mask.join('').toLowerCase().replace(/_/g, '')).not.toBe(word.replace(/[^a-z0-9]/g, ''));
        }
      }
    }), RUNS);
  });

  it('misses never go above six, and six misses always end the round in rollback', () => {
    const letters = fc.array(fc.constantFrom(...'QZXJKWVY0123456789'.split('')), { minLength: 6, maxLength: 20 });
    fc.assert(fc.property(fc.integer(), letters, (seed, tries) => {
      let { r, rng } = room(1, seed);
      r = applyAction(r, 'p0', { type: 'set-game', game: 'deploy' }, theme, 2, rng).room;
      r = applyAction(r, 'p0', { type: 'start-round' }, theme, 2, rng).room;
      for (const l of tries) r = tryAct(r, 'p0', { type: 'deploy-guess', letter: l }, rng);
      expect(r.meta.deploy.misses).toBeLessThanOrEqual(6);
      if (r.meta.deploy.misses === 6) expect(r.meta.deploy.result).toBe('lost');
    }), RUNS);
  });
});
