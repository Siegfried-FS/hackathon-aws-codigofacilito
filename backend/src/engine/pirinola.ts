import {
  GameError, PIRINOLA_PODIUM_POINTS, PIRINOLA_START_CHIPS, PIRINOLA_TURNS_PER_PLAYER, PirinolaFace, PirinolaRoll, Room, Theme,
} from './types.js';
import { Rng } from './rng.js';

export const FACES: PirinolaFace[] = ['toma1', 'pon1', 'toma2', 'pon2', 'todosPonen', 'tomaTodo'];
const AMOUNT: Record<PirinolaFace, number> = { toma1: 1, toma2: 2, tomaTodo: 0, pon1: 1, pon2: 2, todosPonen: 1 };

export function order(room: Room) {
  return Object.values(room.players).sort((a, b) => a.seat - b.seat);
}
export function activePlayers(room: Room) {
  return order(room).filter((p) => p.status === 'ACTIVE');
}

export function startPirinola(room: Room, _rng: Rng) {
  const act = activePlayers(room);
  if (act.length < 2) throw new GameError('need-players', 'Se necesitan al menos 2 jugadores activos.');
  const pi = room.meta.pirinola;
  pi.status = 'playing';
  pi.round += 1;
  pi.podium = [];
  pi.lastRoll = null;
  pi.usedPrompts = [];
  pi.pot = 0;
  pi.turnsLeft = act.length * PIRINOLA_TURNS_PER_PLAYER;
  pi.turnId = act[0].id;
  for (const p of order(room)) p.chips = p.status === 'LEFT' ? 0 : PIRINOLA_START_CHIPS;
  // ante: everyone puts 1
  for (const p of act) { p.chips -= 1; pi.pot += 1; }
}

export function nextActiveAfter(room: Room, id: string | null) {
  const act = activePlayers(room);
  if (act.length === 0) return null;
  const cur = id ? room.players[id] : null;
  const seat = cur ? cur.seat : 0;
  return act.find((p) => p.seat > seat) ?? act[0];
}

/** A person pays `amount` chips (as many as they have) into the pot. */
function pay(room: Room, lr: PirinolaRoll, id: string, amount: number) {
  const pi = room.meta.pirinola;
  const p = room.players[id];
  const a = Math.min(amount, p.chips);
  p.chips -= a;
  pi.pot += a;
  lr.effects[id] = (lr.effects[id] ?? 0) - a;
}

/** The spin is over: finish the round after the last turn, otherwise hand the turn on. */
function closeSpin(room: Room) {
  const pi = room.meta.pirinola;
  const lr = pi.lastRoll!;
  lr.resolved = true;
  lr.pending = {};
  if (pi.turnsLeft <= 0) finishPirinola(room);
  else pi.turnId = nextActiveAfter(room, lr.playerId)?.id ?? null;
}

/**
 * If the turn holder is paused or gone, hand the turn on. People who are no longer active and still owed chips
 * pay them: pausing is not a way to escape a "pon".
 */
export function advanceIfTurnInvalid(room: Room) {
  const pi = room.meta.pirinola;
  if (pi.status !== 'playing') return;
  const lr = pi.lastRoll;
  if (lr && !lr.resolved) {
    for (const id of Object.keys(lr.pending)) {
      if (room.players[id]?.status !== 'ACTIVE') { pay(room, lr, id, lr.pending[id]); delete lr.pending[id]; }
    }
    if (Object.keys(lr.pending).length === 0) closeSpin(room);
    return;
  }
  const cur = pi.turnId ? room.players[pi.turnId] : null;
  if (!cur || cur.status !== 'ACTIVE') pi.turnId = nextActiveAfter(room, pi.turnId)?.id ?? null;
}

function pickPrompt(room: Room, rng: Rng, n: number): number {
  const pi = room.meta.pirinola;
  pi.usedPrompts ??= [];
  let pool = Array.from({ length: n }, (_, i) => i).filter((i) => !pi.usedPrompts.includes(i));
  if (pool.length === 0) { pi.usedPrompts = []; pool = Array.from({ length: n }, (_, i) => i); }
  const pick = pool[Math.floor(rng() * pool.length)];
  pi.usedPrompts.push(pick);
  return pick;
}

