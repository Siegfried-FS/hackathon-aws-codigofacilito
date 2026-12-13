import { api, ApiError, returnCode } from './api.js';
import { lang } from './i18n.js';
import { $, confirmDialog, fa, h, toast } from './dom.js';
import { getNick, rememberRoom, setNick } from './home.js';
import { AudioFX, narrate, silence } from './audio.js';
import { GAMES, GAME_ORDER } from './games/catalog.js';
import * as loteria from './games/loteria.js';
import * as pirinola from './games/pirinola.js';
import * as papalote from './games/papalote.js';
import * as deploy from './games/deploy.js';

const MODULES = { loteria, pirinola, papalote, deploy };
const R = {
  code: null, theme: null, cards: new Map(), view: null, timer: null, root: null,
  mounted: null, mod: null, slots: null, narratedKey: null, busy: false, audioOn: false, renaming: false,
};

export function stopRoom() {
  clearTimeout(R.timer);
  R.timer = null;
  R.mod?.unmount?.();
  R.mod = null; R.mounted = null; R.slots = null; R.code = null; R.renaming = false;
  silence();
}

const audioKey = () => `arcade.audio.${R.code}`;
const nameOf = (id) => R.view?.players.find((p) => p.id === id)?.nick ?? 'alguien';

export async function renderRoom(root, code) {
  R.code = code; R.root = root; R.view = null; R.narratedKey = null;
  let nick = getNick();
  if (!nick) {
    // Someone who came back with a return code is already in this room: reuse the nickname they had.
    try {
      const v = await api(`/rooms/${code}`);
      if (v.me?.nick && v.me.status !== 'LEFT') { nick = v.me.nick; setNick(nick); }
    } catch { /* unknown room or no access: the join below reports it */ }
    if (R.code !== code) return;
  }
  if (!nick) {
    nick = await askNick(root, code);
    if (R.code !== code) return; // the person navigated away while the form was open
    setNick(nick);
    root.replaceChildren(h('p', { class: 'loading' }, fa('spinner fa-spin'), ' Entrando…'));
  }
  try {
    R.view = await api(`/rooms/${code}/join`, { method: 'POST', body: { nick } });
  } catch (e) {
    toast(e instanceof ApiError ? e.message : 'No se pudo entrar.', 'error');
    location.hash = '#/';
    return;
  }
  R.theme = await api(`/themes/${R.view.themeId}`, { auth: false });
  // Each person reads the room's theme in their own language when a translated twin exists. Twins share card
  // ids and trivia order, so the server validates the same moves; text the server sends (Deploy hints) is mapped.
  R.textMap = new Map();
  const twinId = R.theme.translations?.[lang];
  if (twinId && !String(R.theme.language || '').startsWith(lang)) {
    try {
      const twin = await api(`/themes/${twinId}`, { auth: false });
      const byId = new Map(twin.cards.map((c) => [c.id, c]));
      for (const c of R.theme.cards) {
        const o = byId.get(c.id);
        if (!o) continue;
        if (c.rhyme) R.textMap.set(c.rhyme, o.rhyme);
        if (c.desc) R.textMap.set(c.desc, o.desc);
      }
      R.theme = twin;
    } catch { /* keep the room's language */ }
  }
  R.cards = new Map(R.theme.cards.map((c) => [c.id, c]));
  rememberRoom(code, R.view.name, R.theme.name);
  // Host hears the narration by default; guests start muted to avoid echo when everyone is in the same room.
  const stored = localStorage.getItem(audioKey());
  R.audioOn = stored === null ? R.view.me.isHost : stored === '1';
  draw();
  schedule();
}

