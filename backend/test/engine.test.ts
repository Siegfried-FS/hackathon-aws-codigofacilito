import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { applyAction, addPlayer, cleanRoomName, newRoom, randomRoomName, viewFor } from '../src/engine/rooms.js';
import { seeded } from '../src/engine/rng.js';
import { GameError, Room, Theme } from '../src/engine/types.js';
import { eligibleCards, lettersOf, normChar, wordOf } from '../src/engine/deploy.js';

const theme: Theme = JSON.parse(readFileSync(new URL('../../themes/aws-cloud/theme.json', import.meta.url), 'utf8'));
const rng = seeded(42);

function setup(n = 3): Room {
  let room = newRoom('ABC234', theme.id, 'host', 'Ana', 1);
  for (let i = 1; i < n; i++) addPlayer(room, `p${i}`, `Jugador${i}`, 1, theme, rng);
  return room;
}
const act = (room: Room, who: string, a: any) => applyAction(room, who, a, theme, 2, rng).room;

describe('rooms', () => {
  it('limits to 16 players and keeps score on rejoin', () => {
    const room = setup(16);
    expect(() => addPlayer(room, 'extra', 'X', 1)).toThrow(GameError);
    room.players.p1.score = 7;
    addPlayer(room, 'p1', 'Nuevo', 1);
    expect(room.players.p1.score).toBe(7);
  });
  it('only host controls game setup', () => {
    const room = setup();
    expect(() => act(room, 'p1', { type: 'set-game', game: 'loteria' })).toThrow(/anfitriona/);
  });
});

describe('loteria', () => {
  it('deals 16 distinct cards, hides deck and other boards', () => {
    let room = setup();
    room = act(room, 'host', { type: 'set-game', game: 'loteria', level: 'cloud-practitioner' });
    room = act(room, 'host', { type: 'start-round' });
    for (const p of Object.values(room.players)) expect(new Set(p.board).size).toBe(16);
    const v: any = viewFor(room, 'p1');
    expect(v.me.board).toEqual(room.players.p1.board);
    expect(JSON.stringify(v)).not.toContain('"deck"');
    expect(v.players[0]).not.toHaveProperty('board');
  });
  it('only the narrator draws; narrator can be transferred', () => {
    let room = setup();
    room = act(room, 'host', { type: 'set-game', game: 'loteria' });
    room = act(room, 'host', { type: 'start-round' });
    expect(() => act(room, 'p1', { type: 'draw' })).toThrow(/narrador/);
    room = act(room, 'host', { type: 'transfer-narrator', playerId: 'p1' });
    room = act(room, 'p1', { type: 'draw' });
    expect(room.meta.loteria.drawn).toHaveLength(1);
  });
  it('rejects a false Loteria and accepts a real one', () => {
    let room = setup();
    room = act(room, 'host', { type: 'set-game', game: 'loteria' });
    room = act(room, 'host', { type: 'start-round' });
    room = act(room, 'host', { type: 'draw' });
    expect(() => act(room, 'p1', { type: 'claim-loteria' })).toThrow(/Todavía no/);
    const board = room.players.p1.board;
    room.meta.loteria.drawn = [...board]; // simulate all drawn
    room = act(room, 'p1', { type: 'claim-loteria' });
    expect(room.meta.loteria.status).toBe('finished');
    expect(room.meta.loteria.winnerId).toBe('p1');
    expect(room.players.p1.score).toBe(10);
  });
  it('paused player cannot claim', () => {
    let room = setup();
    room = act(room, 'host', { type: 'set-game', game: 'loteria' });
    room = act(room, 'host', { type: 'start-round' });
    room.meta.loteria.drawn = [...room.players.p1.board];
    room = act(room, 'p1', { type: 'pause' });
    expect(() => act(room, 'p1', { type: 'claim-loteria' })).toThrow(/pausa/);
  });
  it('late joiner mid-round gets a board', () => {
    let room = setup();
    room = act(room, 'host', { type: 'set-game', game: 'loteria' });
    room = act(room, 'host', { type: 'start-round' });
    const p = addPlayer(room, 'late', 'Tarde', 3, theme, rng);
    expect(p.board).toHaveLength(16);
  });
});

