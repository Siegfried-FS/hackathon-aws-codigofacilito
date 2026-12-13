// Navbar behaviour (hamburger, palette switcher) without inline handlers.
const THEMES = ['naranja', 'claro'];
const NAMES = { naranja: 'Naranja', claro: 'Claro (mucha luz)' };

export function initShell(onToast) {
  const burger = document.getElementById('btn-hamburger');
  const menu = document.getElementById('mobile-menu');
  const close = () => { burger.setAttribute('aria-expanded', 'false'); menu.classList.remove('open'); menu.setAttribute('aria-hidden', 'true'); };
  burger.addEventListener('click', () => {
    const open = burger.getAttribute('aria-expanded') === 'true';
    burger.setAttribute('aria-expanded', String(!open));
    menu.classList.toggle('open', !open);
    menu.setAttribute('aria-hidden', String(open));
  });
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', close));
  const cycle = () => {
    const cur = document.documentElement.getAttribute('data-theme') || 'naranja';
    const next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('arcade-theme', next); } catch { /* ignore */ }
    onToast?.(`Paleta: ${NAMES[next]}`);
    close();
  };
  document.getElementById('btn-theme').addEventListener('click', cycle);
  document.getElementById('btn-theme-mobile').addEventListener('click', cycle);
}

export function setActiveNav(key) {
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === key));
}
