import { fa, h } from '../dom.js';
import { getVoice, setVoice, VOICES, AudioFX } from '../audio.js';
import { lotCard } from './card.js';
import { celebrate } from '../fx.js';

// Lotería in a room. Screens: level cards, narrator ("cantador") display with subtitles and
// voice presets, and the 4x4 board where players place a bean on each card. The server deals and validates.
const AUTO_MS = 9000; // automatic caller cadence
let auto = false;
let timer = null;
let slot = null;
let lastStatus = null; // to celebrate only when a round turns finished, not on every redraw

const marksKey = (c) => `arcade.marks.${c.view.code}.${c.view.loteria.round}`;
const loadMarks = (c) => { try { return new Set(JSON.parse(localStorage.getItem(marksKey(c)) || '[]')); } catch { return new Set(); } };

function syncAuto(c) {
  const l = c.view.loteria;
  const should = auto && c.isNarrator && l.status === 'playing' && l.remaining > 0;
  if (should && !timer) timer = setInterval(() => c.act('draw'), AUTO_MS);
  if (!should && timer) { clearInterval(timer); timer = null; if (l.remaining === 0) auto = false; }
}

export function mount(el, c) { slot = el; update(c); }
export function unmount() { clearInterval(timer); timer = null; auto = false; slot = null; lastStatus = null; }

export function update(c) {
  if (!slot) return;
  const l = c.view.loteria;
  syncAuto(c);
  if (lastStatus === 'playing' && l.status === 'finished' && l.winnerId) celebrate();
  lastStatus = l.status;
  if (l.status === 'idle') { slot.replaceChildren(setup(c)); return; }
  slot.replaceChildren(...[
    l.status === 'finished' ? winner(c) : null,
    l.status === 'finished' && c.isHost ? setup(c, true) : null,
    c.isNarrator ? narrator(c) : null,
    board(c),
    drawnStrip(c),
    rulesBox(),
  ].filter(Boolean));
}

// One instance, reused on every redraw, so it stays open while the board refreshes.
let rules = null;
function rulesBox() {
  return rules ??= h('details', { class: 'rules-box' },
    h('summary', {}, fa('circle-question'), ' ¿Nunca has jugado Lotería? Así se juega'),
    h('ul', {},
      h('li', {}, h('b', {}, 'Tu tablero: '), 'cada quien recibe 16 cartas distintas. El servidor las reparte.'),
      h('li', {}, h('b', {}, 'El canto: '), 'quien narra saca una carta y se canta su frase y su nombre. La frase dice qué hace el servicio con un chiste.'),
      h('li', {}, h('b', {}, 'Marcar: '), 'si esa carta está en tu tablero, tócala para ponerle un frijol.'),
      h('li', {}, h('b', {}, '¡Lotería!: '), 'cuando tengas las 16 marcadas, pulsa el botón. El servidor revisa que todas hayan salido de verdad.'),
      h('li', {}, h('b', {}, 'Puntos: '), 'quien gana suma +10 puntos de sala. Si alguien canta antes de tiempo, solo se le avisa cuántas le faltan.')));
}

function levelCard(c, lv, active) {
  return h('button', { type: 'button', class: `level-card ac-level ${active ? 'active' : ''}`, 'aria-pressed': String(active),
    onclick: () => c.act('set-game', { game: 'loteria', level: lv.id }) },
    h('div', { class: 'ac-level-head' },
      h('span', { class: 'ac-level-icon' }, fa(lv.cardIds.length < 50 ? 'graduation-cap' : 'layer-group')),
      h('div', {}, h('b', {}, lv.name), h('small', {}, `${lv.cardIds.length} cartas`)),
      active ? h('span', { class: 'badge-ok' }, fa('check'), ' Elegido') : null));
}

function setup(c, after = false) {
  const levels = c.theme.levels;
  if (!c.isHost) {
    return h('div', { class: 'game-workspace ac-panel center' },
      h('h2', { class: 'ac-game-title' }, fa('table-cells'), ' Lotería ', h('span', {}, c.theme.name)),
      h('p', { class: 'muted' }, 'Esperando a que la persona anfitriona elija el nivel e inicie la ronda. Tu tablero llegará solo.'),
      rulesBox());
  }
  return h('div', { class: 'game-workspace ac-panel' },
    h('h2', { class: 'ac-game-title' }, fa('graduation-cap'), after ? ' Siguiente ronda: elige el nivel' : ' Elige el nivel de estudio'),
    h('p', { class: 'muted' }, 'Los tableros se arman con las cartas del nivel. Tú cantas las cartas o le cedes la narración a alguien del marcador.'),
    h('div', { class: 'ac-levels' }, levels.map((lv) => levelCard(c, lv, lv.id === (c.view.loteria.level || levels[0].id)))),
    h('button', { class: 'btn-game btn-game-accent full', type: 'button', onclick: () => c.act('start-round') }, fa('play'), ' Repartir tableros e iniciar'),
    rulesBox());
}

