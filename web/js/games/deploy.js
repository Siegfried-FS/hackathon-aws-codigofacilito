import { fa, h } from '../dom.js';
import { AudioFX, speakHint } from '../audio.js';
import { celebrate } from '../fx.js';

// Deploy fallido: the whole room guesses an AWS service name letter by letter. Every wrong letter breaks one stage of
// a deploy pipeline; the sixth one rolls the stack back. The server keeps the word secret and decides everything:
// this file only draws the state it receives.

const STAGES = [
  ['code-branch', 'Source'], ['hammer', 'Build'], ['vial', 'Test'], ['rocket', 'Deploy'], ['heart-pulse', 'Health check'], ['globe', 'Live'],
];
const KEYS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'];
const norm = (ch) => ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** replaceChildren() turns null into the text "null", so empty slots are dropped first. */
const fill = (el, ...kids) => el.replaceChildren(...kids.flat().filter(Boolean));

let slot = null;
let els = {};
let lastCtx = null;
let prev = null; // {round, misses, progress, result} of the previous render, to animate only what changed
let onKey = null;

export function mount(el, c) {
  slot = el;
  prev = null;
  els = {
    stages: STAGES.map(([icon, name]) => h('div', { class: 'stage ok' },
      h('span', { class: 'stage-icon' }, fa(icon)), h('span', { class: 'stage-name' }, name), h('span', { class: 'stage-mark' }, fa('circle-check')))),
    alarm: h('span', { class: 'gauge alarm', title: 'Alarma de CloudWatch' }, fa('bell'), h('small', {}, 'Alarma')),
    server: h('span', { class: 'gauge server', title: 'Servidor' }, fa('server'), h('i', { class: 'puff p1' }), h('i', { class: 'puff p2' }), h('i', { class: 'puff p3' })),
    cpuFill: h('span', { class: 'cpu-fill' }),
    cpuText: h('b', {}, '0%'),
    errors: h('b', {}, '0'),
    status: h('b', { class: 'stack-status' }),
    intro: h('div', { class: 'intro-banner' }, fa('rocket'), h('span', {}, h('strong', {}, ' Deploy fallido. '),
      'La sala adivina el nombre de un servicio de AWS. Cada letra incorrecta rompe una etapa del pipeline y a la sexta hay rollback. Quien completa el nombre gana +3 puntos.')),
    top: h('div', { class: 'deploy-top' }),
    turn: h('p', { class: 'turn-line', 'aria-live': 'polite' }),
    word: h('div', { class: 'deploy-word', role: 'img' }),
    hints: h('div', { class: 'deploy-hints' }),
    keys: h('div', { class: 'deploy-keys', role: 'group', 'aria-label': 'Teclado de letras' }),
    log: h('div', { class: 'deploy-log', role: 'log', 'aria-live': 'polite' }),
    end: h('div', { class: 'deploy-end', hidden: true }),
  };
  slot.replaceChildren(h('div', { class: 'game-workspace ac-panel deploy' },
    els.intro,
    els.top,
    h('div', { class: 'pipeline', role: 'img', 'aria-label': 'Pipeline de despliegue' }, els.stages),
    h('div', { class: 'deploy-panel' },
      els.alarm, els.server,
      h('div', { class: 'cpu' }, h('small', {}, 'CPU ', els.cpuText), h('span', { class: 'cpu-bar' }, els.cpuFill)),
      h('div', { class: 'errs' }, h('small', {}, 'Errores 5xx'), els.errors),
      h('div', { class: 'stack' }, h('small', {}, 'Estado de la pila'), els.status)),
    els.end, els.turn, els.word, els.hints, els.keys, els.log));
  onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    if (/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '') || document.querySelector('dialog[open]')) return;
    const L = norm(e.key);
    if (!/^[A-Z0-9]$/.test(L) || !canPlay(lastCtx)) return;
    if (lastCtx.view.deploy.guessed.includes(L)) return;
    e.preventDefault();
    lastCtx.act('deploy-guess', { letter: L });
  };
  window.addEventListener('keydown', onKey);
  update(c);
}

export function unmount() {
  window.removeEventListener('keydown', onKey);
  slot = null; els = {}; lastCtx = null; prev = null; onKey = null;
}

function canPlay(c) {
  const d = c?.view.deploy;
  return Boolean(d && d.status === 'playing' && d.result === null && d.turnId === c.view.me.id && c.view.me.status === 'ACTIVE');
}

function restartAnim(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth; // reflow so the CSS animation plays again
  el.classList.add(cls);
}