/** In-page nickname form (themed) for people who arrive through an invitation link. */
function askNick(root, code) {
  return new Promise((resolve) => {
    const input = h('input', { id: 'nick-in', class: 'ac-input', maxLength: 20, autocomplete: 'nickname', placeholder: 'Ej. NubeVeloz', 'aria-describedby': 'nick-in-hint' });
    const submit = (e) => {
      e.preventDefault();
      const v = input.value.trim().slice(0, 20);
      if (!v) { toast('Escribe tu apodo para entrar.', 'error'); input.focus(); return; }
      resolve(v);
    };
    root.replaceChildren(h('section', { class: 'section' }, h('div', { class: 'section-container narrow' },
      h('form', { class: 'community-card play-card', onsubmit: submit },
        h('h1', { class: 'play-title' }, fa('door-open'), ' Te invitaron a una sala'),
        h('p', { class: 'muted' }, 'Elige cómo te verán las demás personas. Lo recordaremos en este navegador.'),
        h('label', { for: 'nick-in' }, 'Tu apodo'), input, h('small', { id: 'nick-in-hint', class: 'muted small' }, 'Usa un apodo, no tu nombre completo. Lo ven las personas de la sala.'),
        h('button', { class: 'btn-primary full', type: 'submit' }, fa('right-to-bracket'), ' Entrar a la sala'),
        h('p', { class: 'muted small' }, '¿Ya jugabas en esta sala desde otro dispositivo? Ve al inicio y usa "¿Ya jugabas en otro dispositivo?" con tu código de regreso.'),
        h('a', { class: 'btn-back full center', href: '#/' }, fa('house'), ' Ir al inicio')))));
    input.focus();
  });
}

function schedule() {
  clearTimeout(R.timer);
  if (!R.code) return;
  R.timer = setTimeout(poll, document.hidden ? 8000 : 2000);
}

async function poll() {
  const code = R.code;
  if (!code) return;
  try {
    const v = await api(`/rooms/${code}?v=${R.view.version}`);
    if (code !== R.code) return;
    if (!v.unchanged) { R.view = v; draw(); }
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 403)) {
      toast(e.status === 404 ? 'La sala ya no existe.' : 'Ya no estás en esta sala.', 'error');
      location.hash = '#/';
      return;
    }
    // transient network errors: keep the last state and retry
  }
  schedule();
}

/** Sends an action. Returns true on success. */
async function act(type, extra = {}, { quiet = false } = {}) {
  if (R.busy && !quiet) return false;
  R.busy = true;
  try {
    const v = await api(`/rooms/${R.code}/action`, { method: 'POST', body: { type, ...extra } });
    if (!R.code) return false;
    R.view = v;
    draw();
    if (type === 'claim-loteria') { AudioFX.play('win'); toast('¡Lotería válida! +10 puntos.', 'win'); }
    return true;
  } catch (e) {
    toast(e instanceof ApiError ? e.message : 'No se pudo completar la acción.', e?.code === 'not-yet' ? 'info' : 'error');
    return false;
  } finally { R.busy = false; }
}

function toggleAudio() {
  R.audioOn = !R.audioOn;
  localStorage.setItem(audioKey(), R.audioOn ? '1' : '0');
  if (!R.audioOn) silence();
  else R.narratedKey = null; // replay the current card after a user gesture (browser autoplay rules)
  draw();
}

function ctx() {
  const v = R.view;
  return {
    view: v, theme: R.theme, cards: R.cards, act, nameOf, toggleAudio, audioOn: R.audioOn,
    tr: (s) => (s ? R.textMap.get(s) ?? s : s),
    isHost: v.me.isHost, isNarrator: v.narratorId === v.me.id,
  };
}

