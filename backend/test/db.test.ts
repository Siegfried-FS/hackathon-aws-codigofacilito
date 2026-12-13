import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { newRoom, addPlayer } from '../src/engine/rooms.js';
import { Theme } from '../src/engine/types.js';

process.env.LOCAL = '1'; // in-memory store: no AWS calls
const db = await import('../src/db.js');
const theme: Theme = JSON.parse(readFileSync(new URL('../../themes/aws-cloud/theme.json', import.meta.url), 'utf8'));
const DAY = 24 * 3600 * 1000;

describe('room quota', () => {
  it('lets one person create ROOMS_PER_DAY rooms a day, then answers 429', async () => {
    const t0 = Date.UTC(2026, 11, 12, 12);
    for (let i = 0; i < db.ROOMS_PER_DAY; i++) await db.takeRoomQuota('ana', t0);
    await expect(db.takeRoomQuota('ana', t0)).rejects.toMatchObject({ code: 'quota', status: 429 });
    await expect(db.takeRoomQuota('beto', t0)).resolves.toBeUndefined(); // the limit is per person
    await expect(db.takeRoomQuota('ana', t0 + DAY)).resolves.toBeUndefined(); // and resets the next day
  });
});

describe('room expiry', () => {
  it('unused rooms expire in 14 days, played rooms keep 180 days from the last write', () => {
    const now = 1_800_000_000_000;
    const room = newRoom('ABC234', theme.id, 'host', 'Ana', 1);
    addPlayer(room, 'p1', 'Beto', 1, theme);
    expect(db.ttlFor(room, now)).toBe(now / 1000 + 14 * 24 * 3600);
    room.players.p1.score = 3;
    expect(db.ttlFor(room, now)).toBe(now / 1000 + 180 * 24 * 3600);
    const loteria = newRoom('ZZZ222', theme.id, 'host', 'Ana', 1);
    loteria.meta.loteria.round = 1;
    expect(db.ttlFor(loteria, now)).toBe(now / 1000 + 180 * 24 * 3600);
  });
});
