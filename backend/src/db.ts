import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand, TransactWriteCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { GameError, Player, Room, RoomMeta } from './engine/types.js';
import { wasPlayed } from './engine/rooms.js';

const TABLE = process.env.TABLE_NAME ?? 'arcade';
export const ROOM_TTL_SECONDS = 180 * 24 * 3600; // rooms (and their ranking) live 180 days after last activity
export const UNUSED_ROOM_TTL_SECONDS = 14 * 24 * 3600; // a room nobody played in is cleaned up after 14 days
export const ROOMS_PER_DAY = 10; // new rooms one person may create per UTC day

export const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
});

// LOCAL=1 swaps DynamoDB for an in-memory Map so the whole app runs offline (npm run dev, tests).
const LOCAL = process.env.LOCAL === '1';
const mem = new Map<string, Record<string, any>[]>();

/** Expiry (epoch seconds) of a room item: DynamoDB TTL deletes it afterwards, so nobody has to clean up. */
export const ttlFor = (room: Room, nowMs = Date.now()) =>
  Math.floor(nowMs / 1000) + (wasPlayed(room) ? ROOM_TTL_SECONDS : UNUSED_ROOM_TTL_SECONDS);

const quotaMem = new Map<string, number>();
/** Counts one room creation for this person today. Throws 429 past ROOMS_PER_DAY. */
export async function takeRoomQuota(sub: string, nowMs = Date.now()): Promise<void> {
  const day = new Date(nowMs).toISOString().slice(0, 10);
  const tooMany = () => new GameError('quota', `Llegaste al límite de ${ROOMS_PER_DAY} salas nuevas por día. Vuelve mañana o usa una de tus salas recientes.`, 429);
  if (LOCAL) {
    const key = `${sub}#${day}`;
    const n = quotaMem.get(key) ?? 0;
    if (n >= ROOMS_PER_DAY) throw tooMany();
    quotaMem.set(key, n + 1);
    return;
  }
  try {
    await ddb.send(new UpdateCommand({
      TableName: TABLE,
      Key: { pk: `QUOTA#ROOMS#${sub}`, sk: `DAY#${day}` },
      UpdateExpression: 'ADD #c :one SET #t = :ttl',
      ConditionExpression: 'attribute_not_exists(#c) OR #c < :max',
      ExpressionAttributeNames: { '#c': 'count', '#t': 'ttl' },
      ExpressionAttributeValues: { ':one': 1, ':max': ROOMS_PER_DAY, ':ttl': Math.floor(nowMs / 1000) + 3 * 24 * 3600 },
    }));
  } catch (e: any) {
    if (e?.name === 'ConditionalCheckFailedException') throw tooMany();
    throw e;
  }
}

export async function loadRoom(code: string): Promise<Room | null> {
  const out = LOCAL ? { Items: mem.get(`ROOM#${code}`) ?? [] } : await ddb.send(new QueryCommand({
    TableName: TABLE, KeyConditionExpression: 'pk = :pk', ExpressionAttributeValues: { ':pk': `ROOM#${code}` },
  }));
  const items = out.Items ?? [];
  const metaItem = items.find((i) => i.sk === 'META');
  if (!metaItem) return null;
  const { pk: _pk, sk: _sk, ttl: _ttl, ...meta } = metaItem;
  const players: Record<string, Player> = {};
  for (const i of items) {
    if (typeof i.sk === 'string' && i.sk.startsWith('PLAYER#')) {
      const { pk: _a, sk: _b, ttl: _c, ...p } = i;
      players[p.id] = p as Player;
    }
  }
  return { meta: meta as RoomMeta, players };
}

/**
 * Writes meta + all players atomically. Optimistic lock on meta.version:
 * `expectedVersion` is the version we read (null for brand-new rooms).
 */
export async function saveRoom(room: Room, expectedVersion: number | null) {
  const t = ttlFor(room);
  const pk = `ROOM#${room.meta.code}`;
  const metaPut = {
    TableName: TABLE,
    Item: { pk, sk: 'META', ...room.meta, ttl: t },
    ...(expectedVersion === null
      ? { ConditionExpression: 'attribute_not_exists(pk)' }
      : { ConditionExpression: '#v = :v', ExpressionAttributeNames: { '#v': 'version' }, ExpressionAttributeValues: { ':v': expectedVersion } }),
  };
  const items = [
    { Put: metaPut },
    ...Object.values(room.players).map((p) => ({ Put: { TableName: TABLE, Item: { pk, sk: `PLAYER#${p.id}`, ...p, ttl: t } } })),
  ];
  if (LOCAL) {
    const cur = mem.get(pk);
    const curVersion = cur?.find((i) => i.sk === 'META')?.version;
    if (expectedVersion === null ? cur !== undefined : curVersion !== expectedVersion) throw new GameError('conflict', 'Conflicto de versión, reintenta.', 409);
    mem.set(pk, items.map((i) => structuredClone((i.Put as any).Item)));
    return;
  }
  try {
    await ddb.send(new TransactWriteCommand({ TransactItems: items }));
  } catch (e: any) {
    if (e?.name === 'TransactionCanceledException') throw new GameError('conflict', 'Conflicto de versión, reintenta.', 409);
    throw e;
  }
}

/** Run `fn` against the latest room state, retrying on version conflicts. */
export async function mutateRoom<T>(
  code: string,
  fn: (room: Room) => { room: Room; result: T },
  attempts = 4,
): Promise<T> {
  for (let i = 0; i < attempts; i++) {
    const current = await loadRoom(code);
    if (!current) throw new GameError('no-room', 'Sala no encontrada.', 404);
    const { room, result } = fn(current);
    try {
      await saveRoom(room, current.meta.version);
      return result;
    } catch (e) {
      if (e instanceof GameError && e.code === 'conflict' && i < attempts - 1) continue;
      throw e;
    }
  }
  throw new GameError('conflict', 'Sala ocupada, reintenta.', 409);
}