describe('room names', () => {
  it('cleans names: no markup, collapsed spaces, max 30 characters', () => {
    expect(cleanRoomName('  Los   <b>Tacos</b>\n de EC2  ')).toBe('Los b Tacos /b de EC2');
    expect(cleanRoomName('x'.repeat(80))).toHaveLength(30);
    expect(cleanRoomName(undefined)).toBe('');
  });
  it('picks a funny name from the theme and falls back to none', () => {
    const name = randomRoomName(theme, seeded(7));
    expect(theme.roomNames).toContain(name);
    expect(randomRoomName({ ...theme, roomNames: undefined }, seeded(7))).toBe('');
    expect(randomRoomName({ ...theme, roomNames: ['  ', '<>'] }, seeded(7))).toBe('');
  });
  it('every theme name is valid and distinct', () => {
    const names = theme.roomNames!;
    expect(names.length).toBeGreaterThanOrEqual(20);
    expect(new Set(names).size).toBe(names.length);
    for (const n of names) expect(cleanRoomName(n)).toBe(n);
  });
  it('is stored on the room, shown to everyone and only the host can rename it', () => {
    let room = newRoom('ABC234', theme.id, 'host', 'Ana', 1, 'Tutifruti');
    addPlayer(room, 'p1', 'Beto', 1, theme, rng);
    expect((viewFor(room, 'p1', theme) as any).name).toBe('Tutifruti');
    expect(() => act(room, 'p1', { type: 'rename-room', name: 'Hackeo' })).toThrow(/anfitriona/);
    expect(() => act(room, 'host', { type: 'rename-room', name: '  <> ' })).toThrow(/nombre/);
    room = act(room, 'host', { type: 'rename-room', name: 'Familia   Lambda' });
    expect((viewFor(room, 'p1', theme) as any).name).toBe('Familia Lambda');
  });
  it('rooms saved before names existed still render', () => {
    const room = newRoom('ABC234', theme.id, 'host', 'Ana', 1);
    delete (room.meta as any).name;
    expect((viewFor(room, 'host', theme) as any).name).toBe('');
  });
});

