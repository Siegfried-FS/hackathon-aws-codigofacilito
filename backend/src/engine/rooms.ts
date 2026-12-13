import {
  Action, GAME_KINDS, GameError, KITE_MAX_SCORE, KITE_MIN_INTERVAL_MS, KITE_POINTS_CAP, MAX_PLAYERS, Player, Room, RoomMeta, Theme,
} from './types.js';
import { Rng, defaultRng } from './rng.js';
import { dealBoard, startLoteria, drawCard, claimLoteria } from './loteria.js';
import { advanceDeployTurn, deployView, guessLetter, hintDeploy, newDeployState, nextDeploy, startDeploy } from './deploy.js';
import { startPirinola, rollPirinola, advanceIfTurnInvalid, answerPirinola, continuePirinola } from './pirinola.js';

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L

export function generateCode(rng: Rng = defaultRng): string {
  let s = '';
  for (let i = 0; i < 6; i++) s += CODE_ALPHABET[Math.floor(rng() * CODE_ALPHABET.length)];
  return s;
}

export function clone<T>(x: T): T {
  return structuredClone(x);
}

export function newRoom(code: string, themeId: string, hostId: string, hostNick: string, now: number, name = ''): Room {
  const meta: RoomMeta = {
    code, name, themeId, hostId, narratorId: hostId, game: null, createdAt: now, version: 0, nextSeat: 1,
    loteria: { status: 'idle', level: '', deck: [], drawn: [], winnerId: null, round: 0 },
    pirinola: { status: 'idle', pot: 0, turnId: null, turnsLeft: 0, lastRoll: null, usedPrompts: [], round: 0, podium: [] },
    deploy: newDeployState(),
  };
  const room: Room = { meta, players: {} };
  addPlayer(room, hostId, hostNick, now);
  return room;
}

/** True once anybody actually played in the room (a round, a flight or a score). Unused rooms expire sooner. */
export function wasPlayed(room: Room): boolean {
  const m = room.meta;
  return m.loteria.round > 0 || m.pirinola.round > 0 || (m.deploy?.history?.length ?? 0) > 0 || (m.deploy?.status ?? 'idle') !== 'idle'
    || Object.values(room.players).some((p) => p.score > 0 || p.wins > 0 || (p.kiteBest ?? 0) > 0);
}

/** Room names are shown to everyone: strip control characters and angle brackets, collapse spaces, max 30 chars. */
export function cleanRoomName(name: unknown): string {
  return String(name ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 30);
}

/** A funny name from the theme (food, AWS services...). Empty when the theme has none. */
export function randomRoomName(theme: Theme, rng: Rng = defaultRng): string {
  const names = (theme.roomNames ?? []).map(cleanRoomName).filter(Boolean);
  return names.length ? names[Math.floor(rng() * names.length)] : '';
}

export function cleanNick(nick: unknown): string {
  const s = String(nick ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);
  if (!s) throw new GameError('bad-nick', 'Escribe un apodo (máx. 20 letras).');
  return s;
}

/** Adds or re-activates a player. Keeps persistent score on rejoin. */
export function addPlayer(room: Room, id: string, nick: string, now: number, theme?: Theme, rng: Rng = defaultRng): Player {
  const existing = room.players[id];
  if (existing) {
    if (existing.kicked) throw new GameError('kicked', 'La persona anfitriona te retiró de esta sala.', 403);
    existing.nick = cleanNick(nick);
    if (existing.status === 'LEFT') {
      const occupied = Object.values(room.players).filter((p) => p.status !== 'LEFT').length;
      if (occupied >= MAX_PLAYERS) throw new GameError('room-full', `La sala está llena (${MAX_PLAYERS} jugadores).`, 409);
      existing.status = 'ACTIVE'; // coming back after leaving; a PAUSED player stays paused on reload
    }
    return existing;
  }
  const occupied = Object.values(room.players).filter((p) => p.status !== 'LEFT').length;
  if (occupied >= MAX_PLAYERS) throw new GameError('room-full', `La sala está llena (${MAX_PLAYERS} jugadores).`, 409);
  const p: Player = {
    id, nick: cleanNick(nick), status: 'ACTIVE', seat: room.meta.nextSeat++, score: 0, wins: 0,
    board: [], chips: 0, joinedAt: now,
  };
  room.players[id] = p;
  if (theme && room.meta.loteria.status === 'playing') p.board = dealBoard(theme, room.meta.loteria.level, rng);
  if (room.meta.game === 'pirinola' && room.meta.pirinola.status === 'playing') p.chips = 10;
  return p;
}

