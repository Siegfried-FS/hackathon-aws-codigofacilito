import { fa, h, toast } from '../dom.js';
import { AudioFX } from '../audio.js';

// El Papalote de los Vientos runs as a canvas game (papalote-canvas.js).
// Each person flies on their own device; at game over the score goes to the room (capped by the server).
let loaded = null;
let slot = null;
let ctxRef = null;

function loadScript() {
  if (window.PapaloteGame) return Promise.resolve();
  if (!loaded) {
    loaded = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = '/js/games/papalote-canvas.js';
      s.onload = res; s.onerror = rej;
      document.head.append(s);
    });
  }
  return loaded;
}

function installAppShim() {
  // The canvas game calls a global App object; this adapter maps it to the room.
  window.App = {
    AudioFX,
    getState: () => ({ turboMode: matchMedia('(prefers-reduced-motion: reduce)').matches }),
    getCurrentPlayer: () => ({ id: ctxRef?.view.me.id, avatar: (ctxRef?.view.me.nick || '?').slice(0, 1).toUpperCase() }),
    launchConfetti: () => {},
    showToast: (m) => toast(m),
    addPoints: (score) => {
      if (!ctxRef || !(score > 0)) return;
      const flight = Math.floor(score);
      const pts = Math.min(10, Math.floor(flight / 20));
      ctxRef.act('papalote-score', { score: flight }, { quiet: true }).then((ok) => {
        if (!ok) return;
        toast(pts > 0
          ? `Vuelo de ${flight} pts: +${pts} ${pts === 1 ? 'punto' : 'puntos'} en el marcador de la sala.`
          : `Vuelo de ${flight} pts. Con 20 pts sumas 1 punto a la sala.`, pts > 0 ? 'win' : 'info');
      });
    },
  };
}

export async function mount(el, c) {
  slot = el; ctxRef = c;
  window.ArcadeTrivia = c.theme.trivia || [];
  installAppShim();
  const game = h('div', { class: 'game-page-content papalote-host' });
  slot.replaceChildren(h('div', { class: 'game-workspace ac-panel' },
    h('div', { class: 'intro-banner' }, fa('wind'), h('span', {}, h('strong', {}, ' Cada quien vuela su papalote. '),
      'Esquiva a la Bruja de Catemaco, los cohetes de feria y las piñatas. Entra a las nubes térmicas de AWS y responde la trivia para ganar un escudo. Al chocar, cada 20 puntos de vuelo suman 1 punto al marcador de la sala (máximo 10 por vuelo).')),
    game));
  try {
    await loadScript();
    if (slot !== el) return;
    window.PapaloteGame.init(game);
  } catch {
    game.replaceChildren(h('p', { class: 'muted' }, 'No se pudo cargar el juego. Recarga la página.'));
  }
}
export function update(c) { ctxRef = c; }
export function unmount() { window.PapaloteGame?.stop?.(); slot = null; ctxRef = null; }
