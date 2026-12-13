import {
  Card, DEPLOY_LOG_MAX, DEPLOY_MAX_HINTS, DEPLOY_MAX_MISSES, DEPLOY_MIN_LETTERS, DEPLOY_ROUNDS, DEPLOY_WIN_POINTS,
  DeployState, GameError, Room, Theme,
} from './types.js';
import { Rng } from './rng.js';
import { activePlayers, nextActiveAfter } from './pirinola.js';

export function newDeployState(): DeployState {
  return {
    status: 'idle', round: 0, rounds: 0, cardId: 0, deck: [], guessed: [], misses: 0, hints: 0,
    turnId: null, result: null, winnerId: null, log: [], history: [],
  };
}

/** Rooms saved before this game existed have no deploy state. */
export function deployOf(room: Room): DeployState {
  room.meta.deploy ??= newDeployState();
  return room.meta.deploy;
}

/** The word to guess: the service name without the "Amazon" / "AWS" prefix everybody would type first. */
export function wordOf(card: Card): string {
  return card.name.replace(/^(Amazon|AWS)\s+/i, '').trim();
}
/** A-Z and 0-9 only: accents and case do not matter, so "Ñ" is typed as N. */
export function normChar(ch: string): string {
  return ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
}
export const isLetter = (ch: string) => /^[A-Z0-9]$/.test(normChar(ch));
export function lettersOf(word: string): Set<string> {
  return new Set([...word].map(normChar).filter((c) => /^[A-Z0-9]$/.test(c)));
}
const countLetters = (word: string) => [...word].filter(isLetter).length;

export function eligibleCards(theme: Theme): Card[] {
  return theme.cards.filter((c) => countLetters(wordOf(c)) >= DEPLOY_MIN_LETTERS);
}

function currentCard(room: Room, theme: Theme): Card {
  const card = theme.cards.find((c) => c.id === deployOf(room).cardId);
  if (!card) throw new GameError('no-word', 'No hay una palabra en juego.');
  return card;
}

function beginRound(d: DeployState) {
  d.guessed = []; d.misses = 0; d.hints = 0; d.result = null; d.winnerId = null; d.log = [];
}
function pushLog(d: DeployState, e: DeployState['log'][number]) {
  d.log.push(e);
  if (d.log.length > DEPLOY_LOG_MAX) d.log.splice(0, d.log.length - DEPLOY_LOG_MAX);
}

export function startDeploy(room: Room, theme: Theme, rng: Rng) {
  const act = activePlayers(room);
  if (act.length < 1) throw new GameError('need-players', 'Se necesita al menos una persona activa.');
  const pool = eligibleCards(theme).map((c) => c.id);
  if (pool.length < 1) throw new GameError('no-words', 'Esta temática no tiene nombres que se puedan adivinar.');
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const picked = pool.slice(0, DEPLOY_ROUNDS);
  const d = deployOf(room);
  d.status = 'playing';
  d.rounds = picked.length;
  d.round = 1;
  d.cardId = picked[0];
  d.deck = picked.slice(1);
  d.history = [];
  d.turnId = act[0].id;
  beginRound(d);
}

function requireTurn(room: Room, actorId: string): DeployState {
  const d = deployOf(room);
  if (room.meta.game !== 'deploy' || d.status !== 'playing') throw new GameError('not-playing', 'No hay una partida de Deploy en curso.');
  if (d.result !== null) throw new GameError('round-over', 'Esta ronda ya terminó.', 409);
  if (d.turnId !== actorId) throw new GameError('not-your-turn', 'No es tu turno.', 409);
  if (room.players[actorId].status !== 'ACTIVE') throw new GameError('paused', 'Estás en pausa.');
  return d;
}

export function guessLetter(room: Room, actorId: string, raw: unknown, theme: Theme) {
  const d = requireTurn(room, actorId);
  const letter = normChar(String(raw ?? '').trim());
  if (!/^[A-Z0-9]$/.test(letter)) throw new GameError('bad-letter', 'Elige una letra o un número.');
  if (d.guessed.includes(letter)) throw new GameError('already-tried', 'Esa letra ya se probó.', 409);
  const word = wordOf(currentCard(room, theme));
  const need = lettersOf(word);
  d.guessed.push(letter);
  const hit = need.has(letter);
  if (!hit) d.misses += 1;
  pushLog(d, { by: actorId, kind: hit ? 'hit' : 'miss', letter });

  if ([...need].every((l) => d.guessed.includes(l))) {
    d.result = 'won';
    d.winnerId = actorId;
    room.players[actorId].score += DEPLOY_WIN_POINTS;
    d.history.push({ cardId: d.cardId, result: 'won', by: actorId });
  } else if (d.misses >= DEPLOY_MAX_MISSES) {
    d.result = 'lost';
    d.history.push({ cardId: d.cardId, result: 'lost', by: null });
  } else {
    d.turnId = nextActiveAfter(room, actorId)?.id ?? actorId;
  }
}