function requireHost(room: Room, actorId: string) {
  if (room.meta.hostId !== actorId) throw new GameError('forbidden', 'Solo la persona anfitriona puede hacer esto.', 403);
}
function target(room: Room, id: string): Player {
  const p = room.players[id];
  if (!p) throw new GameError('no-player', 'Jugador no encontrado.', 404);
  return p;
}

/**
 * Applies one action. Mutates a clone and returns it with the ids of players that changed.
 * `meta` is always considered changed.
 */
export function applyAction(
  input: Room, actorId: string, action: Action, theme: Theme, now: number, rng: Rng = defaultRng,
): { room: Room; changed: Set<string> } {
  const room = clone(input);
  room.meta.deploy ??= newDeployState(); // rooms saved before Deploy existed
  const changed = new Set<string>();
  const actor = room.players[actorId];
  if (!actor || actor.status === 'LEFT') throw new GameError('not-in-room', 'No estás en esta sala.', 403);

  switch (action.type) {
    case 'rename-room': {
      requireHost(room, actorId);
      const name = cleanRoomName(action.name);
      if (!name) throw new GameError('bad-name', 'Escribe un nombre para la sala (máx. 30 letras).');
      room.meta.name = name;
      break;
    }
    case 'set-game': {
      requireHost(room, actorId);
      if (!GAME_KINDS.includes(action.game)) throw new GameError('bad-game', 'Ese juego no existe.');
      room.meta.game = action.game;
      if (action.game === 'loteria') {
        const level = action.level ?? theme.levels[0]?.id;
        if (!theme.levels.some((l) => l.id === level)) throw new GameError('bad-level', 'Nivel no existe.');
        room.meta.loteria.level = level!;
      }
      break;
    }
    case 'start-round': {
      requireHost(room, actorId);
      if (!room.meta.game) throw new GameError('no-game', 'Elige un juego primero.');
      if (room.meta.game === 'loteria') startLoteria(room, theme, rng);
      else if (room.meta.game === 'pirinola') startPirinola(room, rng);
      else if (room.meta.game === 'deploy') startDeploy(room, theme, rng);
      else throw new GameError('free-play', 'El Papalote no tiene rondas: cada quien vuela cuando quiera.');
      Object.keys(room.players).forEach((id) => changed.add(id));
      break;
    }
    case 'draw': {
      if (room.meta.narratorId !== actorId) throw new GameError('forbidden', 'Solo el narrador saca cartas.', 403);
      drawCard(room);
      break;
    }
    case 'claim-loteria': {
      claimLoteria(room, actorId);
      changed.add(actorId);
      break;
    }
    case 'roll': {
      // the face decides which list the prompt comes from (trivia for "toma", icebreaker otherwise)
      rollPirinola(room, actorId, rng, { trivia: theme.trivia?.length ?? 0 }, now);
      Object.keys(room.players).forEach((id) => changed.add(id));
      break;
    }
    case 'deploy-guess': {
      guessLetter(room, actorId, action.letter, theme);
      break;
    }
    case 'deploy-hint': {
      hintDeploy(room, actorId, theme, rng);
      break;
    }
    case 'deploy-next': {
      nextDeploy(room, actorId);
      break;
    }
    case 'pirinola-answer': {
      answerPirinola(room, actorId, Number(action.choice), theme);
      Object.keys(room.players).forEach((id) => changed.add(id));
      break;
    }
    case 'pirinola-continue': {
      continuePirinola(room, actorId);
      Object.keys(room.players).forEach((id) => changed.add(id));
      break;
    }
    case 'papalote-score': {
      // Single-player flight inside the room. The score is reported by the browser, so it is capped,
      // rate limited and converted to at most KITE_POINTS_CAP room points.
      if (room.meta.game !== 'papalote') throw new GameError('not-playing', 'La sala no está jugando Papalote.');
      if (actor.status !== 'ACTIVE') throw new GameError('paused', 'Estás en pausa; reanuda para sumar puntos.');
      const score = Math.floor(Number(action.score));
      if (!Number.isFinite(score) || score < 0 || score > KITE_MAX_SCORE) throw new GameError('bad-score', 'Puntaje inválido.');
      if (actor.kiteAt && now - actor.kiteAt < KITE_MIN_INTERVAL_MS) throw new GameError('too-fast', 'Espera unos segundos antes de registrar otro vuelo.', 429);
      actor.kiteAt = now;
      actor.kiteBest = Math.max(actor.kiteBest ?? 0, score);
      actor.score += Math.min(KITE_POINTS_CAP, Math.floor(score / 20));
      changed.add(actorId);
      break;
    }
    case 'pause':
    case 'resume': {
      const id = action.playerId ?? actorId;
      if (id !== actorId) requireHost(room, actorId);
      const p = target(room, id);
      if (p.status === 'LEFT') throw new GameError('left', 'Esa persona ya salió.');
      p.status = action.type === 'pause' ? 'PAUSED' : 'ACTIVE';
      changed.add(id);
      advanceIfTurnInvalid(room);
      advanceDeployTurn(room);
      break;
    }
    case 'kick':
    case 'leave': {
      const id = action.type === 'leave' ? actorId : action.playerId;
      if (id !== actorId) requireHost(room, actorId);
      if (id === room.meta.hostId) throw new GameError('host', 'La persona anfitriona no puede salir; cierra la sala o transfiere primero.');
      const p = target(room, id);
      p.status = 'LEFT';
      if (action.type === 'kick') p.kicked = true;
      changed.add(id);
      if (room.meta.narratorId === id) room.meta.narratorId = room.meta.hostId;
      advanceIfTurnInvalid(room);
      advanceDeployTurn(room);
      break;
    }
    case 'transfer-narrator': {
      requireHost(room, actorId);
      const p = target(room, action.playerId);
      if (p.status === 'LEFT') throw new GameError('left', 'Esa persona ya salió.');
      room.meta.narratorId = p.id;
      break;
    }
    case 'reset-scores': {
      requireHost(room, actorId);
      for (const p of Object.values(room.players)) { p.score = 0; p.wins = 0; changed.add(p.id); }
      break;
    }
    default:
      throw new GameError('bad-action', 'Acción desconocida.');
  }
  room.meta.version += 1;
  return { room, changed };
}

