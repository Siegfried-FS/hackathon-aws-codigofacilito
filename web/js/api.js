// Runtime config + guest authentication against Cognito (no SDK, plain fetch).
let cfg = null;
let token = null; // { idToken, exp }

export async function loadConfig() {
  const r = await fetch('/config.json', { cache: 'no-store' });
  if (!r.ok) throw new Error('config.json no disponible');
  cfg = await r.json();
  return cfg;
}

const rand = (n) => {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('');
};

async function idp(target, body) {
  const r = await fetch(`https://cognito-idp.${cfg.region}.amazonaws.com/`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-amz-json-1.1', 'x-amz-target': `AWSCognitoIdentityProviderService.${target}` },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.message || data.__type || 'auth'), { type: data.__type });
  return data;
}

function guest() {
  let g = null;
  try { g = JSON.parse(localStorage.getItem('arcade.guest') || 'null'); } catch { /* ignore */ }
  return g;
}

async function signIn(g) {
  if (cfg.local) { token = { idToken: `local-${g.username}`, exp: Date.now() + 3.6e6, sub: g.username }; return; }
  const res = await idp('InitiateAuth', {
    AuthFlow: 'USER_PASSWORD_AUTH', ClientId: cfg.userPoolClientId,
    AuthParameters: { USERNAME: g.username, PASSWORD: g.password },
  });
  const idToken = res.AuthenticationResult.IdToken;
  const payload = JSON.parse(atob(idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
  token = { idToken, exp: payload.exp * 1000, sub: payload.sub };
}

/** Creates the guest identity on first visit, then signs in. Identity lives in this browser. */
export async function ensureSession() {
  if (token && token.exp - Date.now() > 60_000) return token;
  let g = guest();
  if (!g) {
    g = { username: `g${rand(10)}`, password: `Aa1!${rand(12)}` };
    if (!cfg.local) await idp('SignUp', { ClientId: cfg.userPoolClientId, Username: g.username, Password: g.password });
    localStorage.setItem('arcade.guest', JSON.stringify(g));
  }
  await signIn(g);
  return token;
}
export const mySub = () => token?.sub;

/*
 * Return code: the random guest identity written as 44 hex digits, so a player can keep their
 * place in their rooms on another device. It holds no personal data. Format: 20 hex of the
 * username (without the leading "g") + 24 hex of the password (without the "Aa1!" prefix).
 */
const USER_HEX = 20;
const PASS_HEX = 24;
const PASS_PREFIX = 'Aa1!';

/** The room code goes first, so pasting the return code also says which room to open. */
export function returnCode(roomCode = '') {
  const g = guest();
  if (!g || !/^g[0-9a-f]{20}$/.test(g.username) || !g.password.startsWith(PASS_PREFIX)) return null;
  const hex = g.username.slice(1) + g.password.slice(PASS_PREFIX.length);
  if (!/^[0-9a-f]{44}$/.test(hex)) return null;
  const id = hex.match(/.{1,4}/g).join('-').toUpperCase();
  return /^[A-Z0-9]{6}$/.test(roomCode) ? `${roomCode}-${id}` : id;
}

/** Splits "ROOM12-XXXX-XXXX-..." (or the same without dashes) into the room code and the 44 hex digits. */
function parseReturnCode(code) {
  const raw = String(code || '').toUpperCase().trim();
  const parts = raw.split(/[^A-Z0-9]+/).filter(Boolean);
  let room = '';
  let rest = parts.join('');
  if (parts.length > 1 && parts[0].length === 6) { room = parts[0]; rest = parts.slice(1).join(''); }
  else if (rest.length === 6 + USER_HEX + PASS_HEX) { room = rest.slice(0, 6); rest = rest.slice(6); }
  return { room, hex: rest.toLowerCase() };
}

/**
 * Replaces this browser's identity with the one in the code. Signs in first, so a wrong code changes nothing.
 * Returns the room code carried by the return code ('' if the code has none).
 */
export async function restoreFromCode(code) {
  const { room, hex } = parseReturnCode(code);
  if (!/^[0-9a-f]{44}$/.test(hex)) throw new Error('Ese código no está completo. Cópialo otra vez desde "Mi código de regreso".');
  const g = { username: `g${hex.slice(0, USER_HEX)}`, password: `${PASS_PREFIX}${hex.slice(USER_HEX)}` };
  const previous = token;
  try {
    await signIn(g);
  } catch {
    token = previous;
    throw new Error('Ese código no corresponde a ningún jugador.');
  }
  localStorage.setItem('arcade.guest', JSON.stringify(g));
  return room;
}
/** Media (Polly audio, generated themes) lives on its own CloudFront domain. */
export const mediaUrl = (p) => (p.startsWith('/media/') ? `${cfg.mediaBase || ''}${p}` : p);

export class ApiError extends Error {
  constructor(status, body) { super(body?.message || `Error ${status}`); this.status = status; this.code = body?.error; }
}

export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'content-type': 'application/json' };
  if (auth) headers.authorization = (await ensureSession()).idToken;
  let r = await fetch(`${cfg.apiBase}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 401 && auth) {
    token = null;
    headers.authorization = (await ensureSession()).idToken;
    r = await fetch(`${cfg.apiBase}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(r.status, data);
  return data;
}