/** Hint 1 shows the rhyme, hint 2 reveals a letter. Each costs one attempt and never ends the round by itself. */
export function hintDeploy(room: Room, actorId: string, theme: Theme, rng: Rng) {
  const d = requireTurn(room, actorId);
  if (d.hints >= DEPLOY_MAX_HINTS) throw new GameError('no-hints', 'Ya usaste las dos pistas.', 409);
  if (d.misses + 1 >= DEPLOY_MAX_MISSES) throw new GameError('no-attempts', 'Si pides una pista se rompe el despliegue. Arriesga una letra.', 409);
  if (d.hints === 0) {
    d.hints = 1;
    pushLog(d, { by: actorId, kind: 'rhyme' });
  } else {
    const left = [...lettersOf(wordOf(currentCard(room, theme)))].filter((l) => !d.guessed.includes(l));
    if (left.length <= 1) throw new GameError('one-left', 'Solo falta una letra: ¡tú puedes!', 409);
    const pick = left[Math.floor(rng() * left.length)];
    d.guessed.push(pick);
    d.hints = 2;
    pushLog(d, { by: actorId, kind: 'reveal', letter: pick });
  }
  d.misses += 1;
}

/** Any active person moves the room to the next service (or to the final summary). */
export function nextDeploy(room: Room, actorId: string) {
  const d = deployOf(room);
  if (room.meta.game !== 'deploy' || d.status !== 'playing') throw new GameError('not-playing', 'No hay una partida de Deploy en curso.');
  if (d.result === null) throw new GameError('round-open', 'Primero termina este servicio.', 409);
  if (room.players[actorId].status !== 'ACTIVE') throw new GameError('paused', 'Estás en pausa.');
  const next = d.deck.shift();
  if (next === undefined) { d.status = 'finished'; d.turnId = null; return; }
  d.round += 1;
  d.cardId = next;
  beginRound(d);
  d.turnId = nextActiveAfter(room, d.turnId)?.id ?? actorId;
}

/** If the turn holder paused or left, hand the turn to the next active person. */
export function advanceDeployTurn(room: Room) {
  const d = room.meta.deploy;
  if (!d || d.status !== 'playing' || d.result !== null) return;
  const cur = d.turnId ? room.players[d.turnId] : null;
  if (!cur || cur.status !== 'ACTIVE') d.turnId = nextActiveAfter(room, d.turnId)?.id ?? null;
}

/** What a client may see. The word is only revealed once the round is over. */
export function deployView(room: Room, theme?: Theme) {
  const d = deployOf(room);
  const card = theme?.cards.find((c) => c.id === d.cardId);
  const word = card ? wordOf(card) : '';
  const reveal = d.result !== null;
  const tried = new Set(d.guessed);
  const cardOf = (id: number) => theme?.cards.find((x) => x.id === id);
  const nameOf = (id: number) => { const c = cardOf(id); return c ? wordOf(c) : '?'; };
  return {
    status: d.status, round: d.round, rounds: d.rounds, maxMisses: DEPLOY_MAX_MISSES, maxHints: DEPLOY_MAX_HINTS,
    misses: d.misses, hints: d.hints, turnId: d.turnId, result: d.result, winnerId: d.winnerId,
    guessed: [...d.guessed],
    mask: d.status === 'idle' ? [] : [...word].map((ch) => (!isLetter(ch) || reveal || tried.has(normChar(ch)) ? ch : '_')),
    category: d.status === 'idle' ? null : card?.category ?? null,
    rhyme: d.hints >= 1 ? card?.rhyme ?? null : null,
    answer: reveal ? word : null,
    about: reveal ? card?.desc ?? null : null, // what the service does, shown once the round is over
    log: [...d.log],
    history: d.history.map((h) => ({ name: nameOf(h.cardId), desc: cardOf(h.cardId)?.desc ?? null, result: h.result, by: h.by })),
  };
}