/** What a client may see. Never leaks the deck or other players' boards. */
export function viewFor(room: Room, viewerId: string, theme?: Theme) {
  const m = room.meta;
  const me = room.players[viewerId];
  const players = Object.values(room.players)
    .sort((a, b) => a.seat - b.seat)
    .map((p) => ({
      id: p.id, nick: p.nick, status: p.status, score: p.score, wins: p.wins, chips: p.chips, kiteBest: p.kiteBest ?? 0,
      isHost: p.id === m.hostId, isNarrator: p.id === m.narratorId,
    }));
  const lastDrawn = m.loteria.drawn[m.loteria.drawn.length - 1] ?? null;
  return {
    code: m.code,
    name: m.name ?? '', // rooms saved before names existed have none
    themeId: m.themeId,
    themeName: theme?.name,
    version: m.version,
    hostId: m.hostId,
    narratorId: m.narratorId,
    game: m.game,
    me: me ? { id: me.id, nick: me.nick, status: me.status, board: me.board, isHost: me.id === m.hostId } : null,
    players,
    loteria: {
      status: m.loteria.status,
      level: m.loteria.level,
      current: lastDrawn,
      drawn: m.loteria.drawn,
      remaining: m.loteria.deck.length,
      winnerId: m.loteria.winnerId,
      round: m.loteria.round,
    },
    deploy: deployView(room, theme),
    pirinola: {
      ...m.pirinola,
      // each person sees what they owe and their own answer; the others are only counted
      lastRoll: m.pirinola.lastRoll
        ? (({ answers, pending, ...lr }) => ({
          ...lr, kind: lr.kind ?? 'gain', effects: lr.effects ?? {}, resolved: lr.resolved ?? true,
          myOwed: pending?.[viewerId] ?? null, myAnswer: answers?.[viewerId] ?? null,
          answeredCount: Object.keys(answers ?? {}).length, waitingFor: Object.keys(pending ?? {}),
        }))(m.pirinola.lastRoll)
        : null,
    },
  };
}