describe('pirinola', () => {
  const FACE_ORDER = ['toma1', 'pon1', 'toma2', 'pon2', 'todosPonen', 'tomaTodo'];
  /** An rng that makes the spin land on `face` and picks question number `prompt` (as a 0..1 position). */
  const forced = (face: string, prompt = 0) => { const v = [(FACE_ORDER.indexOf(face) + 0.5) / 6, prompt]; let i = 0; return () => v[i++] ?? 0.5; };
  const start = (n = 3) => {
    let room = setup(n);
    room = act(room, 'host', { type: 'set-game', game: 'pirinola' });
    return act(room, 'host', { type: 'start-round' });
  };
  const holder = (room: Room) => room.meta.pirinola.turnId!;
  const spin = (room: Room, face: string, prompt = 0, th: Theme = theme) =>
    applyAction(room, holder(room), { type: 'roll' }, th, 2, forced(face, prompt)).room;
  const lastRoll = (room: Room) => room.meta.pirinola.lastRoll!;
  const total = (room: Room) => Object.values(room.players).reduce((n, p) => n + p.chips, 0) + room.meta.pirinola.pot;
  const triviaOf = (room: Room) => theme.trivia![lastRoll(room).prompt];
  const right = (room: Room) => triviaOf(room).correct;
  const wrong = (room: Room) => (triviaOf(room).correct + 1) % triviaOf(room).opts.length;
  /** Spins at random and answers for everybody who owes chips (always option 0), until the spin is resolved. */
  const playSpin = (room: Room) => {
    room = act(room, holder(room), { type: 'roll' });
    for (const id of Object.keys(lastRoll(room).pending)) room = act(room, id, { type: 'pirinola-answer', choice: 0 });
    return room;
  };

  it('needs 2 active players', () => {
    let room = newRoom('ZZZ222', theme.id, 'host', 'Ana', 1);
    room = act(room, 'host', { type: 'set-game', game: 'pirinola' });
    expect(() => act(room, 'host', { type: 'start-round' })).toThrow(/2 jugadores/);
  });
  it('antes, turn order and chip conservation', () => {
    let room = start();
    expect(room.meta.pirinola.pot).toBe(3);
    const t0 = total(room);
    for (let i = 0; i < 8; i++) {
      const who = holder(room);
      expect(() => act(room, who === 'host' ? 'p1' : 'host', { type: 'roll' })).toThrow(/turno/);
      room = playSpin(room);
      expect(total(room)).toBe(t0);
    }
  });
  it('"toma" faces are settled at once: chips stay, no question, the turn moves on', () => {
    let room = start();
    const who = holder(room);
    const pot = room.meta.pirinola.pot;
    room = spin(room, 'toma2');
    expect(lastRoll(room)).toMatchObject({ kind: 'gain', resolved: true, prompt: -1 });
    expect(lastRoll(room).effects[who]).toBe(2);
    expect(room.players[who].chips).toBe(9 + 2);
    expect(room.meta.pirinola.pot).toBe(pot - 2);
    expect(holder(room)).not.toBe(who);
    const next = holder(room);
    room = spin(room, 'tomaTodo');
    expect(room.meta.pirinola.pot).toBe(0);
    expect(room.players[next].chips).toBe(9 + (pot - 2));
  });
  it('"pon" faces are owed until the question is answered; right protects, wrong pays, the turn waits', () => {
    const base = spin(start(), 'pon2');
    const who = holder(base);
    expect(lastRoll(base)).toMatchObject({ kind: 'pay', resolved: false, pending: { [who]: 2 } });
    expect(lastRoll(base).prompt).toBeGreaterThanOrEqual(0);
    expect(base.players[who].chips).toBe(9); // nothing has been charged yet
    expect(() => act(base, who, { type: 'roll' })).toThrow(/Primero resuelvan/);
    const other = ['host', 'p1', 'p2'].find((id) => id !== who)!;
    expect(() => act(base, other, { type: 'pirinola-answer', choice: 0 })).toThrow(/no te cobra/);

    const saved = act(base, who, { type: 'pirinola-answer', choice: right(base) });
    expect(saved.players[who].chips).toBe(9);
    expect(lastRoll(saved)).toMatchObject({ resolved: true, effects: { [who]: 0 } });
    expect(holder(saved)).not.toBe(who);
    expect(() => act(saved, who, { type: 'pirinola-answer', choice: 0 })).toThrow();

    const paid = act(base, who, { type: 'pirinola-answer', choice: wrong(base) });
    expect(paid.players[who].chips).toBe(7);
    expect(paid.meta.pirinola.pot).toBe(base.meta.pirinola.pot + 2);
    expect(lastRoll(paid).effects[who]).toBe(-2);
    expect(holder(paid)).not.toBe(who);
  });
  it('"todos ponen": everyone answers for themselves; only the roller or host can close it', () => {
    let room = spin(start(), 'toma1'); // move the turn to p1 so the roller is not the host
    const roller = holder(room);
    expect(roller).not.toBe('host');
    room = spin(room, 'todosPonen');
    const lr = lastRoll(room);
    expect(Object.keys(lr.pending).sort()).toEqual(['host', 'p1', 'p2']);
    const c0 = Object.fromEntries(Object.values(room.players).map((p) => [p.id, p.chips]));
    room = act(room, 'host', { type: 'pirinola-answer', choice: right(room) });   // protected
    room = act(room, 'p2', { type: 'pirinola-answer', choice: wrong(room) });     // pays 1 now
    expect(room.players.host.chips).toBe(c0.host);
    expect(room.players.p2.chips).toBe(c0.p2 - 1);
    expect(lastRoll(room).resolved).toBe(false);
    expect((viewFor(room, 'host', theme) as any).pirinola.lastRoll.waitingFor).toEqual([roller]);
    const other = ['p2'];
    expect(() => act(room, other[0], { type: 'pirinola-continue' })).toThrow(/Solo quien giró/);
    room = act(room, roller, { type: 'pirinola-continue' }); // the roller did not answer, so pays
    expect(room.players[roller].chips).toBe(c0[roller] - 1);
    expect(lastRoll(room)).toMatchObject({ resolved: true });
    expect(holder(room)).not.toBe(roller);
    expect(() => act(room, 'host', { type: 'pirinola-continue' })).toThrow(/nada pendiente/);
  });
  it('questions do not repeat inside a round', () => {
    let room = start();
    const seen: number[] = [];
    const n = Math.min(theme.trivia!.length, 10);
    for (let i = 0; i < n; i++) {
      room = spin(room, 'pon1', 0.5);
      seen.push(lastRoll(room).prompt);
      room = act(room, 'host', { type: 'pirinola-continue' });
    }
    expect(new Set(seen).size).toBe(n);
  });
  it('each person sees what they owe and their own answer; answers of others stay private', () => {
    let room = spin(spin(start(), 'toma1'), 'todosPonen');
    room = act(room, 'host', { type: 'pirinola-answer', choice: wrong(room) });
    const mine: any = (viewFor(room, 'host', theme) as any).pirinola.lastRoll;
    const theirs: any = (viewFor(room, 'p2', theme) as any).pirinola.lastRoll;
    expect(mine.myOwed).toBeNull();
    expect(mine.myAnswer).toMatchObject({ ok: false });
    expect(theirs.myOwed).toBe(1);
    expect(theirs.myAnswer).toBeNull();
    expect(theirs.answeredCount).toBe(1);
    expect(theirs.answers).toBeUndefined();
    expect(theirs.pending).toBeUndefined();
  });
  it('pausing does not escape a "pon": the debt is paid and the spin moves on', () => {
    let room = spin(spin(start(), 'toma1'), 'todosPonen');
    const c = room.players.p2.chips;
    room = act(room, 'host', { type: 'pause', playerId: 'p2' });
    expect(room.players.p2.chips).toBe(c - 1);
    expect(lastRoll(room).pending.p2).toBeUndefined();
    let solo = spin(start(), 'pon2');
    const who = holder(solo);
    solo = act(solo, who, { type: 'pause' });
    expect(solo.players[who].chips).toBe(7);
    expect(lastRoll(solo).resolved).toBe(true);
    expect(holder(solo)).not.toBe(who);
    expect(solo.players[holder(solo)].status).toBe('ACTIVE');
  });
  it('a spin on the last turn ends the round only once it is resolved', () => {
    let room = start();
    room.meta.pirinola.turnsLeft = 1;
    room = spin(room, 'pon1');
    expect(room.meta.pirinola.status).toBe('playing');
    room = act(room, 'host', { type: 'pirinola-continue' });
    expect(room.meta.pirinola.status).toBe('finished');
    expect(Object.values(room.players).reduce((n, p) => n + p.score, 0)).toBe(9);
  });
  it('without questions in the theme everybody pays at once', () => {
    const room = spin(start(), 'pon2', 0, { ...theme, trivia: [] });
    const who = Object.keys(lastRoll(room).effects)[0];
    expect(lastRoll(room)).toMatchObject({ resolved: true, prompt: -1 });
    expect(room.players[who].chips).toBe(7);
  });
  it('rooms saved with the old roll shape still render', () => {
    const room = start();
    room.meta.pirinola.lastRoll = { playerId: 'host', face: 'pon1', delta: -1, at: 1, seq: 1, prompt: 0, answers: {}, challengeDone: false } as any;
    const lr: any = (viewFor(room, 'host', theme) as any).pirinola.lastRoll;
    expect(lr).toMatchObject({ resolved: true, kind: 'gain', myOwed: null });
  });
  it('finishes after the turn budget and awards podium points to active players', () => {
    let room = start();
    let guard = 0;
    while (room.meta.pirinola.status === 'playing' && guard++ < 100) room = playSpin(room);
    expect(room.meta.pirinola.status).toBe('finished');
    expect(Object.values(room.players).reduce((s, p) => s + p.score, 0)).toBe(9);
  });
  it('skips paused players and hands over the turn when the holder pauses', () => {
    let room = start();
    room = act(room, 'host', { type: 'pause', playerId: 'p1' });
    const seen = new Set<string>();
    for (let i = 0; i < 4; i++) { seen.add(holder(room)); room = playSpin(room); }
    expect(seen.has('p1')).toBe(false);
    const h = holder(room);
    room = act(room, h, { type: 'pause' });
    expect(holder(room)).not.toBe(h);
  });
  it('kicked players leave the rotation; host cannot be kicked', () => {
    let room = start();
    room = act(room, 'host', { type: 'kick', playerId: 'p2' });
    expect(room.players.p2.status).toBe('LEFT');
    expect(() => act(room, 'host', { type: 'kick', playerId: 'host' })).toThrow();
    expect(() => act(room, 'p1', { type: 'kick', playerId: 'host' })).toThrow();
  });
  it('kicked players cannot rejoin; paused players stay paused on reload', () => {
    let room = setup();
    room = act(room, 'host', { type: 'pause', playerId: 'p1' });
    addPlayer(room, 'p1', 'Jugador1', 5);
    expect(room.players.p1.status).toBe('PAUSED');
    room = act(room, 'host', { type: 'kick', playerId: 'p2' });
    expect(() => addPlayer(room, 'p2', 'Jugador2', 5)).toThrow(/retiró/);
  });
  it('reset-scores clears the room ranking', () => {
    let room = setup();
    room.players.p1.score = 12;
    room = act(room, 'host', { type: 'reset-scores' });
    expect(room.players.p1.score).toBe(0);
  });
});

