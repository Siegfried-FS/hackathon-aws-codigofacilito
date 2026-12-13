import { fa, h } from '../dom.js';
import { t } from '../i18n.js';
import { AudioFX } from '../audio.js';

// Pirinola Cloud in a room. The 3D canvas draws the top. The server
// decides the face and the turn order; the animation only lands on that face. After each roll the room sees
// an AWS trivia question ("toma" faces) or a community icebreaker ("pon" faces), both taken from the theme.

const FACES = [
  { id: 'toma1', text: 'Toma 1', lines: [t('TOMA'), t('1')], color: '#C1440E' },
  { id: 'pon1', text: 'Pon 1', lines: [t('PON'), t('1')], color: '#2563eb' },
  { id: 'toma2', text: 'Toma 2', lines: [t('TOMA'), t('2')], color: '#10b981' },
  { id: 'pon2', text: 'Pon 2', lines: [t('PON'), t('2')], color: '#B8541E' },
  { id: 'todosPonen', text: 'Todos ponen', lines: [t('TODOS'), t('PONEN')], color: '#f59e0b' },
  { id: 'tomaTodo', text: 'Toma todo', lines: [t('TOMA'), t('TODO')], color: '#ff9900' },
];
const fichas = (n) => `${n} ${n === 1 ? 'ficha' : 'fichas'}`;
const SLICE = (Math.PI * 2) / FACES.length;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let slot = null;
let canvas = null;
let ctx = null;
let anim = null;
let angle = 0;
let confetti = [];
let seenSeq = null;
let els = {};
let lastCtx = null;
let landed = true; // the spin animation finished, so the result can be shown

export function mount(el, c) {
  slot = el;
  seenSeq = null;
  landed = true;
  els = {
    pot: h('b', {}, '0'),
    turn: h('p', { class: 'turn-line', 'aria-live': 'polite' }),
    spin: h('button', { type: 'button', class: 'btn-game btn-game-accent full big', onclick: () => lastCtx?.act('roll') }, fa('rotate'), ' ¡Girar pirinola!'),
    me: h('div', { class: 'roll-me', role: 'status', 'aria-live': 'polite', hidden: true }),
    mine: h('b', {}, '0'),
    result: h('div', { class: 'challenge-box ac-challenge', hidden: true }),
    podium: h('div'),
    idle: h('p', { class: 'muted center' }),
  };
  canvas = h('canvas', { id: 'pirinola-canvas', role: 'img', 'aria-label': 'Pirinola' });
  const wrap = h('div', { class: 'canvas-container pirinola-canvas', onclick: () => { if (canSpin(lastCtx)) lastCtx.act('roll'); } }, canvas,
    h('div', { class: 'canvas-hint' }, fa('hand-pointer'), ' Toca la pirinola o el botón cuando sea tu turno'));
  slot.replaceChildren(h('div', { class: 'game-workspace ac-panel pirinola' },
    h('div', { class: 'intro-banner' }, fa('handshake'), h('span', {}, h('strong', {}, ' ¡El rompehielos comunitario! '), 'Gira por turnos. \"Toma\" te da fichas del pozo y se quedan contigo. \"Pon\" te cuesta fichas, pero si contestas bien la trivia te proteges. Al final, el podio por fichas gana puntos de sala.')),
    h('div', { class: 'pirinola-stage' },
      wrap,
      h('div', { class: 'pirinola-side' },
        h('div', { class: 'pot-box' }, fa('coins'), h('span', {}, 'Pozo'), els.pot, h('small', {}, 'fichas'),
          h('span', { class: 'mine-chips' }, 'Tú tienes ', els.mine)),
        els.me, els.turn, els.spin, els.idle)),
    els.result, els.podium, rulesBox()));
  initCanvas();
  window.addEventListener('resize', initCanvas);
  update(c);
}

export function unmount() {
  cancelAnimationFrame(anim);
  window.removeEventListener('resize', initCanvas);
  slot = null; canvas = null; ctx = null; lastCtx = null;
}