export function rollPirinola(room: Room, playerId: string, rng: Rng, counts = { trivia: 0 }, now = Date.now()) {
  const pi = room.meta.pirinola;
  if (room.meta.game !== 'pirinola' || pi.status !== 'playing') throw new GameError('not-playing', 'No hay ronda de Pirinola en curso.');
  if (pi.turnId !== playerId) throw new GameError('not-your-turn', 'No es tu turno.', 409);
  const p = room.players[playerId];
  if (p.status !== 'ACTIVE') throw new GameError('paused', 'Estás en pausa.');
  if (pi.lastRoll && !pi.lastRoll.resolved) throw new GameError('unresolved', 'Primero resuelvan la tirada anterior.', 409);

  const face = FACES[Math.floor(rng() * FACES.length)];
  const kind = face.startsWith('toma') ? 'gain' : 'pay';
  const lr: PirinolaRoll = {
    playerId, face, kind, effects: {}, pending: {}, answers: {}, at: now, seq: (pi.lastRoll?.seq ?? 0) + 1, prompt: -1, resolved: false,
  };
  pi.lastRoll = lr;
  pi.turnsLeft -= 1;

  if (kind === 'gain') {
    const got = Math.min(face === 'tomaTodo' ? pi.pot : AMOUNT[face], pi.pot);
    p.chips += got; pi.pot -= got;
    lr.effects[playerId] = got;
    closeSpin(room);
    return;
  }
  // "pon" faces: the chips are owed, and each person owing can still protect themselves with the trivia
  const owing = face === 'todosPonen' ? activePlayers(room) : [p];
  for (const q of owing) {
    const owed = Math.min(AMOUNT[face], q.chips);
    if (owed > 0) lr.pending[q.id] = owed; else lr.effects[q.id] = 0;
  }
  if (Object.keys(lr.pending).length === 0) { closeSpin(room); return; }
  if (counts.trivia <= 0) { // no question to protect with: everybody pays right away
    for (const [id, owed] of Object.entries(lr.pending)) pay(room, lr, id, owed);
    closeSpin(room);
    return;
  }
  lr.prompt = pickPrompt(room, rng, counts.trivia);
}

/** Somebody who owes chips answers the trivia: right = protected, wrong = pays now. */
export function answerPirinola(room: Room, playerId: string, choice: number, theme: Theme) {
  const lr = room.meta.pirinola.lastRoll;
  if (room.meta.game !== 'pirinola' || !lr || lr.resolved) throw new GameError('no-question', 'No hay una pregunta abierta.', 409);
  const owed = lr.pending[playerId];
  if (owed === undefined) throw new GameError('not-owing', lr.answers[playerId] ? 'Ya respondiste esta pregunta.' : 'Esta tirada no te cobra nada.', 409);
  const trivia = theme.trivia?.[lr.prompt];
  if (!trivia) throw new GameError('no-trivia', 'La pregunta ya no existe.');
  if (room.players[playerId].status !== 'ACTIVE') throw new GameError('paused', 'Estás en pausa.');
  if (!Number.isInteger(choice) || choice < 0 || choice >= trivia.opts.length) throw new GameError('bad-choice', 'Opción inválida.');
  const ok = choice === trivia.correct;
  lr.answers[playerId] = { choice, ok };
  delete lr.pending[playerId];
  if (ok) lr.effects[playerId] = 0; // protected
  else pay(room, lr, playerId, owed);
  if (Object.keys(lr.pending).length === 0) closeSpin(room);
}

/** The person who spun (or the host) closes the spin: whoever has not answered pays. */
export function continuePirinola(room: Room, actorId: string) {
  const lr = room.meta.pirinola.lastRoll;
  if (room.meta.game !== 'pirinola' || !lr || lr.resolved) throw new GameError('nothing-open', 'No hay nada pendiente.', 409);
  if (actorId !== lr.playerId && actorId !== room.meta.hostId) throw new GameError('forbidden', 'Solo quien giró o la persona anfitriona puede continuar.', 403);
  for (const [id, owed] of Object.entries(lr.pending)) pay(room, lr, id, owed);
  closeSpin(room);
}

function finishPirinola(room: Room) {
  const pi = room.meta.pirinola;
  pi.status = 'finished';
  pi.turnId = null;
  // leftover pot goes to nobody; ranking by chips among players that played (ACTIVE or PAUSED)
  const ranked = order(room)
    .filter((p) => p.status !== 'LEFT')
    .sort((a, b) => b.chips - a.chips || a.seat - b.seat);
  pi.podium = ranked.slice(0, 3).map((p) => p.id);
  ranked.slice(0, PIRINOLA_PODIUM_POINTS.length).forEach((p, i) => {
    // a paused player keeps chips but earns no points
    if (p.status === 'ACTIVE') p.score += PIRINOLA_PODIUM_POINTS[i];
  });
}