describe('deploy fallido', () => {
  const start = (n = 3) => {
    let room = setup(n);
    room = act(room, 'host', { type: 'set-game', game: 'deploy' });
    return act(room, 'host', { type: 'start-round' });
  };
  const word = (room: Room) => wordOf(theme.cards.find((c) => c.id === room.meta.deploy.cardId)!);
  const turn = (room: Room) => room.meta.deploy.turnId!;
  const wrongLetter = (room: Room) => 'QZXJKWVY0123456789'.split('').find((l) => !lettersOf(word(room)).has(l) && !room.meta.deploy.guessed.includes(l))!;
  /** Plays the letters in order, handing each one to whoever holds the turn. */
  const guessAll = (room: Room, letters: string[]) => letters.reduce((r, l) => act(r, turn(r), { type: 'deploy-guess', letter: l }), room);

  it('theme words: enough of them, long enough, and the rhyme never gives the answer away', () => {
    const cards = eligibleCards(theme);
    expect(cards.length).toBeGreaterThanOrEqual(20);
    for (const c of cards) {
      expect(wordOf(c)).not.toMatch(/^(Amazon|AWS)\b/i);
      expect(c.rhyme.toLowerCase().replace(/\s/g, '')).not.toContain(wordOf(c).toLowerCase().replace(/\s/g, ''));
    }
    expect(normChar('ñ')).toBe('N');
    expect(normChar('é')).toBe('E');
  });
  it('starts for one person, picks 4 different services and hides the word', () => {
    const room = start(1);
    const d = room.meta.deploy;
    expect(d.status).toBe('playing');
    expect(d.rounds).toBe(4);
    expect(new Set([d.cardId, ...d.deck]).size).toBe(4);
    const v: any = viewFor(room, 'host', theme);
    expect(v.deploy.mask.join('')).toMatch(/^[_ .\-]+$/);
    expect(v.deploy.answer).toBeNull();
    expect(v.deploy.about).toBeNull();
    const json = JSON.stringify(v);
    expect(json).not.toContain('"deck"');
    expect(json).not.toContain('"cardId"');
    expect(json.toLowerCase()).not.toContain(`"${word(room).toLowerCase()}"`);
  });
  it('only the turn holder plays, turns rotate, repeated or invalid letters do not cost a turn', () => {
    let room = start(3);
    const first = turn(room);
    const other = ['host', 'p1', 'p2'].find((id) => id !== first)!;
    expect(() => act(room, other, { type: 'deploy-guess', letter: 'A' })).toThrow(/turno/);
    room = act(room, first, { type: 'deploy-guess', letter: wrongLetter(room) });
    expect(turn(room)).not.toBe(first);
    const w = wrongLetter(room);
    room = act(room, turn(room), { type: 'deploy-guess', letter: w.toLowerCase() }); // lower case is fine
    const holder = turn(room);
    expect(() => act(room, holder, { type: 'deploy-guess', letter: w })).toThrow(/ya se probó/);
    expect(() => act(room, holder, { type: 'deploy-guess', letter: '!' })).toThrow(/letra/);
    expect(() => act(room, holder, { type: 'deploy-guess', letter: 'AB' })).toThrow(/letra/);
    expect(turn(room)).toBe(holder);
    expect(room.meta.deploy.misses).toBe(2);
  });
  it('a right letter reveals every copy of it', () => {
    let room = start(2);
    const w = word(room);
    const l = [...lettersOf(w)][0];
    room = act(room, turn(room), { type: 'deploy-guess', letter: l });
    const mask = (viewFor(room, 'host', theme) as any).deploy.mask as string[];
    [...w].forEach((ch, i) => { if (normChar(ch) === l) expect(mask[i]).toBe(ch); });
    expect(room.meta.deploy.misses).toBe(0);
  });
  it('completing the word wins the round, pays 3 points to who finished it and reveals the answer', () => {
    let room = start(3);
    const need = [...lettersOf(word(room))];
    room = guessAll(room, need.slice(0, -1));
    const finisher = turn(room);
    room = act(room, finisher, { type: 'deploy-guess', letter: need[need.length - 1] });
    expect(room.meta.deploy.result).toBe('won');
    expect(room.players[finisher].score).toBe(3);
    expect(Object.values(room.players).reduce((n, p) => n + p.score, 0)).toBe(3);
    const v: any = viewFor(room, 'p1', theme);
    expect(v.deploy.answer).toBe(word(room));
    expect(v.deploy.about).toBe(theme.cards.find((c) => c.id === room.meta.deploy.cardId)!.desc);
    expect(() => act(room, finisher, { type: 'deploy-guess', letter: 'Z' })).toThrow(/terminó/);
  });
  it('six misses roll the stack back: no points, answer revealed', () => {
    let room = start(2);
    for (let i = 0; i < 6; i++) room = act(room, turn(room), { type: 'deploy-guess', letter: wrongLetter(room) });
    expect(room.meta.deploy.result).toBe('lost');
    expect(Object.values(room.players).every((p) => p.score === 0)).toBe(true);
    expect((viewFor(room, 'host', theme) as any).deploy.answer).toBe(word(room));
    expect(room.meta.deploy.history).toHaveLength(1);
  });
  it('hints: rhyme then one letter, each costs an attempt, the turn holder only, and they cannot end the round', () => {
    let room = start(2);
    const view = () => (viewFor(room, 'host', theme) as any).deploy;
    expect(view().rhyme).toBeNull();
    const other = ['host', 'p1'].find((id) => id !== turn(room))!;
    expect(() => act(room, other, { type: 'deploy-hint' })).toThrow(/turno/);
    room = act(room, turn(room), { type: 'deploy-hint' });
    expect(view().rhyme).toBe(theme.cards.find((c) => c.id === room.meta.deploy.cardId)!.rhyme);
    expect(room.meta.deploy.misses).toBe(1);
    const before = room.meta.deploy.guessed.length;
    room = act(room, turn(room), { type: 'deploy-hint' });
    expect(room.meta.deploy.guessed.length).toBe(before + 1);
    expect(lettersOf(word(room)).has(room.meta.deploy.guessed[before])).toBe(true);
    expect(room.meta.deploy.misses).toBe(2);
    expect(() => act(room, turn(room), { type: 'deploy-hint' })).toThrow(/pistas/);
    // with 5 misses a hint would end the game, so it is refused
    let r2 = start(2);
    for (let i = 0; i < 5; i++) r2 = act(r2, turn(r2), { type: 'deploy-guess', letter: wrongLetter(r2) });
    expect(r2.meta.deploy.misses).toBe(5);
    expect(() => act(r2, turn(r2), { type: 'deploy-hint' })).toThrow(/Arriesga/);
  });
  it('plays four services and then shows the summary', () => {
    let room = start(2);
    for (let round = 1; round <= 4; round++) {
      expect(room.meta.deploy.round).toBe(round);
      expect(() => act(room, 'host', { type: 'deploy-next' })).toThrow(/Primero/);
      room = guessAll(room, [...lettersOf(word(room))]);
      expect(room.meta.deploy.result).toBe('won');
      room = act(room, 'p1', { type: 'deploy-next' });
    }
    expect(room.meta.deploy.status).toBe('finished');
    const v: any = viewFor(room, 'host', theme);
    expect(v.deploy.history).toHaveLength(4);
    expect(v.deploy.history.every((h: any) => h.result === 'won' && typeof h.name === 'string' && h.desc)).toBe(true);
    expect(Object.values(room.players).reduce((n, p) => n + p.score, 0)).toBe(12);
  });
  it('paused people are skipped and the turn moves when the holder pauses or leaves', () => {
    let room = start(3);
    room = act(room, 'host', { type: 'pause', playerId: 'p1' });
    const seen = new Set<string>();
    for (let i = 0; i < 4; i++) { seen.add(turn(room)); room = act(room, turn(room), { type: 'deploy-guess', letter: wrongLetter(room) }); }
    expect(seen.has('p1')).toBe(false);
    const holder = turn(room);
    room = act(room, holder, { type: 'pause' });
    expect(turn(room)).not.toBe(holder);
    expect(room.players[turn(room)].status).toBe('ACTIVE');
  });
  it('rooms saved before Deploy existed can start it, and unknown games are refused', () => {
    let room = setup(2);
    delete (room.meta as any).deploy;
    room = act(room, 'host', { type: 'set-game', game: 'deploy' });
    room = act(room, 'host', { type: 'start-round' });
    expect(room.meta.deploy.status).toBe('playing');
    expect(() => act(room, 'host', { type: 'set-game', game: 'ajedrez' })).toThrow(/no existe/);
  });
});