/** My turn and the previous spin is settled (a "pon" waits for its trivia before the next spin). */
function canSpin(c) {
  const lr = c?.view.pirinola.lastRoll;
  return isMyTurn(c) && (!lr || lr.resolved);
}

function isMyTurn(c) {
  const p = c?.view.pirinola;
  return Boolean(p && p.status === 'playing' && p.turnId === c.view.me.id && c.view.me.status === 'ACTIVE');
}

export function update(c) {
  if (!slot) return;
  lastCtx = c;
  const p = c.view.pirinola;
  els.pot.textContent = String(p.pot);
  els.mine.textContent = fichas(c.view.players.find((x) => x.id === c.view.me.id)?.chips ?? 0);
  const mine = isMyTurn(c);
  const open = p.lastRoll && !p.lastRoll.resolved;
  const left = p.turnsLeft + (open ? 1 : 0);
  els.spin.disabled = !canSpin(c);
  els.spin.replaceChildren(fa('rotate'), mine && open ? ' Resuelvan la tirada primero' : mine ? ' ¡Girar pirinola!' : p.status === 'playing' ? ' Esperando turno' : ' Ronda sin iniciar');
  els.turn.replaceChildren(...(p.status === 'playing'
    ? [mine ? h('strong', { class: 'your-turn' }, '¡Es tu turno!') : `Turno de ${c.nameOf(p.turnId)}`, h('small', {}, ` · ${left === 1 ? 'queda 1 giro' : `quedan ${left} giros`}`)]
    : []));
  els.idle.textContent = p.status === 'idle'
    ? (c.isHost ? 'Inicia la ronda desde el panel de anfitrión (mínimo 2 personas activas). Cada quien empieza con 10 fichas.' : 'La persona anfitriona iniciará la ronda.')
    : '';
  els.podium.replaceChildren(p.status === 'finished' && p.podium.length
    ? h('div', { class: 'winner-banner', role: 'alert' }, fa('trophy'), ' Podio: ', p.podium.map((id, i) => `${i + 1}. ${c.nameOf(id)} (+${[5, 3, 1][i]})`).join('   '))
    : '');

  const lr = p.lastRoll;
  if (!lr) { els.result.hidden = true; els.me.hidden = true; seenSeq = 0; return; }
  if (seenSeq === null) { // first paint: show the last result without animating
    seenSeq = lr.seq;
    landOn(lr.face, false);
    showResult(c, lr);
    return;
  }
  if (lr.seq !== seenSeq) {
    seenSeq = lr.seq;
    landed = false;
    els.result.hidden = true;
    els.me.hidden = true;
    landOn(lr.face, !reduced(), () => { landed = true; if (lastCtx?.view.pirinola.lastRoll) showResult(lastCtx, lastCtx.view.pirinola.lastRoll); });
    return;
  }
  if (landed) showResult(c, lr);
}

