export interface Card {
  id: number;
  name: string;
  category?: string;
  icon?: string; // small official icon, relative to themes/<id>/
  image?: string; // full card illustration (e.g. generated with Nova Canvas), relative to themes/<id>/
  rhyme: string;
  desc?: string; // one line about what the service or concept does; shown after the card is called
}
export interface Trivia { q: string; opts: string[]; correct: number; exp?: string }
export interface Level { id: string; name: string; cardIds: number[] }
export interface Theme {
  id: string;
  name: string;
  description: string;
  language: string;
  voice: { polly: string; engine: 'neural' | 'standard'; languageCode: string; alt?: string };
  levels: Level[];
  cards: Card[];
  roomNames?: string[]; // funny names handed out to rooms created without one
  challenges?: string[]; // icebreaker prompts (kept in the data, not used by the current rules)
  trivia?: Trivia[]; // Pirinola (to avoid paying) and Papalote questions
  // Same theme in other languages, by language code. Twins share card ids and trivia order, so players
  // in one room can each read it in their own language while the server validates the same moves.
  translations?: Record<string, string>;
}

export type PlayerStatus = 'ACTIVE' | 'PAUSED' | 'LEFT';
export type GameKind = 'loteria' | 'pirinola' | 'papalote' | 'deploy';
export const GAME_KINDS: GameKind[] = ['loteria', 'pirinola', 'papalote', 'deploy'];

export interface Player {
  id: string;
  nick: string;
  status: PlayerStatus;
  seat: number;
  score: number; // persistent ranking points of the room
  wins: number; // persistent loteria wins
  board: number[]; // loteria 4x4 board (card ids)
  chips: number; // pirinola chips of the current round
  joinedAt: number;
  kicked?: boolean; // removed by the host: cannot rejoin this room
  kiteBest?: number; // best Papalote score in this room
  kiteAt?: number; // last Papalote submission (rate limit)
}

export interface LoteriaState {
  status: 'idle' | 'playing' | 'finished';
  level: string;
  deck: number[]; // remaining cards, secret (never sent to clients)
  drawn: number[];
  winnerId: string | null;
  round: number;
}

export type PirinolaFace = 'toma1' | 'pon1' | 'toma2' | 'pon2' | 'todosPonen' | 'tomaTodo';
/**
 * One spin. "toma" faces (gain) are settled at once. "pon" faces (pay) are owed: each person in `pending` pays unless
 * they answer the trivia right. The turn only moves on once nothing is pending.
 */
export interface PirinolaRoll {
  playerId: string;
  face: PirinolaFace;
  kind: 'gain' | 'pay';
  effects: Record<string, number>; // chips changed so far, by player id (0 = protected)
  pending: Record<string, number>; // chips still owed, by player id
  answers: Record<string, { choice: number; ok: boolean }>; // trivia answers, one per person
  at: number;
  seq: number;
  prompt: number; // index into theme.trivia, -1 when nobody can protect themselves
  resolved: boolean;
}
export interface PirinolaState {
  status: 'idle' | 'playing' | 'finished';
  pot: number;
  turnId: string | null;
  turnsLeft: number;
  lastRoll: PirinolaRoll | null;
  usedPrompts: number[]; // trivia already asked this round, so questions do not repeat
  round: number;
  podium: string[];
}

/** One line of the shared deploy log: who tried what. */
export interface DeployLogEntry { by: string; kind: 'hit' | 'miss' | 'rhyme' | 'reveal'; letter?: string }
/**
 * "Deploy fallido": the room guesses an AWS service name letter by letter. Wrong letters break the pipeline.
 * `cardId` and `deck` are secret while a round is open: the view only sends the masked word.
 */
export interface DeployState {
  status: 'idle' | 'playing' | 'finished';
  round: number;
  rounds: number;
  cardId: number;
  deck: number[];
  guessed: string[]; // normalized letters already tried
  misses: number; // wrong letters plus hints
  hints: number;
  turnId: string | null;
  result: 'won' | 'lost' | null; // outcome of the current round, null while it is open
  winnerId: string | null; // who completed the word
  log: DeployLogEntry[];
  history: { cardId: number; result: 'won' | 'lost'; by: string | null }[];
}

export interface RoomMeta {
  code: string;
  name: string; // human name of the room, set by the host or picked at random from theme.roomNames
  themeId: string;
  hostId: string;
  narratorId: string;
  game: GameKind | null;
  createdAt: number;
  version: number;
  nextSeat: number;
  loteria: LoteriaState;
  pirinola: PirinolaState;
  deploy: DeployState;
}

export interface Room { meta: RoomMeta; players: Record<string, Player> }

export type Action =
  | { type: 'rename-room'; name: string }
  | { type: 'set-game'; game: GameKind; level?: string }
  | { type: 'start-round' }
  | { type: 'draw' }
  | { type: 'claim-loteria' }
  | { type: 'roll' }
  | { type: 'papalote-score'; score: number }
  | { type: 'deploy-guess'; letter: string }
  | { type: 'deploy-hint' }
  | { type: 'deploy-next' }
  | { type: 'pirinola-answer'; choice: number }
  | { type: 'pirinola-continue' }
  | { type: 'pause'; playerId?: string }
  | { type: 'resume'; playerId?: string }
  | { type: 'kick'; playerId: string }
  | { type: 'leave' }
  | { type: 'transfer-narrator'; playerId: string }
  | { type: 'reset-scores' };

export class GameError extends Error {
  constructor(public code: string, message: string, public status = 400) {
    super(message);
  }
}

export const MAX_PLAYERS = 16;
export const BOARD_SIZE = 16;
export const LOTERIA_WIN_POINTS = 10;
export const PIRINOLA_START_CHIPS = 10;
export const PIRINOLA_PODIUM_POINTS = [5, 3, 1];
export const PIRINOLA_TURNS_PER_PLAYER = 4;
export const DEPLOY_ROUNDS = 4; // services per match
export const DEPLOY_MAX_MISSES = 6; // the sixth miss rolls the stack back
export const DEPLOY_MAX_HINTS = 2; // 1: the rhyme, 2: reveal a letter. Each costs one attempt
export const DEPLOY_WIN_POINTS = 3; // room points for whoever completes the word
export const DEPLOY_MIN_LETTERS = 3; // shorter names (S3) are not fun to guess
export const DEPLOY_LOG_MAX = 14;
export const KITE_MAX_SCORE = 5000; // above this a client-side score is not credible
export const KITE_MIN_INTERVAL_MS = 3_000; // flood guard: one flight per player every 3 s
export const KITE_POINTS_CAP = 10; // room points per flight: floor(score / 20), max 10