describe('papalote', () => {
  const kite = () => {
    let room = setup();
    return act(room, 'host', { type: 'set-game', game: 'papalote' });
  };
  const at = (room: Room, who: string, a: any, now: number) => applyAction(room, who, a, theme, now, rng).room;
  it('converts a flight into capped room points and keeps the best score', () => {
    let room = kite();
    room = at(room, 'p1', { type: 'papalote-score', score: 130 }, 100_000);
    expect(room.players.p1.score).toBe(6);
    room = at(room, 'p1', { type: 'papalote-score', score: 4000 }, 200_000);
    expect(room.players.p1.score).toBe(16);
    expect(room.players.p1.kiteBest).toBe(4000);
  });
  it('rejects impossible scores, fast resubmits, paused players and other games', () => {
    let room = kite();
    expect(() => at(room, 'p1', { type: 'papalote-score', score: 999999 }, 1)).toThrow(/inválido/);
    expect(() => at(room, 'p1', { type: 'papalote-score', score: -1 }, 1)).toThrow(/inválido/);
    room = at(room, 'p1', { type: 'papalote-score', score: 50 }, 100_000);
    expect(() => at(room, 'p1', { type: 'papalote-score', score: 50 }, 101_000)).toThrow(/Espera/);
    room = at(room, 'p1', { type: 'papalote-score', score: 50 }, 104_000); // a short flight a few seconds later still counts
    room = at(room, 'p2', { type: 'pause' }, 100_000);
    expect(() => at(room, 'p2', { type: 'papalote-score', score: 50 }, 200_000)).toThrow(/pausa/);
    room = act(room, 'host', { type: 'set-game', game: 'loteria' });
    expect(() => at(room, 'p1', { type: 'papalote-score', score: 50 }, 300_000)).toThrow(/Papalote/);
  });
  it('has no rounds', () => {
    const room = kite();
    expect(() => act(room, 'host', { type: 'start-round' })).toThrow(/rondas/);
  });
});