export function update(c) {
  if (!slot) return;
  lastCtx = c;
  const d = c.view.deploy;
  const mine = canPlay(c);
  const progress = d.guessed.length + d.hints;
  const sameRound = prev && prev.round === d.round && prev.status === d.status;
  const worse = sameRound && d.misses > prev.misses;
  const sounds = sameRound && !reduced();

  // the rules take room the keyboard needs: show them only before and after a match
  els.intro.hidden = d.status === 'playing';
  const newRound = prev === null ? d.status === 'playing' : (prev.round !== d.round || prev.status !== d.status) && d.status === 'playing';
  if (newRound) {
    const top = slot.getBoundingClientRect().top;
    if (top > 120) slot.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
  }

  // ---- top line. Every slot of the name is drawn from the start, so people can count the letters.
  const slots = d.mask.filter((ch) => ch === '_' || /[A-Za-z0-9\u00C0-\u024F]/.test(ch)).length;
  const words = d.mask.join('').split(' ').filter(Boolean).length;
  const letterCount = d.status === 'idle' || !slots ? '' : `${slots} letras${words > 1 ? ` en ${words} palabras` : ''}`;
  fill(els.top,
    h('span', { class: 'chip' }, fa('layer-group'), d.status === 'idle' ? ' Sin partida' : ` Servicio ${d.round} de ${d.rounds}`),
    letterCount ? h('span', { class: 'chip', title: 'Cada casilla es una letra del nombre' }, fa('text-width'), ` ${letterCount}`) : null,
    d.category ? h('span', { class: 'chip' }, fa('tag'), ` ${d.category}`) : null,
    h('span', { class: 'chip' }, fa('heart-crack'), ` Intentos: ${Math.max(0, d.maxMisses - d.misses)} de ${d.maxMisses}`));

  // ---- pipeline: the first `misses` stages are broken
  els.stages.forEach((st, i) => {
    const broken = i < d.misses;
    const wasBroken = sameRound && i < prev.misses;
    st.classList.toggle('fail', broken);
    st.classList.toggle('ok', !broken);
    st.classList.toggle('pass', d.result === 'won');
    st.style.setProperty('--i', String(i));
    st.querySelector('.stage-mark').replaceChildren(fa(broken ? 'circle-xmark' : 'circle-check'));
    if (broken && !wasBroken && sameRound && !reduced()) restartAnim(st, 'just-failed');
  });
  els.stages.forEach((st) => st.classList.toggle('rollback', d.result === 'lost'));

  // ---- instrument panel (all derived from the miss count)
  const cpu = d.result === 'won' ? 22 : Math.min(100, 18 + d.misses * 14);
  els.cpuFill.style.width = `${cpu}%`;
  els.cpuFill.classList.toggle('hot', cpu >= 70);
  els.cpuText.textContent = `${cpu}%`;
  els.errors.textContent = String(d.result === 'won' ? 0 : d.misses * d.misses * 13);
  els.alarm.classList.toggle('on', d.misses >= 2 && d.result !== 'won');
  els.server.classList.toggle('smoke', d.misses >= 3 && d.result !== 'won');
  const [statusText, statusKind] = d.status === 'finished' ? ['DEPLOY_TERMINADO', 'idle']
    : d.result === 'won' ? ['CREATE_COMPLETE', 'good']
      : d.result === 'lost' ? ['ROLLBACK_COMPLETE', 'bad']
        : d.status === 'idle' ? ['SIN_PILA', 'idle']
          : d.misses >= d.maxMisses - 1 ? ['UPDATE_ROLLBACK_IN_PROGRESS', 'warn'] : ['CREATE_IN_PROGRESS', 'run'];
  els.status.className = `stack-status ${statusKind}`;
  els.status.replaceChildren(...(statusKind === 'run' || statusKind === 'warn' ? [fa('spinner fa-spin'), ` ${statusText}`] : [statusText]));

  // ---- turn line
  els.turn.textContent = '';
  if (d.status === 'idle') els.turn.append(c.isHost ? 'Inicia la partida desde el panel de anfitrión.' : 'La persona anfitriona iniciará la partida.');
  else if (d.status === 'playing' && d.result === null) {
    if (mine) els.turn.append(h('strong', { class: 'your-turn' }, '¡Tu turno! '), 'Toca una letra o escríbela en tu teclado.');
    else if (c.view.me.status !== 'ACTIVE') els.turn.append('Estás en pausa: no entras en turnos.');
    else els.turn.append(`Turno de ${c.nameOf(d.turnId)}. Mientras tanto, ¡ayúdale a pensar!`);
  }

  // ---- word tiles
  const guessed = new Set(d.guessed);
  els.word.setAttribute('aria-label', d.mask.length ? `Palabra: ${d.mask.map((ch) => (ch === '_' ? 'letra oculta' : ch)).join(' ')}` : 'Sin palabra');
  els.word.replaceChildren(...d.mask.map((ch) => {
    if (ch === ' ') return h('span', { class: 'tile gap' });
    if (ch === '_') return h('span', { class: 'tile blank' });
    const letter = /^[A-Za-z0-9\u00C0-\u024F]$/.test(ch);
    const missed = d.result === 'lost' && letter && !guessed.has(norm(ch));
    return h('span', { class: `tile ${letter ? 'letter' : 'symbol'} ${missed ? 'missed' : ''}` }, ch);
  }));

  // ---- hints
  const canHint = mine && d.misses + 1 < d.maxMisses;
  fill(els.hints,
    d.rhyme ? h('p', { class: 'rhyme-hint' }, fa('lightbulb'), ` Pista de la Lotería: ${c.tr(d.rhyme)}`) : null,
    d.status === 'playing' && d.result === null ? h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn-secondary small', disabled: !(canHint && d.hints === 0), onclick: () => c.act('deploy-hint') }, fa('lightbulb'), ' Pista: la rima (−1 intento)'),
      h('button', { type: 'button', class: 'btn-secondary small', disabled: !(canHint && d.hints === 1), onclick: () => c.act('deploy-hint') }, fa('eye'), ' Pista: revelar una letra (−1 intento)')) : null);

  // ---- keyboard
  els.keys.replaceChildren(...KEYS.map((L) => {
    const used = guessed.has(L);
    const hit = used && d.mask.some((ch) => norm(ch) === L);
    return h('button', {
      type: 'button', class: `key ${used ? (hit ? 'hit' : 'miss') : ''}`, disabled: used || !mine,
      'aria-label': `Letra ${L}${used ? (hit ? ', acierto' : ', fallo') : ''}`,
      onclick: () => c.act('deploy-guess', { letter: L }),
    }, L);
  }));
  els.keys.hidden = d.status !== 'playing' || d.result !== null;

  // ---- shared log
  els.log.replaceChildren(...d.log.map((e) => {
    const who = c.nameOf(e.by);
    const [cls, text] = e.kind === 'hit' ? ['ok', `✓ ${who} probó la letra ${e.letter}: correcta`]
      : e.kind === 'miss' ? ['err', `✗ ${who} probó la letra ${e.letter}: ERROR, se rompe una etapa`]
        : e.kind === 'rhyme' ? ['info', `ℹ ${who} pidió la pista de la rima (−1 intento)`]
          : ['info', `ℹ ${who} reveló la letra ${e.letter} (−1 intento)`];
    return h('p', { class: `log-line ${cls}` }, text);
  }));
  els.log.hidden = d.log.length === 0;
  els.log.scrollTop = els.log.scrollHeight;

  // ---- end of round / match
  renderEnd(c, d);

  // ---- sounds for what just happened (not on first paint)
  if (sounds && prev.progress !== progress) AudioFX.play(worse ? 'bounce' : 'pop');
  if (sounds && prev.result === null && d.result === 'won') { AudioFX.play('win'); celebrate(); }
  // read the rhyme hint aloud when it appears, for everyone with audio on
  if (d.rhyme && c.audioOn && (!sameRound || !prev.rhyme)) speakHint(c.tr(d.rhyme), c.theme.language);
  prev = { round: d.round, status: d.status, misses: d.misses, progress, result: d.result, rhyme: d.rhyme };
}

