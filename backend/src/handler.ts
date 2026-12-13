import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { randomInt } from 'node:crypto';
import { Action, GameError, Theme } from './engine/types.js';
import { addPlayer, applyAction, cleanNick, cleanRoomName, generateCode, newRoom, randomRoomName, viewFor } from './engine/rooms.js';
import { loadRoom, mutateRoom, saveRoom, takeRoomQuota } from './db.js';
import { builtInThemes, loadTheme } from './themes.js';
import { narrateCard } from './narrate.js';

type Event = APIGatewayProxyEventV2WithJWTAuthorizer;

const rngCode = () => { let i = 0; return () => { void i++; return randomInt(0, 1_000_000) / 1_000_000; }; };

const json = (status: number, body: unknown, headers: Record<string, string> = {}): APIGatewayProxyStructuredResultV2 => ({
  statusCode: status,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers },
  body: JSON.stringify(body),
});

const withAssetBase = (t: Theme) => ({ ...t, assetBase: `themes/${t.id}/` });

function body(event: Event): any {
  if (!event.body) return {};
  try {
    const raw = event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body;
    return JSON.parse(raw);
  } catch {
    throw new GameError('bad-json', 'JSON inválido.');
  }
}

const normCode = (c: string | undefined) => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);

export async function handler(event: Event): Promise<APIGatewayProxyStructuredResultV2> {
  try {
    const method = event.requestContext.http.method;
    const path = event.rawPath.replace(/^\/api/, '') || '/';
    const sub = event.requestContext.authorizer?.jwt?.claims?.sub as string | undefined;
    const now = Date.now();

    // ---- public: themes
    if (method === 'GET' && path === '/themes') {
      const list = [...builtInThemes().values()].map((t) => ({
        id: t.id, name: t.name, description: t.description, language: t.language, translations: t.translations ?? {}, cards: t.cards.length, levels: t.levels.map((l) => ({ id: l.id, name: l.name })),
      }));
      return json(200, { themes: list }, { 'cache-control': 'public, max-age=300' });
    }
    let m = path.match(/^\/themes\/([a-z0-9-]+)$/);
    if (method === 'GET' && m) {
      const t = await loadTheme(m[1]);
      return json(200, withAssetBase(t), { 'cache-control': 'public, max-age=300' });
    }

    if (!sub) throw new GameError('unauthorized', 'Inicia sesión.', 401);

    // ---- rooms
    if (method === 'POST' && path === '/rooms') {
      const b = body(event);
      const theme = await loadTheme(String(b.themeId ?? 'aws-cloud'));
      const nick = cleanNick(b.nick);
      await takeRoomQuota(sub, now);
      for (let attempt = 0; attempt < 5; attempt++) {
        const room = newRoom(generateCode(rngCode()), theme.id, sub, nick, now, cleanRoomName(b.name) || randomRoomName(theme, rngCode()));
        try {
          await saveRoom(room, null);
          return json(201, { code: room.meta.code });
        } catch (e) {
          if (!(e instanceof GameError && e.code === 'conflict')) throw e;
        }
      }
      throw new GameError('busy', 'No se pudo crear la sala, reintenta.', 503);
    }

    m = path.match(/^\/rooms\/([A-Za-z0-9]{6})(?:\/(join|action))?$/);
    if (m) {
      const code = normCode(m[1]);
      const sub2 = m[2];

      if (method === 'GET' && !sub2) {
        const room = await loadRoom(code);
        if (!room) throw new GameError('no-room', 'Sala no encontrada.', 404);
        const since = Number(event.queryStringParameters?.v ?? -1);
        if (since === room.meta.version && room.players[sub]) return json(200, { unchanged: true, version: since });
        const theme = await loadTheme(room.meta.themeId);
        return json(200, viewFor(room, sub, theme));
      }

      if (method === 'POST' && sub2 === 'join') {
        const b = body(event);
        const nick = cleanNick(b.nick);
        const theme0 = await loadRoom(code);
        if (!theme0) throw new GameError('no-room', 'Sala no encontrada.', 404);
        const theme = await loadTheme(theme0.meta.themeId);
        const view = await mutateRoom(code, (room) => {
          const r = structuredClone(room);
          addPlayer(r, sub, nick, now, theme);
          r.meta.version += 1;
          return { room: r, result: viewFor(r, sub, theme) };
        });
        return json(200, view);
      }

      if (method === 'POST' && sub2 === 'action') {
        const action = body(event) as Action;
        const first = await loadRoom(code);
        if (!first) throw new GameError('no-room', 'Sala no encontrada.', 404);
        const theme = await loadTheme(first.meta.themeId);
        const view = await mutateRoom(code, (room) => {
          const { room: next } = applyAction(room, sub, action, theme, now);
          return { room: next, result: viewFor(next, sub, theme) };
        });
        return json(200, view);
      }
    }

    if (process.env.LOCAL === '1' && path === '/narrate') {
      throw new GameError('offline', 'Polly no está disponible en modo local.', 503);
    }

    // ---- narration (Polly + S3 cache)
    if (method === 'POST' && path === '/narrate') {
      const b = body(event);
      const theme = await loadTheme(String(b.themeId));
      return json(200, await narrateCard(theme, Number(b.cardId), b.voice === 'alt'), { 'cache-control': 'private, max-age=3600' });
    }

    throw new GameError('not-found', 'Ruta no encontrada.', 404);
  } catch (e: any) {
    if (e instanceof GameError) return json(e.status, { error: e.code, message: e.message });
    console.error('unhandled', e);
    // degrade gracefully when Polly is unavailable (the browser voice takes over)
    const name = e?.name ?? '';
    if (/AccessDenied|ThrottlingException|ModelNotReady|ServiceUnavailable|ResourceNotFound|ValidationException/.test(name)) {
      return json(503, { error: 'service-unavailable', message: 'La voz no está disponible ahora. El juego sigue funcionando.' });
    }
    return json(500, { error: 'internal', message: 'Error interno.' });
  }
}