function draw() {
  if (!R.root || !R.view) return;
  if (!R.slots) {
    R.slots = { bar: h('div'), notice: h('div'), host: h('div'), game: h('div', { class: 'game-slot' }), side: h('aside', { class: 'room-side' }) };
    R.root.replaceChildren(h('section', { class: 'room-page' },
      R.slots.bar,
      h('div', { class: 'room-grid' }, h('div', { class: 'room-main' }, R.slots.notice, R.slots.host, R.slots.game), R.slots.side)));
  }
  const v = R.view;
  const c = ctx();
  if (!R.renaming) R.slots.bar.replaceChildren(roomBar(v));
  R.slots.notice.replaceChildren(v.me.status === 'PAUSED'
    ? h('div', { class: 'pause-notice' }, fa('circle-pause'), h('span', {}, 'Estás en pausa: no entras en turnos ni sumas puntos.'),
      h('button', { type: 'button', class: 'btn-game btn-game-accent', onclick: () => act('resume') }, fa('play'), ' Volver al juego'))
    : '');
  R.slots.host.replaceChildren(c.isHost ? hostPanel(v) : '');
  R.slots.side.replaceChildren(sidebar(v, c.isHost));

  if (R.mounted !== v.game) {
    R.mod?.unmount?.();
    R.mod = MODULES[v.game] || null;
    R.mounted = v.game;
    if (R.mod) R.mod.mount(R.slots.game, c);
    else R.slots.game.replaceChildren(waiting(c.isHost));
  } else R.mod?.update?.(c);

  maybeNarrate();
}

function roomBar(v) {
  const title = v.name || `Sala ${v.code}`;
  return h('div', { class: 'room-bar' },
    h('div', { class: 'room-id' },
      h('h1', { class: 'room-name', title, dataset: v.name ? { noI18n: '' } : null }, title),
      v.me.isHost ? h('button', { type: 'button', class: 'mini-btn', 'aria-label': 'Cambiar el nombre de la sala', title: 'Cambiar el nombre', onclick: startRename }, fa('pen')) : null,
      h('span', { class: 'chip code-chip', title: 'Código de invitación' }, fa('key'), h('b', { class: 'room-code small' }, v.code)),
      h('span', { class: 'chip' }, fa('layer-group'), ` ${R.theme.name}`)),
    h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn-secondary small', onclick: copyLink }, fa('link'), ' Copiar invitación'),
      h('button', { type: 'button', class: `btn-secondary small ${R.audioOn ? 'on' : ''}`, 'aria-pressed': String(R.audioOn), onclick: toggleAudio },
        fa(R.audioOn ? 'volume-high' : 'volume-xmark'), R.audioOn ? ' Audio activo' : ' Silencio'),
      h('button', { type: 'button', class: 'btn-back small', onclick: leave }, fa('arrow-right-from-bracket'), ' Salir')));
}

/** Host renames the room inline. The bar is not redrawn by polling while the field is open. */
function startRename() {
  R.renaming = true;
  const input = h('input', { class: 'ac-input name-edit', maxLength: 30, value: R.view.name || '', 'aria-label': 'Nombre de la sala', placeholder: 'Nombre de la sala' });
  const close = () => { R.renaming = false; if (R.view) R.slots.bar.replaceChildren(roomBar(R.view)); };
  const save = async (e) => {
    e.preventDefault();
    const name = input.value.trim();
    if (!name) { toast('Escribe un nombre para la sala.', 'error'); input.focus(); return; }
    if (name !== R.view.name && !(await act('rename-room', { name }))) return;
    close();
    rememberRoom(R.code, R.view.name, R.theme.name);
  };
  R.slots.bar.replaceChildren(h('form', { class: 'room-bar rename-bar', onsubmit: save },
    input,
    h('button', { type: 'submit', class: 'btn-primary small' }, fa('check'), ' Guardar'),
    h('button', { type: 'button', class: 'btn-back small', onclick: close }, 'Cancelar')));
  input.focus(); input.select();
}

function waiting(isHost) {
  return h('div', { class: 'game-workspace ac-panel center' },
    h('h2', { class: 'ac-game-title' }, fa('hourglass-half'), ' Esperando juego'),
    h('p', { class: 'muted' }, isHost ? 'Elige un juego en el panel de anfitrión.' : 'La persona anfitriona elegirá el juego. Comparte el código para que lleguen más personas.'));
}