function renderEnd(c, d) {
  const me = c.view.me;
  if (d.status === 'finished') {
    const won = d.history.filter((x) => x.result === 'won').length;
    els.end.hidden = false;
    els.end.className = 'deploy-end finished';
    els.end.replaceChildren(
      h('h3', {}, fa('flag-checkered'), ` Resultado: ${won} de ${d.history.length} servicios desplegados`),
      h('ul', {}, d.history.map((x) => h('li', { class: x.result }, fa(x.result === 'won' ? 'circle-check' : 'circle-xmark'),
        ` ${x.name}`, h('small', {}, x.result === 'won' ? ` · lo completó ${c.nameOf(x.by)} (+3)` : ' · rollback'),
        x.desc ? h('small', { class: 'li-fact' }, c.tr(x.desc)) : null))),
      h('p', { class: 'muted' }, c.isHost ? 'Inicia otra partida desde el panel de anfitrión.' : 'La persona anfitriona puede iniciar otra partida.'));
    return;
  }
  if (d.status !== 'playing' || d.result === null) { els.end.hidden = true; return; }
  const won = d.result === 'won';
  const last = d.round >= d.rounds;
  els.end.hidden = false;
  els.end.className = `deploy-end ${won ? 'won' : 'lost'}`;
  els.end.replaceChildren(
    h('h3', {}, fa(won ? 'circle-check' : 'triangle-exclamation'), won ? ' CREATE_COMPLETE' : ' ROLLBACK_COMPLETE'),
    h('p', {}, won ? `${c.nameOf(d.winnerId)} completó «${d.answer}» y gana +3 puntos.` : `El despliegue falló. Era «${d.answer}».`),
    d.about ? h('p', { class: 'card-fact' }, fa('lightbulb'), ` ${d.answer}: ${c.tr(d.about)}`) : null,
    me.status === 'ACTIVE'
      ? h('button', { type: 'button', class: 'btn-game btn-game-accent', onclick: () => c.act('deploy-next') },
        fa(last ? 'flag-checkered' : 'forward'), last ? ' Ver resultado final' : ' Siguiente servicio')
      : h('p', { class: 'muted' }, 'Estás en pausa: otra persona avanzará.'));
}
