import { api, ApiError, restoreFromCode } from './api.js';
import { lang } from './i18n.js';
import { fa, h, toast } from './dom.js';
import { GAMES, GAME_ORDER, EXTERNAL_GAMES } from './games/catalog.js';

const NICK_KEY = 'arcade.nick';
const RECENT_KEY = 'arcade.rooms';
export const getNick = () => localStorage.getItem(NICK_KEY) || '';
export const setNick = (n) => localStorage.setItem(NICK_KEY, n);
export function recentRooms() {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch { return []; }
}
export function rememberRoom(code, name, themeName) {
  const list = recentRooms().filter((r) => r.code !== code);
  list.unshift({ code, name, themeName, at: Date.now() });
  localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 5)));
}
const fail = (e) => toast(e instanceof ApiError ? e.message : 'Algo salió mal. Inténtalo otra vez.', 'error');

export async function renderHome(root) {
  const { themes } = await api('/themes', { auth: false });
  let chosen = 'loteria';

  const nick = h('input', { id: 'nick', class: 'ac-input', value: getNick(), maxLength: 20, autocomplete: 'nickname', placeholder: 'Ej. NubeVeloz', 'aria-describedby': 'nick-hint' });
  const nameIn = h('input', { id: 'roomname', class: 'ac-input', maxLength: 30, autocomplete: 'off', placeholder: 'Ej. Familia Lambda (opcional)' });
  const themeCache = new Map();
  const dice = async () => {
    try {
      const id = themeSel.value;
      if (!themeCache.has(id)) themeCache.set(id, await api(`/themes/${id}`, { auth: false }));
      const names = themeCache.get(id).roomNames || [];
      if (!names.length) { toast('Esta temática no trae nombres de ejemplo.', 'info'); return; }
      let pick = names[Math.floor(Math.random() * names.length)];
      if (names.length > 1 && pick === nameIn.value) pick = names[(names.indexOf(pick) + 1) % names.length];
      nameIn.value = pick;
    } catch (err) { fail(err); }
  };
  const themeSel = h('select', { id: 'theme', class: 'ac-input' }, themes.map((t) => h('option', { value: t.id }, `${t.name} (${t.cards} cartas)`)));
  // start with the theme written in the player's language, if there is one
  const ownLang = themes.find((t) => String(t.language || '').startsWith(lang));
  if (ownLang) themeSel.value = ownLang.id;
  const codeIn = h('input', { id: 'code', class: 'ac-input code-input', maxLength: 6, placeholder: 'ABC234', autocapitalize: 'characters', autocomplete: 'off', spellcheck: false });
  const gamePick = h('div', { class: 'game-pick', role: 'radiogroup', 'aria-label': 'Juego inicial' });
  const drawPick = () => gamePick.replaceChildren(...GAME_ORDER.map((id) => h('button', {
    type: 'button', role: 'radio', 'aria-checked': String(chosen === id), class: `game-pick-opt ${chosen === id ? 'active' : ''}`,
    onclick: () => { chosen = id; drawPick(); },
  }, h('img', { src: GAMES[id].cover, alt: '', width: 48, height: 48 }), h('span', {}, GAMES[id].name))));
  drawPick();

  const needNick = () => {
    const v = nick.value.trim();
    if (!v) { toast('Primero escribe tu apodo.', 'error'); nick.focus(); return null; }
    setNick(v);
    return v;
  };
  const create = async (e) => {
    e.preventDefault();
    const n = needNick(); if (!n) return;
    try {
      const { code } = await api('/rooms', { method: 'POST', body: { themeId: themeSel.value, nick: n, name: nameIn.value.trim() || undefined } });
      await api(`/rooms/${code}/action`, { method: 'POST', body: { type: 'set-game', game: chosen } }).catch(() => {});
      location.hash = `#/sala/${code}`;
    } catch (err) { fail(err); }
  };
  const join = async (e) => {
    e.preventDefault();
    const n = needNick(); if (!n) return;
    const code = codeIn.value.trim().toUpperCase();
    if (code.length !== 6) { toast('El código tiene 6 caracteres.', 'error'); codeIn.focus(); return; }
    try {
      await api(`/rooms/${code}/join`, { method: 'POST', body: { nick: n } });
      location.hash = `#/sala/${code}`;
    } catch (err) { fail(err); }
  };

  const restoreIn = h('input', { id: 'restore-code', class: 'ac-input', maxLength: 64, autocomplete: 'off', spellcheck: false, placeholder: 'XXXX-XXXX-...' });
  const restore = async (e) => {
    e.preventDefault();
    try {
      const room = await restoreFromCode(restoreIn.value);
      restoreIn.value = '';
      if (room) { toast('Listo, volviste. Entrando a tu sala...'); location.hash = `#/sala/${room}`; return; }
      toast('Listo, volviste. Escribe el código de tu sala para entrar.');
      codeIn.focus();
    } catch (err) { toast(err.message, 'error'); }
  };

  const playPanel = h('section', { class: 'section section--alt', id: 'jugar' },
    h('div', { class: 'section-container' },
      h('h2', { class: 'section-title' }, 'Juega en ', h('span', { class: 'section-title-accent' }, 'sala privada')),
      h('p', { class: 'section-subtitle' }, 'Crea una sala para tu evento o aula y comparte el código. Hasta 16 personas, sin crear cuenta.'),
      h('div', { class: 'play-grid' },
        h('form', { class: 'community-card play-card', onsubmit: create },
          h('h3', { class: 'play-title' }, fa('door-open'), ' Crear sala'),
          h('label', { for: 'nick' }, 'Tu apodo'), nick, h('small', { id: 'nick-hint', class: 'muted small' }, 'Usa un apodo, no tu nombre completo. Lo ven las personas de la sala.'),
          h('label', { for: 'roomname' }, 'Nombre de la sala'),
          h('div', { class: 'name-row' }, nameIn,
            h('button', { type: 'button', class: 'btn-secondary dice', title: 'Sugerir un nombre gracioso', 'aria-label': 'Sugerir un nombre gracioso', onclick: dice }, fa('dice'))),
          h('small', { class: 'muted' }, 'Opcional. Si lo dejas vacío, la sala recibe un nombre gracioso al azar.'),
          h('label', { for: 'theme' }, 'Temática'), themeSel,
          h('span', { class: 'label' }, 'Juego para empezar (se puede cambiar después)'), gamePick,
          h('button', { class: 'btn-primary full', type: 'submit' }, fa('play'), ' Crear sala')),
        h('div', { class: 'community-card play-card' },
          h('form', { onsubmit: join },
            h('h3', { class: 'play-title' }, fa('key'), ' ¿Te invitaron?'),
            h('label', { for: 'code' }, 'Código de la sala'), codeIn,
            h('button', { class: 'btn-secondary full', type: 'submit' }, fa('right-to-bracket'), ' Entrar a la sala')),
          h('details', { class: 'restore' },
            h('summary', {}, fa('key'), ' ¿Ya jugabas en otro dispositivo?'),
            h('form', { onsubmit: restore },
              h('label', { for: 'restore-code' }, 'Código de regreso'), restoreIn,
              h('small', { class: 'muted small' }, 'Pégalo y entras directo a tu sala con tu apodo y tus puntos. Lo sacas en la sala, con el botón "Mi código de regreso".'),
              h('button', { class: 'btn-secondary full', type: 'submit' }, fa('rotate-left'), ' Volver a mi sala'))),
          recentRooms().length ? h('div', { class: 'recent' },
            h('span', { class: 'label' }, 'Tus salas recientes'),
            h('ul', {}, recentRooms().map((r) => h('li', {}, h('a', { href: `#/sala/${r.code}` }, fa('clock-rotate-left'), ` ${r.name || r.code}`, h('small', {}, r.name ? `${r.code} · ${r.themeName || ''}` : r.themeName || '')))))) : null))));

  const scrollToPlay = () => playPanel.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

  const gameCard = (g) => h('button', { type: 'button', class: 'game-card', onclick: () => { chosen = g.id; drawPick(); scrollToPlay(); setTimeout(() => nick.focus(), 400); } },
    h('div', { class: 'game-card-img' }, h('img', { src: g.cover, alt: `Portada de ${g.name}`, width: 240, height: 240, loading: 'lazy' })),
    h('div', { class: 'game-card-body' },
      h('h3', { class: 'game-card-title' }, g.name),
      h('p', { class: 'game-card-desc' }, g.desc),
      h('div', { class: 'game-card-tags' }, g.tags.map(([i, t], k) => h('span', { class: `tag ${k === 0 ? 'tag-players' : 'tag-type'}` }, fa(i), ` ${t}`)))),
    h('div', { class: 'game-card-arrow' }, fa('chevron-right')));

  const externalGameCard = (g) => h('a', {
    class: 'game-card game-card--external',
    href: g.href,
    target: '_blank',
    rel: 'noopener noreferrer',
  },
    h('div', { class: 'game-card-img' }, h('img', { src: g.cover, alt: `Portada de ${g.name}`, width: 240, height: 240, loading: 'lazy' })),
    h('div', { class: 'game-card-body' },
      h('h3', { class: 'game-card-title' }, g.name),
      h('p', { class: 'game-card-desc' }, g.desc),
      h('div', { class: 'game-card-tags' }, g.tags.map(([i, t], k) => h('span', { class: `tag ${k === 0 ? 'tag-players' : 'tag-type'}` }, fa(i), ` ${t}`)))),
    h('div', { class: 'game-card-arrow' }, fa('arrow-up-right-from-square')));

  const feature = (icon, title, text) => h('div', { class: 'community-card feature' },
    h('div', { class: 'feature-icon' }, fa(icon)), h('h3', {}, title), h('p', {}, text));

  root.replaceChildren(
    h('section', { class: 'hero' }, h('div', { class: 'hero-inner' },
      h('p', { class: 'hero-eyebrow' }, fa('cloud'), ' AWS User Group Playa Vicente · Arcade de la Comunidad'),
      h('h1', { class: 'hero-title' }, 'Los juegos de tu infancia,', h('br'), h('span', { class: 'hero-highlight' }, 'ahora en la nube')),
      h('p', { class: 'hero-desc' }, 'Lotería, Pirinola, Papalote y Deploy fallido para aprender los servicios de AWS jugando, en salas privadas de hasta 16 personas con marcador, niveles y narración con voz.'),
      h('div', { class: 'row center' },
        h('button', { class: 'btn-primary', type: 'button', onclick: scrollToPlay }, fa('gamepad'), ' Jugar ahora'),
        h('a', { class: 'btn-secondary', href: '#/acerca' }, fa('circle-info'), ' Acerca del proyecto')))),
    h('section', { class: 'section', id: 'juegos' }, h('div', { class: 'section-container' },
      h('h2', { class: 'section-title' }, 'Minijuegos del Arcade'),
      h('p', { class: 'section-subtitle' }, 'Tradiciones mexicanas con un toque cloud y un reto de servicios de AWS. Elige uno para empezar tu sala.'),
      h('div', { class: 'games-grid' }, GAME_ORDER.map((id) => gameCard(GAMES[id]))),
      h('div', { class: 'external-games' }, EXTERNAL_GAMES.map(externalGameCard)))),
    playPanel,
    h('section', { class: 'section' }, h('div', { class: 'section-container' },
      h('h2', { class: 'section-title' }, 'Cómo funciona el ', h('span', { class: 'section-title-accent' }, 'Arcade')),
      h('p', { class: 'section-subtitle' }, 'Multijugador en el navegador, con servicios serverless de AWS.'),
      h('div', { class: 'feature-grid' },
        feature('door-closed', 'Salas privadas', 'Cada grupo juega con su código. Los datos de una sala nunca se mezclan con otra.'),
        feature('ranking-star', 'Marcador que se guarda', 'Vuelve el domingo siguiente y la sala conserva los puntos. El anfitrión puede reiniciarlos.'),
        feature('user-clock', 'Pausar, retirar y sumar', 'Quien se aparta no entra en turnos ni suma puntos. Quien llega tarde entra en la siguiente ronda.'),
        feature('shield-halved', 'Lotería sin trampa', 'El servidor reparte los tableros y revisa cada "¡Lotería!" contra las cartas que de verdad salieron.'),
        feature('volume-xmark', 'Audio sin eco', 'La voz suena en el equipo del anfitrión. Los invitados entran en silencio para no hacer eco en la misma sala.'),
        feature('layer-group', 'Otras temáticas', 'Una temática es un archivo. Quien despliega el proyecto puede pedirle a Amazon Bedrock un borrador con un comando, revisarlo y publicarlo, como la Lotería Solar. Bedrock no se usa mientras se juega.'))))
  );
}