function hostPanel(v) {
  const status = v.game === 'loteria' ? v.loteria.status : v.game === 'pirinola' ? v.pirinola.status : v.game === 'deploy' ? v.deploy.status : null;
  const playing = status === 'playing';
  const isDeploy = v.game === 'deploy';
  // Lotería starts from its own level picker; Pirinola and Deploy start from here
  const showStart = v.game === 'pirinola' || isDeploy || (v.game === 'loteria' && playing);
  return h('div', { class: 'host-panel' },
    h('div', { class: 'host-head' }, h('h2', {}, fa('crown'), ' Panel de anfitrión'),
      h('button', { type: 'button', class: 'btn-back small', onclick: async () => { if (await confirmDialog('Todas las personas vuelven a 0 puntos. Esto no se puede deshacer.', { title: '¿Reiniciar el marcador?', ok: 'Reiniciar', danger: true, icon: 'broom' })) act('reset-scores'); } }, fa('broom'), ' Reiniciar marcador')),
    h('div', { class: 'host-games', role: 'radiogroup', 'aria-label': 'Juego de la sala' },
      GAME_ORDER.map((id) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(v.game === id), class: `host-game ${v.game === id ? 'active' : ''}`,
        onclick: () => { if (v.game !== id) act('set-game', id === 'loteria' ? { game: id, level: v.loteria.level || undefined } : { game: id }); } },
      h('img', { src: GAMES[id].cover, alt: '', width: 56, height: 56 }), h('span', {}, GAMES[id].name)))),
    showStart ? h('button', { type: 'button', class: 'btn-game btn-game-accent full', onclick: async () => {
      const msg = isDeploy ? ['La partida actual se cancela y se eligen servicios nuevos.', '¿Empezar una partida nueva?'] : ['La ronda actual se cancela y se reparte de nuevo.', '¿Empezar una ronda nueva?'];
      if (!playing || await confirmDialog(msg[0], { title: msg[1], ok: 'Empezar', icon: 'play' })) act('start-round');
    } }, fa('play'), isDeploy ? (playing ? ' Nueva partida' : ' Iniciar partida') : (playing ? ' Nueva ronda' : ' Iniciar ronda')) : null);
}