function narrator(c) {
  const l = c.view.loteria;
  const cur = l.current ? c.cards.get(l.current) : null;
  const total = l.drawn.length + l.remaining;
  const voiceRow = h('div', { class: 'voice-row', role: 'group', 'aria-label': 'Voz del cantador' },
    ...VOICES.map((v) => h('button', { type: 'button', class: `btn-game btn-game-secondary voice-preset-card ${getVoice() === v.id ? 'active' : ''}`, 'aria-pressed': String(getVoice() === v.id),
      onclick: () => { setVoice(v.id); update(c); } }, fa(v.icon), ` ${v.label}`)),
    h('button', { type: 'button', class: `btn-game btn-game-secondary voice-preset-card ${c.audioOn ? '' : 'active'}`, 'aria-pressed': String(!c.audioOn), onclick: c.toggleAudio },
      fa(c.audioOn ? 'volume-high' : 'volume-xmark'), c.audioOn ? ' Con voz' : ' Silencioso'));
  return h('div', { class: 'game-workspace ac-panel narrator' },
    h('div', { class: 'narrator-head' },
      h('span', { class: 'chip' }, fa('bullhorn'), ' Eres quien canta'),
      h('span', { class: 'chip' }, `Cartas cantadas: ${l.drawn.length} / ${total}`)),
    h('div', { class: 'loteria-subtitle-banner' }, cur ? h('p', {}, h('em', {}, `"${cur.rhyme}"`), ' ', h('strong', {}, `¡${cur.name}!`)) : h('p', {}, 'Presiona ', h('strong', {}, 'Cantar carta'), ' para empezar.'),
      cur?.desc ? h('p', { class: 'card-fact' }, fa('lightbulb'), ` ${cur.desc}`) : null),
    h('div', { class: 'caller-wrap' }, cur ? lotCard(c.theme, cur, { size: 'xl' }) : h('div', { class: 'lot-card lot-xl lot-back' }, fa('cloud'), h('span', { class: 'lot-name' }, '¡Listos!'))),
    voiceRow,
    h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn-game btn-game-accent grow', disabled: l.status !== 'playing' || l.remaining === 0, onclick: () => { AudioFX.play('click'); c.act('draw'); } }, fa('forward'), ' Cantar carta'),
      h('button', { type: 'button', class: `btn-game btn-game-secondary grow ${auto ? 'active' : ''}`, 'aria-pressed': String(auto), disabled: l.status !== 'playing',
        onclick: () => { auto = !auto; update(c); } }, fa(auto ? 'pause' : 'stopwatch'), auto ? ' Pausar automático' : ' Automático cada 9 s')));
}

function board(c) {
  const l = c.view.loteria;
  const me = c.view.me;
  const cur = l.current ? c.cards.get(l.current) : null;
  if (!me.board.length) {
    return h('div', { class: 'game-workspace ac-panel center' }, h('p', { class: 'muted' }, 'Entraste a media ronda: tu tablero llegará en la siguiente.'));
  }
  const marks = loadMarks(c);
  const cells = me.board.map((id) => {
    const card = c.cards.get(id);
    const btn = h('button', { type: 'button', class: `board-cell ac-cell ${marks.has(id) ? 'marked' : ''}`, 'aria-pressed': String(marks.has(id)), 'aria-label': card.name,
      onclick: () => {
        const m = loadMarks(c);
        m.has(id) ? m.delete(id) : (m.add(id), AudioFX.play('pop'));
        localStorage.setItem(marksKey(c), JSON.stringify([...m]));
        btn.classList.toggle('marked', m.has(id)); btn.setAttribute('aria-pressed', String(m.has(id)));
        count.textContent = `${m.size}/16`;
      } }, lotCard(c.theme, card, { size: 'sm' }), h('span', { class: 'frijol', 'aria-hidden': 'true' }));
    return btn;
  });
  const count = h('span', { class: 'chip' }, `${marks.size}/16`);
  return h('div', { class: 'game-workspace ac-panel' },
    h('div', { class: 'board-head' },
      h('div', {},
        h('h2', { class: 'ac-game-title' }, fa('table-cells'), ` Tu tablero · ronda ${l.round}`),
        h('p', { class: 'muted' }, `Canta: ${c.nameOf(c.view.narratorId)}. Toca cada carta para poner tu frijol.`)),
      !c.isNarrator ? h('aside', { class: 'active-card', 'aria-live': 'polite', 'aria-label': 'Carta activa' },
        h('small', {}, l.drawn.length ? `Carta ${l.drawn.length}` : 'Carta activa'),
        cur ? lotCard(c.theme, cur, { size: 'md' }) : h('div', { class: 'lot-card lot-md lot-back' }, fa('cloud')),
        cur ? h('p', { class: 'rhyme' }, cur.rhyme) : null,
        cur?.desc ? h('p', { class: 'card-fact' }, fa('lightbulb'), ` ${cur.desc}`) : null) : null),
    h('div', { class: 'loteria-board-grid ac-board', role: 'group', 'aria-label': 'Tablero de 4 por 4' }, cells),
    h('div', { class: 'row' },
      count,
      l.status === 'playing' ? h('button', { type: 'button', class: 'btn-game btn-game-accent grow big', onclick: () => c.act('claim-loteria') }, fa('crown'), ' ¡Lotería!') : null));
}

function drawnStrip(c) {
  const l = c.view.loteria;
  if (!l.drawn.length) return null;
  const last = l.drawn.slice(-12).reverse();
  return h('div', { class: 'game-workspace ac-panel' },
    h('h3', { class: 'ac-sub' }, fa('clock-rotate-left'), ` Ya salieron (${l.drawn.length})`),
    h('div', { class: 'drawn-strip' }, last.map((id) => lotCard(c.theme, c.cards.get(id), { size: 'xs' }))));
}

function winner(c) {
  const l = c.view.loteria;
  if (!l.winnerId) return null;
  return h('div', { class: 'winner-banner', role: 'alert' }, fa('crown'), ` ¡Lotería de ${c.nameOf(l.winnerId)}! +10 puntos para el marcador`);
}

/** Card narration hook: the room calls this after each update. */
export function currentCardKey(view) {
  const l = view.loteria;
  return l.status === 'playing' && l.current ? `${l.round}:${l.drawn.length}` : null;
}
