import { ApiError, ensureSession, loadConfig } from './api.js';
import { $, fa, h, toast } from './dom.js';
import { initShell, setActiveNav } from './shell.js';
import { initI18n } from './i18n.js';
import { renderHome } from './home.js';
import { renderAbout } from './about.js';
import { renderRoom, stopRoom } from './room.js';

const app = $('#app');

async function route() {
  stopRoom();
  const hash = location.hash || '#/';
  const m = hash.match(/^#\/sala\/([A-Za-z0-9]{6})$/);
  document.body.classList.toggle('in-room', Boolean(m));
  app.replaceChildren(h('p', { class: 'loading' }, fa('spinner fa-spin'), ' Cargando…'));
  window.scrollTo(0, 0);
  try {
    if (hash.startsWith('#/acerca')) { setActiveNav('about'); renderAbout(app); }
    else if (m) { setActiveNav(''); await ensureSession(); await renderRoom(app, m[1].toUpperCase()); }
    else { setActiveNav('home'); await renderHome(app); }
  } catch (e) {
    console.error(e);
    app.replaceChildren(
      h('section', { class: 'section' }, h('div', { class: 'section-container narrow' },
        h('div', { class: 'community-card' },
          h('h1', { class: 'section-title' }, 'No pudimos conectar'),
          h('p', { class: 'section-subtitle' }, e instanceof ApiError ? e.message : 'Revisa tu conexión e inténtalo de nuevo.'),
          h('div', { class: 'row center' },
            h('button', { class: 'btn-primary', type: 'button', onclick: () => route() }, fa('rotate-right'), ' Reintentar'),
            h('a', { class: 'btn-secondary', href: '#/' }, fa('house'), ' Ir al inicio'))))),
    );
  }
  app.focus({ preventScroll: true });
}

initI18n();
initShell(toast);
(async () => {
  try {
    await loadConfig();
  } catch {
    app.replaceChildren(h('p', { class: 'loading' }, 'Falta config.json. Despliega con CDK y Amplify (ver README).'));
    return;
  }
  window.addEventListener('hashchange', route);
  route();
})();