/** What this spin means for the person looking at the screen, and what they have to do. */
function outcome(c, lr) {
  const me = c.view.me.id;
  const who = c.nameOf(lr.playerId);
  const mineRoll = lr.playerId === me;
  const eff = lr.effects?.[me];
  const rollerEff = lr.effects?.[lr.playerId] ?? 0;
  const face = FACES.find((f) => f.id === lr.face);
  const sub = `${who} giró "${face.text}". Pozo: ${c.view.pirinola.pot}.`;
  const many = lr.face === 'todosPonen';
  const amount = lr.face === 'pon2' ? 2 : 1;

  if (lr.kind === 'gain') {
    const got = Math.abs(rollerEff);
    if (mineRoll) return got > 0
      ? { kind: 'gain', icon: 'hand-holding-dollar', title: lr.face === 'tomaTodo' ? `¡Te llevas TODO el pozo: ${fichas(got)}!` : `¡Tomas ${fichas(got)} del pozo!`, sub: `${sub} Ya son tuyas, no tienes que hacer nada.` }
      : { kind: 'none', icon: 'face-meh', title: 'El pozo estaba vacío: no tomas nada', sub };
    return { kind: 'none', icon: 'eye', title: 'A ti no te toca nada', sub: got > 0 ? `${who} toma ${fichas(got)} del pozo.` : `${who} no toma nada: el pozo estaba vacío.` };
  }
  // "pon" faces: owed unless protected by the trivia
  if (lr.myAnswer) return lr.myAnswer.ok
    ? { kind: 'gain', icon: 'shield-halved', title: '¡Te protegiste! No pones nada', sub }
    : { kind: 'loss', icon: 'arrow-down-to-bracket', title: `Fallaste: pones ${fichas(-(eff ?? amount))}`, sub };
  if (lr.myOwed != null) return {
    kind: 'warn', icon: 'triangle-exclamation',
    title: many ? `Todos ponen: te toca poner ${fichas(lr.myOwed)}` : `Te toca poner ${fichas(lr.myOwed)}`,
    sub: 'Contesta bien la trivia y no pagas.',
  };
  if (eff !== undefined && eff < 0) return { kind: 'loss', icon: 'arrow-down-to-bracket', title: `Pusiste ${fichas(-eff)}`, sub: `${sub} No contestaste a tiempo.` };
  if (many) return { kind: 'none', icon: 'face-meh', title: eff === undefined ? 'Todos ponen, pero tú no estabas en juego' : 'Todos ponen, pero no tienes fichas', sub };
  return {
    kind: 'none', icon: 'eye', title: 'A ti no te toca nada',
    sub: lr.resolved ? (-rollerEff > 0 ? `${who} puso ${fichas(-rollerEff)}.` : `${who} se protegió.`) : `${who} debe contestar para no poner ${fichas(amount)}.`,
  };
}

function showResult(c, lr) {
  const face = FACES.find((f) => f.id === lr.face);
  const o = outcome(c, lr);
  els.me.hidden = false;
  els.me.className = `roll-me roll-me--${o.kind}`;
  els.me.replaceChildren(fa(o.icon), h('div', {}, h('strong', {}, o.title), h('small', {}, o.sub)));

  const q = (c.theme.trivia || [])[lr.prompt];
  if (lr.kind !== 'pay' || !q) { els.result.hidden = true; return; }
  els.result.hidden = false;
  els.result.replaceChildren(
    h('div', { class: 'challenge-title' }, fa('circle-question'), ` Trivia · salió "${face.text}"`),
    ...triviaBlock(c, lr, q));
}

function triviaBlock(c, lr, q) {
  const me = c.view.me;
  const my = lr.myAnswer;
  const owing = lr.myOwed != null;
  const who = c.nameOf(lr.playerId);
  const waiting = (lr.waitingFor || []).map((id) => c.nameOf(id));
  const feedback = my ? (my.ok ? `¡Correcto! Te proteges y no pones nada. ${q.exp || ''}` : `Casi. La respuesta es: ${q.opts[q.correct]}. ${q.exp || ''}`)
    : lr.resolved ? `La respuesta era: ${q.opts[q.correct]}.`
      : owing ? 'Elige una respuesta. Si aciertas, no pagas.'
        : me.status !== 'ACTIVE' ? 'Estás en pausa: no participas en esta tirada.'
          : `Responde ${lr.face === 'todosPonen' ? 'cada quien por su cuenta' : `${who}`}. Tú no pagas nada en esta tirada.`;
  const canClose = !lr.resolved && (lr.playerId === me.id || c.isHost);
  return [
    h('p', { class: 'challenge-text' }, owing ? 'Contesta para no pagar:' : `Pregunta de la tirada${lr.face === 'todosPonen' ? '' : ` de ${who}`}:`),
    h('p', { class: 'trivia-q' }, q.q),
    h('div', { class: 'trivia-grid' }, q.opts.map((o, i) => h('button', {
      type: 'button', disabled: !owing || Boolean(my),
      class: `btn-trivia-opt ${(my || lr.resolved) && i === q.correct ? 'correct' : ''} ${my && my.choice === i && !my.ok ? 'wrong' : ''}`,
      onclick: async () => {
        const ok = await lastCtx.act('pirinola-answer', { choice: i });
        if (ok) { const good = i === q.correct; AudioFX.play(good ? 'win' : 'bounce'); if (good) burst(); }
      },
    }, `${String.fromCharCode(65 + i)}) ${o}`))),
    h('p', { class: 'trivia-feedback', 'aria-live': 'polite' }, feedback),
    !lr.resolved && waiting.length ? h('small', { class: 'muted' }, `Falta por contestar: ${waiting.join(', ')}`) : null,
    canClose ? h('button', { type: 'button', class: 'btn-game btn-game-accent', onclick: () => lastCtx.act('pirinola-continue') },
      fa('forward'), ' Continuar (quien no contestó pone sus fichas)') : null,
  ].filter(Boolean);
}

