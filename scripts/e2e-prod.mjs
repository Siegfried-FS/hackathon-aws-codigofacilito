// End-to-end check against a deployed site, the way a judge would play it, but through the real API.
// Creates two guest players in Cognito, plays the four games and checks what the server allows and hides.
//
//   node scripts/e2e-prod.mjs [https://main.dxvgwnj4b88fe.amplifyapp.com] [--md docs/PRUEBAS-E2E.md]
//
// No AWS credentials needed: it uses only public endpoints, like a browser. It creates one room (TTL cleans it).
import { writeFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';

const args = process.argv.slice(2);
const SITE = (args.find((a) => a.startsWith('http')) ?? 'https://main.dxvgwnj4b88fe.amplifyapp.com').replace(/\/$/, '');
const mdIdx = args.indexOf('--md');
const MD = mdIdx >= 0 ? args[mdIdx + 1] : null;

const results = [];
let section = '';
const check = (name, ok, detail = '') => {
  results.push({ section, name, ok: !!ok, detail: String(detail).slice(0, 160) });
  console.log(`${ok ? 'PASA' : 'FALLA'}  ${section} · ${name}${detail ? `  (${detail})` : ''}`);
};
const step = (s) => { section = s; };

const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');

// ---------------------------------------------------------------- setup
const cfg = await (await fetch(`${SITE}/config.json`)).json();
const API = cfg.apiBase;
async function idp(target, body) {
  const r = await fetch(`https://cognito-idp.${cfg.region}.amazonaws.com/`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-amz-json-1.1', 'x-amz-target': `AWSCognitoIdentityProviderService.${target}` },
    body: JSON.stringify(body),
  });
  return { status: r.status, data: await r.json().catch(() => ({})) };
}
async function guest() {
  const username = `g${hex(10)}`; const password = `Aa1!${hex(12)}`;
  const up = await idp('SignUp', { ClientId: cfg.userPoolClientId, Username: username, Password: password });
  const auth = await idp('InitiateAuth', { AuthFlow: 'USER_PASSWORD_AUTH', ClientId: cfg.userPoolClientId, AuthParameters: { USERNAME: username, PASSWORD: password } });
  const token = auth.data.AuthenticationResult?.IdToken;
  const sub = token ? JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).sub : null;
  return { signup: up.status, token, sub };
}
async function call(path, { method = 'GET', body, token } = {}) {
  const headers = { 'content-type': 'application/json' };
  if (token) headers.authorization = token;
  const r = await fetch(`${API}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let data = {}; try { data = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, data, text, headers: r.headers };
}

// ---------------------------------------------------------------- 1. site and headers
step('Sitio');
const home = await fetch(`${SITE}/`);
check('la página carga', home.status === 200, `HTTP ${home.status}`);
for (const h of ['strict-transport-security', 'content-security-policy', 'x-frame-options', 'x-content-type-options']) {
  check(`cabecera ${h}`, home.headers.get(h), home.headers.get(h)?.slice(0, 60));
}
check('config.json apunta a la API, a Cognito y a CloudFront', API && cfg.userPoolClientId && cfg.mediaBase, `${new URL(API).host}`);

// ---------------------------------------------------------------- 2. API access rules
step('API');
const themes = await call('/themes');
check('las temáticas son públicas', themes.status === 200 && themes.data.themes?.length >= 2, `${themes.data.themes?.length} temáticas`);
const noAuth = await call('/rooms', { method: 'POST', body: { nick: 'x' } });
check('crear sala sin token se rechaza', noAuth.status === 401, `HTTP ${noAuth.status}`);
const fake = await call('/rooms', { method: 'POST', body: { nick: 'x' }, token: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4In0.firma-falsa' });
check('un token falsificado se rechaza', fake.status === 401, `HTTP ${fake.status}`);
const pre = await fetch(`${API}/rooms`, { method: 'OPTIONS', headers: { origin: SITE, 'access-control-request-method': 'POST', 'access-control-request-headers': 'authorization,content-type' } });
check('CORS permite llamar desde el sitio', pre.status < 300 && pre.headers.get('access-control-allow-origin'), `HTTP ${pre.status}`);

// ---------------------------------------------------------------- 3. guest identity
step('Identidad');
const A = await guest(); const B = await guest();
check('Cognito crea invitados sin correo', A.signup === 200 && B.signup === 200 && A.token && B.token, `SignUp ${A.signup}/${B.signup}`);
check('cada invitado tiene su propia identidad', A.sub && B.sub && A.sub !== B.sub);

// ---------------------------------------------------------------- 4. room
step('Sala');
const created = await call('/rooms', { method: 'POST', token: A.token, body: { nick: 'Anfitrión', themeId: 'aws-cloud' } });
const code = created.data.code;
check('el anfitrión crea una sala', created.status === 201 && /^[A-HJKMNP-Z2-9]{6}$/.test(code ?? ''), `código ${code}`);
const joined = await call(`/rooms/${code}/join`, { method: 'POST', token: B.token, body: { nick: '<b>Invitado</b>' } });
const bNick = joined.data.me?.nick ?? '';
check('el invitado entra con un apodo', joined.status === 200 && joined.data.players?.length === 2, `${joined.data.players?.length} jugadores`);
check('el apodo pierde el marcado HTML', bNick && !/[<>]/.test(bNick), `"${bNick}"`);
const missing = await call('/rooms/ZZZZ99', { token: A.token });
check('una sala que no existe da 404', missing.status === 404, `HTTP ${missing.status}`);
const act = (who, action) => call(`/rooms/${code}/action`, { method: 'POST', token: who.token, body: action });
const view = (who, v) => call(`/rooms/${code}${v !== undefined ? `?v=${v}` : ''}`, { token: who.token });
const notHost = await act(B, { type: 'set-game', game: 'loteria' });
check('solo el anfitrión elige el juego', notHost.status >= 400 && notHost.status < 500, `HTTP ${notHost.status}`);

// ---------------------------------------------------------------- 5. Lotería
step('Lotería');
await act(A, { type: 'set-game', game: 'loteria', level: 'cloud-practitioner' });
const started = await act(A, { type: 'start-round' });
check('el anfitrión reparte tableros', started.status === 200 && started.data.loteria?.status === 'playing');
const vb = (await view(B)).data;
const json = JSON.stringify(vb);
check('cada jugador recibe su tablero de 16', vb.me?.board?.length === 16 && new Set(vb.me.board).size === 16);
check('la vista no trae el mazo', !json.includes('"deck"'), `quedan ${vb.loteria?.remaining} cartas, sin ids`);
check('la vista no trae tableros ajenos', vb.players.every((p) => !('board' in p)));
const guestDraw = await act(B, { type: 'draw' });
check('solo el narrador canta', guestDraw.status >= 400 && guestDraw.status < 500, `HTTP ${guestDraw.status}`);
const drawn = await act(A, { type: 'draw' });
const card = drawn.data.loteria?.current;
check('el narrador canta una carta', drawn.status === 200 && Number.isInteger(card), `carta ${card}`);
const claim = await act(B, { type: 'claim-loteria' });
check('una "¡Lotería!" falsa se rechaza', claim.status === 409 && claim.data.error === 'not-yet', claim.data.message);
const poll = await view(B, (await view(B)).data.version);
check('el sondeo responde "sin cambios" cuando nada cambió', poll.status === 200 && poll.data.unchanged === true);

// ---------------------------------------------------------------- 6. Polly + S3 + CloudFront
step('Narración');
const n1 = await call('/narrate', { method: 'POST', token: A.token, body: { themeId: 'aws-cloud', cardId: card } });
check('Polly da una URL de audio para la carta', n1.status === 200 && n1.data.url?.startsWith('/media/audio/'), n1.data.url);
const n2 = await call('/narrate', { method: 'POST', token: A.token, body: { themeId: 'aws-cloud', cardId: card } });
check('la segunda vez sale de la caché de S3', n2.data.cached === true && n2.data.url === n1.data.url, `cached=${n2.data.cached}`);
const mp3 = await fetch(`${cfg.mediaBase}${n1.data.url}`);
check('CloudFront entrega el mp3', mp3.status === 200 && /audio\/mpeg/.test(mp3.headers.get('content-type') ?? ''), `${mp3.headers.get('content-type')}, ${mp3.headers.get('x-cache') ?? ''}`);
const host = new URL(cfg.mediaBase).host;
check('el audio viaja por HTTPS', cfg.mediaBase.startsWith('https://'), host);

// ---------------------------------------------------------------- 7. Deploy fallido
step('Deploy fallido');
await act(A, { type: 'set-game', game: 'deploy' });
const ds = await act(A, { type: 'start-round' });
const d = ds.data.deploy ?? {};
check('empieza la partida', ds.status === 200 && d.status === 'playing', `${d.rounds} servicios`);
check('la palabra llega como máscara', d.mask?.length > 0 && d.mask.every((c) => c === '_' || !/[A-Za-z0-9]/.test(c)), d.mask?.join(''));
check('la respuesta no viaja', d.answer === null && !JSON.stringify(ds.data).includes('"cardId"'));
const turn = d.turnId === A.sub ? A : B; const other = turn === A ? B : A;
const outOfTurn = await act(other, { type: 'deploy-guess', letter: 'E' });
check('fuera de turno no se juega', outOfTurn.status >= 400 && outOfTurn.status < 500, `HTTP ${outOfTurn.status}`);
const g1 = await act(turn, { type: 'deploy-guess', letter: 'E' });
check('quien tiene el turno adivina una letra', g1.status === 200 && g1.data.deploy.guessed.includes('E'), `errores ${g1.data.deploy?.misses}`);

// ---------------------------------------------------------------- 8. Pirinola
step('Pirinola');
await act(A, { type: 'set-game', game: 'pirinola' });
const ps = await act(A, { type: 'start-round' });
const chips0 = ps.data.players.reduce((s, p) => s + p.chips, 0) + ps.data.pirinola.pot;
check('empieza con fichas y bote', ps.status === 200 && ps.data.pirinola.status === 'playing', `${chips0} fichas en total`);
const roller = ps.data.pirinola.turnId === A.sub ? A : B;
const roll = await act(roller, { type: 'roll' });
const lr = roll.data.pirinola?.lastRoll;
check('quien tiene el turno gira', roll.status === 200 && lr?.face, `salió ${lr?.face}`);
const chips1 = roll.data.players.reduce((s, p) => s + p.chips, 0) + roll.data.pirinola.pot;
check('las fichas se conservan (nadie las inventa)', chips1 === chips0, `${chips0} → ${chips1}`);
check('las respuestas de otros no viajan', !('answers' in (lr ?? {})) && !('pending' in (lr ?? {})));

// ---------------------------------------------------------------- 9. Papalote
step('Papalote');
await act(A, { type: 'set-game', game: 'papalote' });
const cheat = await act(A, { type: 'papalote-score', score: 999999 });
check('un puntaje imposible se rechaza', cheat.status >= 400 && cheat.status < 500, `HTTP ${cheat.status}`);
const fly = await act(A, { type: 'papalote-score', score: 400 });
const me = fly.data.players?.find((p) => p.id === A.sub);
check('un vuelo real suma al marcador', fly.status === 200 && me?.kiteBest === 400, `mejor ${me?.kiteBest}, puntos ${me?.score}`);
const flood = await act(A, { type: 'papalote-score', score: 400 });
check('repetir el envío al instante se rechaza', flood.status >= 400 && flood.status < 500, `HTTP ${flood.status}`);

// ---------------------------------------------------------------- 10. theme made with Bedrock
step('Temática con Bedrock');
const ss = await call('/themes/sistema-solar');
check('la API sirve la temática Sistema solar', ss.status === 200 && ss.data.cards?.length === 24, `${ss.data.cards?.length} cartas, ${ss.data.trivia?.length} trivias`);
const art = ss.data.cards?.[6]?.image ? await fetch(`${SITE}/${ss.data.assetBase}${ss.data.cards[6].image}`) : null;
check('el sitio sirve sus ilustraciones', art?.status === 200 && /svg/.test(art.headers.get('content-type') ?? ''), art?.headers.get('content-type'));
const r2 = await call('/rooms', { method: 'POST', token: A.token, body: { nick: 'Astrónoma', themeId: 'sistema-solar' } });
const c2 = r2.data.code;
await call(`/rooms/${c2}/action`, { method: 'POST', token: A.token, body: { type: 'set-game', game: 'loteria' } });
const st2 = await call(`/rooms/${c2}/action`, { method: 'POST', token: A.token, body: { type: 'start-round' } });
check('se juega Lotería con esa temática', r2.status === 201 && st2.data.me?.board?.length === 16, `sala ${c2}`);
const dr2 = await call(`/rooms/${c2}/action`, { method: 'POST', token: A.token, body: { type: 'draw' } });
const nar2 = await call('/narrate', { method: 'POST', token: A.token, body: { themeId: 'sistema-solar', cardId: dr2.data.loteria?.current } });
const mp2 = nar2.data.url ? await fetch(`${cfg.mediaBase}${nar2.data.url}`) : null;
const nm = ss.data.cards?.find((c) => c.id === dr2.data.loteria?.current)?.name;
check('Polly canta una carta de esa temática', mp2?.status === 200, `${nm}: ${nar2.data.url}`);

// ---------------------------------------------------------------- report
const pass = results.filter((r) => r.ok).length;
console.log(`\n${pass}/${results.length} pasan · sala ${code}`);
if (MD) {
  const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
  const rows = results.map((r) => `| ${r.section} | ${r.name} | ${r.ok ? '✅' : '❌'} | ${r.detail.replace(/\|/g, '\\|')} |`).join('\n');
  writeFileSync(MD, `# Prueba de extremo a extremo contra producción

Generado por \`node scripts/e2e-prod.mjs --md ${MD}\` el ${now} UTC contra ${SITE}.

El script juega como un navegador: crea dos invitados en Cognito, abre una sala, juega los 4 juegos por la API real y revisa lo que el servidor permite y lo que oculta. No usa credenciales de AWS.

**Resultado: ${pass} de ${results.length} comprobaciones pasan.** Sala de prueba: \`${code}\` (se borra sola con TTL).

| Área | Comprobación | Resultado | Detalle |
|---|---|---|---|
${rows}
`);
  console.log(`informe: ${MD}`);
}
process.exit(pass === results.length ? 0 : 1);
