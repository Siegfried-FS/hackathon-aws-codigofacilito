import { BOARD_SIZE, GameError, LOTERIA_WIN_POINTS, Room, Theme } from './types.js';
import { Rng, shuffle } from './rng.js';

export function levelCards(theme: Theme, levelId: string): number[] {
  const level = theme.levels.find((l) => l.id === levelId);
  if (!level) throw new GameError('bad-level', 'Nivel no existe.');
  const known = new Set(theme.cards.map((c) => c.id));
  const ids = level.cardIds.filter((id) => known.has(id));
  if (ids.length < BOARD_SIZE) throw new GameError('level-too-small', `El nivel necesita al menos ${BOARD_SIZE} cartas.`);
  return ids;
}

export function dealBoard(theme: Theme, levelId: string, rng: Rng): number[] {
  return shuffle(levelCards(theme, levelId), rng).slice(0, BOARD_SIZE);
}

export function startLoteria(room: Room, theme: Theme, rng: Rng) {
  const l = room.meta.loteria;
  if (!l.level) l.level = theme.levels[0].id;
  const ids = levelCards(theme, l.level);
  l.deck = shuffle(ids, rng);
  l.drawn = [];
  l.winnerId = null;
  l.status = 'playing';
  l.round += 1;
  for (const p of Object.values(room.players)) {
    p.board = p.status === 'LEFT' ? [] : dealBoard(theme, l.level, rng);
  }
}

export function drawCard(room: Room): number {
  const l = room.meta.loteria;
  if (room.meta.game !== 'loteria' || l.status !== 'playing') throw new GameError('not-playing', 'No hay ronda de Lotería en curso.');
  const next = l.deck.shift();
  if (next === undefined) throw new GameError('deck-empty', 'Ya salieron todas las cartas.');
  l.drawn.push(next);
  return next;
}

/** Anti-cheat: the server checks the board against the cards really drawn. */
export function claimLoteria(room: Room, playerId: string) {
  const l = room.meta.loteria;
  const p = room.players[playerId];
  if (room.meta.game !== 'loteria' || l.status !== 'playing') throw new GameError('not-playing', 'No hay ronda en curso.');
  if (p.status !== 'ACTIVE') throw new GameError('paused', 'Estás en pausa; reanuda para jugar.');
  const drawn = new Set(l.drawn);
  const missing = p.board.filter((id) => !drawn.has(id)).length;
  if (p.board.length === 0 || missing > 0) {
    throw new GameError('not-yet', `Todavía no: te faltan ${missing} cartas por salir.`, 409);
  }
  l.status = 'finished';
  l.winnerId = playerId;
  p.score += LOTERIA_WIN_POINTS;
  p.wins += 1;
}