function rulesBox() {
  return h('details', { class: 'rules-box' },
    h('summary', {}, fa('circle-question'), ' ¿Cómo se juega y cómo se ganan los puntos?'),
    h('ul', {},
      h('li', {}, h('b', {}, 'Fichas: '), 'son tu puntuación de la ronda. Todos empiezan con 10 y ponen 1 al pozo.'),
      h('li', {}, h('b', {}, 'Toma 1, Toma 2, Toma todo: '), 'las fichas del pozo pasan a ti y se quedan. No tienes que hacer nada.'),
      h('li', {}, h('b', {}, 'Pon 1, Pon 2: '), 'debes poner fichas al pozo, pero puedes protegerte. Contesta bien la trivia y no pagas; si fallas, pagas.'),
      h('li', {}, h('b', {}, 'Todos ponen: '), 'cada persona debe poner 1 ficha, y cada quien puede salvar la suya contestando bien la misma trivia.'),
      h('li', {}, h('b', {}, 'Si alguien no contesta: '), 'quien giró (o la persona anfitriona) pulsa Continuar y quien no respondió paga.'),
      h('li', {}, h('b', {}, 'Al terminar la ronda: '), 'el podio por fichas gana +5, +3 y +1 puntos de sala. Las trivias no dan puntos: solo protegen tus fichas.')));
}

// ------------------------------------------------------------------ canvas 
function initCanvas() {
  if (!canvas) return;
  const r = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(260, r.width) * dpr;
  canvas.height = Math.max(300, r.height) * dpr;
  ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}

/** Face index shown at the front for an angle. */
const frontIndex = (a) => {
  const n = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return ((Math.floor((Math.PI * 2 - n) / SLICE) % FACES.length) + FACES.length) % FACES.length;
};

