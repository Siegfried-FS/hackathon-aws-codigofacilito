// Checks the promises made in the README and the video: no cheating, nothing secret reaches the browser,
// and player text cannot inject markup.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { addPlayer, applyAction, cleanNick, generateCode, newRoom, viewFor } from '../src/engine/rooms.js';
import { seeded } from '../src/engine/rng.js';
import { GameError, Room, Theme } from '../src/engine/types.js';
import { wordOf } from '../src/engine/deploy.js';

const theme: Theme = JSON.parse(readFileSync(new URL('../../themes/aws-cloud/theme.json', import.meta.url), 'utf8'));
const rng = seeded(7);
const act = (room: Room, who: string, a: any) => applyAction(room, who, a, theme, 2, rng).room;
const lotRoom = (level = 'cloud-practitioner') => {
  let room = newRoom('XYZ789', theme.id, 'host', 'Ana', 1);
  addPlayer(room, 'p1', 'Beto', 1, theme, rng);
  room = act(room, 'host', { type: 'set-game', game: 'loteria', level });
  return act(room, 'host', { type: 'start-round' });
};

describe('Lotería without cheating', () => {
  it('the rejection says how many cards are missing (the "missing 16 cards" in the video)', () => {
    const room = lotRoom();
    try { act(room, 'p1', { type: 'claim-loteria' }); throw new Error('accepted'); }
    catch (e) { expect(e).toBeInstanceOf(GameError); expect((e as GameError).message).toContain('16'); }
  });
  it('a board one card short is still refused, and the full board wins', () => {
    let room = lotRoom();
    const board = room.players.p1.board;
    room.meta.loteria.drawn = board.slice(0, 15);
    expect(() => act(room, 'p1', { type: 'claim-loteria' })).toThrow(/1 carta/);
    room.meta.loteria.drawn = [...board];
    room = act(room, 'p1', { type: 'claim-loteria' });
    expect(room.meta.loteria.winnerId).toBe('p1');
  });
  it('after a winner nobody else can claim the same round', () => {
    let room = lotRoom();
    room.meta.loteria.drawn = [...room.players.p1.board, ...room.players.host.board];
    room = act(room, 'p1', { type: 'claim-loteria' });
    expect(() => act(room, 'host', { type: 'claim-loteria' })).toThrow(GameError);
    expect(room.players.host.score).toBe(0);
  });
  it('the level limits the deck: Cloud Practitioner boards and draws only use its cards', () => {
    let room = lotRoom('cloud-practitioner');
    const allowed = new Set(theme.levels.find((l) => l.id === 'cloud-practitioner')!.cardIds);
    for (const p of Object.values(room.players)) expect(p.board.every((id) => allowed.has(id))).toBe(true);
    for (let i = 0; i < 10; i++) room = act(room, 'host', { type: 'draw' });
    expect(room.meta.loteria.drawn.every((id) => allowed.has(id))).toBe(true);
    expect(new Set(room.meta.loteria.drawn).size).toBe(10);
  });
  it('the view shows the cards already called but not the ones left', () => {
    let room = lotRoom();
    room = act(room, 'host', { type: 'draw' });
    const json = JSON.stringify(viewFor(room, 'p1', theme));
    for (const id of room.meta.loteria.deck) expect(json).not.toMatch(new RegExp(`"cardId":${id}[,}]`));
    expect(json).not.toContain('"deck"');
  });
});

describe('Deploy fallido never leaks the word', () => {
  it('no viewer gets the answer while the round is open, after several letters', () => {
    let room = newRoom('DEP234', theme.id, 'host', 'Ana', 1);
    addPlayer(room, 'p1', 'Beto', 1, theme, rng);
    room = act(room, 'host', { type: 'set-game', game: 'deploy' });
    room = act(room, 'host', { type: 'start-round' });
    for (const l of ['E', 'A']) room = act(room, room.meta.deploy.turnId!, { type: 'deploy-guess', letter: l });
    if (room.meta.deploy.status !== 'playing') return; // the word was finished by chance: nothing secret left
    const word = wordOf(theme.cards.find((c) => c.id === room.meta.deploy.cardId)!).toLowerCase();
    for (const who of ['host', 'p1']) {
      const json = JSON.stringify(viewFor(room, who, theme)).toLowerCase();
      expect(json).not.toContain(`"${word}"`);
      expect(json).not.toContain('"cardid"');
    }
  });
});

describe('player text and room codes', () => {
  it('nicknames lose markup and control characters and are capped at 20 characters', () => {
    expect(cleanNick('<img src=x onerror=alert(1)>Ana')).not.toMatch(/[<>]/);
    expect(cleanNick('a\u0000b\u001fc')).toBe('abc');
    expect(cleanNick('x'.repeat(50))).toHaveLength(20);
    expect(() => cleanNick('   ')).toThrow(GameError);
  });
  it('room codes are 6 characters without look-alikes (0, O, 1, I, L)', () => {
    const r = seeded(1);
    for (let i = 0; i < 200; i++) expect(generateCode(r)).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
  });
});

describe('content is data', () => {
  it('every theme has enough cards for a 4x4 board in every level', () => {
    const dir = new URL('../../themes/', import.meta.url);
    const ids = readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
    expect(ids.length).toBeGreaterThanOrEqual(2);
    for (const id of ids) {
      const t: Theme = JSON.parse(readFileSync(new URL(`${id}/theme.json`, dir), 'utf8'));
      const known = new Set(t.cards.map((c) => c.id));
      for (const l of t.levels) expect(l.cardIds.filter((c) => known.has(c)).length, `${id}/${l.id}`).toBeGreaterThanOrEqual(16);
    }
  });
});