function sidebar(v, isHost) {
  const ranked = [...v.players].sort((a, b) => (a.status === 'LEFT') - (b.status === 'LEFT') || b.score - a.score || a.nick.localeCompare(b.nick));
  const present = v.players.filter((p) => p.status !== 'LEFT').length;
  const row = (p, i) => {
    const mine = p.id === v.me.id;
    const tags = [p.isHost && ['crown', 'Anfitrión'], p.isNarrator && v.game === 'loteria' && ['bullhorn', 'Canta'],
      v.game === 'deploy' && v.deploy.status === 'playing' && v.deploy.result === null && v.deploy.turnId === p.id && ['keyboard', 'Su turno'], p.status === 'PAUSED' && ['circle-pause', 'En pausa'], p.status === 'LEFT' && ['arrow-right-from-bracket', 'Salió']].filter(Boolean);
    const done = v.deploy.history.filter((x) => x.by === p.id).length;
    const extra = v.game === 'pirinola' && v.pirinola.status !== 'idle' ? `${p.chips} fichas` : v.game === 'papalote' ? `Mejor vuelo ${p.kiteBest}`
      : v.game === 'deploy' ? `${done} ${done === 1 ? 'servicio completado' : 'servicios completados'}` : `${p.wins} loterías`;
    const controls = [];
    if (p.status !== 'LEFT' && (isHost || mine)) {
      controls.push(h('button', { type: 'button', class: 'mini-btn', onclick: () => act(p.status === 'PAUSED' ? 'resume' : 'pause', { playerId: p.id }) },
        fa(p.status === 'PAUSED' ? 'play' : 'pause'), p.status === 'PAUSED' ? ' Reanudar' : ' Pausar'));
    }
    if (isHost && !mine && p.status !== 'LEFT') {
      if (!p.isNarrator && v.game === 'loteria') controls.push(h('button', { type: 'button', class: 'mini-btn', onclick: () => act('transfer-narrator', { playerId: p.id }) }, fa('bullhorn'), ' Ceder narración'));
      controls.push(h('button', { type: 'button', class: 'mini-btn danger', onclick: async () => { if (await confirmDialog(`${p.nick} saldrá de la sala y no podrá volver a entrar.`, { title: `¿Retirar a ${p.nick}?`, ok: 'Retirar', danger: true, icon: 'user-xmark' })) act('kick', { playerId: p.id }); } }, fa('user-xmark'), ' Retirar'));
    }
    return h('li', { class: `score-row ${p.status.toLowerCase()} ${mine ? 'mine' : ''}` },
      h('span', { class: 'rank' }, p.status === 'LEFT' ? '-' : String(i + 1)),
      h('div', { class: 'who' }, h('b', {}, h('span', { dataset: { noI18n: '' } }, p.nick), mine ? ' (tú)' : ''),
        tags.length ? h('small', {}, tags.map(([ic, t]) => h('span', { class: 'tag-inline' }, fa(ic), ` ${t}`))) : h('small', {}, extra)),
      h('div', { class: 'pts' }, h('b', {}, String(p.score)), h('small', {}, 'pts')),
      controls.length ? h('div', { class: 'ctl' }, controls) : null);
  };
  return h('div', { class: 'community-card side-card' },
    h('h2', {}, fa('ranking-star'), ' Marcador de la sala'),
    h('p', { class: 'muted small' }, `${present}/16 personas · se guarda entre sesiones`),
    h('ol', { class: 'score-list' }, ranked.map(row)),
    h('div', { class: 'invite' }, h('small', {}, 'Código de invitación'), h('b', { class: 'room-code big' }, v.code),
      h('button', { type: 'button', class: 'btn-secondary small full', onclick: copyLink }, fa('copy'), ' Copiar enlace')),
    h('button', { type: 'button', class: 'btn-back small full', onclick: showReturnCode }, fa('key'), ' Mi código de regreso'));
}

async function showReturnCode() {
  const code = returnCode(R.code);
  if (!code) { toast('Este navegador todavía no tiene un código de regreso.', 'info'); return; }
  const copy = await confirmDialog(
    h('span', {}, 'Para seguir en otro celular o computadora: abre el sitio, toca "¿Ya jugabas en otro dispositivo?" y pega este código. Entras directo a esta sala con tu apodo y tus puntos. No tiene datos personales, pero quien lo tenga puede jugar como tú: no lo compartas.',
      h('code', { class: 'return-code' }, code)),
    { title: 'Tu código de regreso', ok: 'Copiar código', cancel: 'Cerrar', icon: 'key' });
  if (copy) navigator.clipboard?.writeText(code).then(() => toast('Código copiado. Guárdalo en un lugar seguro.'), () => toast(code));
}

function maybeNarrate() {
  const v = R.view;
  if (!R.audioOn || v.game !== 'loteria') return;
  const key = loteria.currentCardKey(v);
  if (!key || key === R.narratedKey) return;
  R.narratedKey = key;
  const card = R.cards.get(v.loteria.current);
  if (card) narrate(R.theme, card);
}

function copyLink() {
  const url = `${location.origin}/#/sala/${R.code}`;
  navigator.clipboard?.writeText(url).then(() => toast('Enlace copiado. Compártelo con tu grupo.'), () => toast(url));
}

async function leave() {
  if (!(await confirmDialog('Tu marcador se conserva si vuelves con este mismo navegador.', { title: '¿Salir de la sala?', ok: 'Salir', icon: 'arrow-right-from-bracket' }))) return;
  if (!R.view.me.isHost) await act('leave');
  location.hash = '#/';
}