function landOn(faceId, animate, done) {
  const idx = FACES.findIndex((f) => f.id === faceId);
  const want = Math.PI * 2 - (idx + 0.5) * SLICE; // centre of the slice that frontIndex() maps to idx
  const base = angle - (((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
  let target = base + want;
  const minTurns = animate ? Math.PI * 2 * 4 : 0; // at least 4 full turns when animating
  while (target < angle + minTurns) target += Math.PI * 2;
  cancelAnimationFrame(anim);
  if (!animate) { angle = target; draw(); done?.(); return; }
  AudioFX.play('spin');
  const from = angle; const t0 = performance.now(); const dur = 2600;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / dur);
    angle = from + (target - from) * (1 - Math.pow(1 - k, 3));
    draw();
    if (k < 1 || confetti.length) anim = requestAnimationFrame(step);
    if (k >= 1 && done) { const d = done; done = null; console.assert(frontIndex(angle) === idx); d(); }
  };
  anim = requestAnimationFrame(step);
}

function burst() {
  if (reduced() || !canvas) return;
  const w = canvas.clientWidth; const hh = canvas.clientHeight;
  const colors = ['#C1440E', '#3A6F9F', '#f59e0b', '#10b981', '#B8541E', '#ffffff'];
  for (let i = 0; i < 45; i++) {
    const a = Math.random() * Math.PI * 2; const s = Math.random() * 8 + 3;
    confetti.push({ x: w / 2, y: hh / 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 4, size: Math.random() * 6 + 4, color: colors[i % 6], rot: Math.random() * 6, rs: (Math.random() - 0.5) * 0.2, life: 1 });
  }
  const loop = () => { draw(); if (confetti.length) anim = requestAnimationFrame(loop); };
  cancelAnimationFrame(anim); anim = requestAnimationFrame(loop);
}

function draw() {
  if (!ctx || !canvas) return;
  const w = canvas.clientWidth; const hh = canvas.clientHeight;
  const cx = w / 2; const cy = hh / 2 + 6;
  const turbo = reduced();
  ctx.clearRect(0, 0, w, hh);
  const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, 200);
  bg.addColorStop(0, 'rgba(232, 167, 48, 0.16)'); bg.addColorStop(1, 'rgba(22, 16, 16, 0)');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, hh);

  ctx.save(); ctx.translate(cx, cy + 120); ctx.scale(1, 0.3);
  ctx.beginPath(); ctx.arc(0, 0, 90, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill(); ctx.restore();

  ctx.save(); ctx.translate(cx, cy);
  // handle
  if (!turbo) {
    const g = ctx.createLinearGradient(-10, -140, 10, -90);
    g.addColorStop(0, '#f59e0b'); g.addColorStop(0.35, '#fef08a'); g.addColorStop(0.7, '#b45309');
    ctx.fillStyle = g; ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 8;
  } else { ctx.fillStyle = '#f59e0b'; ctx.shadowBlur = 0; }
  ctx.fillRect(-10, -140, 20, 50);

  const radius = 100;
  for (let i = 0; i < FACES.length; i++) {
    const a1 = angle + i * SLICE; const a2 = angle + (i + 1) * SLICE;
    const x1 = Math.sin(a1) * radius; const y1 = Math.cos(a1) * 30 - 80;
    const x2 = Math.sin(a2) * radius; const y2 = Math.cos(a2) * 30 - 80;
    const x3 = Math.sin(a2) * radius * 0.4; const y3 = Math.cos(a2) * 15 + 60;
    const x4 = Math.sin(a1) * radius * 0.4; const y4 = Math.cos(a1) * 15 + 60;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath();
    const face = FACES[i];
    if (!turbo) {
      const g = ctx.createLinearGradient(x1, y1, x3, y3);
      g.addColorStop(0, face.color); g.addColorStop(0.35, '#ffffff'); g.addColorStop(0.65, face.color); g.addColorStop(1, '#050811');
      ctx.fillStyle = g; ctx.shadowColor = face.color; ctx.shadowBlur = 10;
    } else { ctx.fillStyle = face.color; ctx.shadowBlur = 0; }
    ctx.globalAlpha = Math.max(0.25, (Math.cos(a1) + 1) / 2);
    ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    if (Math.cos(a1 + SLICE / 2) > 0.55) { // only the face turned to the viewer, otherwise labels pile up
      ctx.save();
      ctx.translate((x1 + x2 + x3 + x4) / 4, (y1 + y2 + y3 + y4) / 4);
      ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.fillStyle = '#ffffff';
      face.lines.forEach((line, k) => {
        ctx.font = `${k === 0 ? 800 : 900} ${face.lines.length === 2 && line.length <= 2 ? 30 : 17}px Nunito, sans-serif`;
        const y = (k - (face.lines.length - 1) / 2) * 22 + 6;
        ctx.lineWidth = 4; ctx.strokeText(line, 0, y); ctx.fillText(line, 0, y);
      });
      ctx.restore();
    }
  }
  // tip
  ctx.beginPath(); ctx.moveTo(-15, 60); ctx.lineTo(15, 60); ctx.lineTo(0, 95); ctx.closePath();
  if (!turbo) {
    const g = ctx.createLinearGradient(-15, 60, 15, 95);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#cbd5e1'); g.addColorStop(1, '#334155'); ctx.fillStyle = g;
  } else ctx.fillStyle = '#cbd5e1';
  ctx.globalAlpha = 1; ctx.fill();
  ctx.restore();

  for (let i = confetti.length - 1; i >= 0; i--) {
    const p = confetti[i];
    p.x += p.vx; p.y += p.vy; p.vy += 0.15; p.rot += p.rs; p.life -= 0.02;
    if (p.life <= 0 || p.y > hh + 20) { confetti.splice(i, 1); continue; }
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color; ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6); ctx.restore();
  }
}
