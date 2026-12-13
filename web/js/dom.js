// Tiny DOM helper. Always uses textContent, never innerHTML, so nicknames and theme text cannot inject markup.
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === false || v == null) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.setAttribute('style', v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k in el && k !== 'list' && !k.startsWith('aria')) { try { el[k] = v; } catch { el.setAttribute(k, v); } }
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}
export const $ = (sel, root = document) => root.querySelector(sel);
/** Font Awesome icon (decorative). */
export const fa = (name, style = 'solid') => h('i', { class: `fa-${style} fa-${name}`, 'aria-hidden': 'true' });

let toastTimer;
export function toast(msg, kind = 'info') {
  const t = $('#toast');
  const icon = kind === 'error' ? 'circle-exclamation' : kind === 'win' ? 'trophy' : 'circle-info';
  t.replaceChildren(fa(icon), h('span', {}, msg));
  t.dataset.kind = kind;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 4200);
}

/**
 * Themed replacement for window.confirm(). Resolves true/false. Esc and a click outside cancel.
 * Cancel gets the first focus so a stray Enter never confirms a destructive action.
 */
export function confirmDialog(message, { title = '¿Seguro?', ok = 'Aceptar', cancel = 'Cancelar', danger = false, icon = 'circle-question' } = {}) {
  return new Promise((resolve) => {
    const finish = (value) => { dlg.close(); dlg.remove(); resolve(value); };
    const dlg = h('dialog', { class: 'ac-dialog', 'aria-labelledby': 'ac-dialog-title' },
      h('div', { class: 'ac-dialog-body' },
        h('h2', { id: 'ac-dialog-title', class: 'ac-dialog-title' }, fa(icon), ` ${title}`),
        h('p', { class: 'ac-dialog-text' }, message),
        h('div', { class: 'ac-dialog-actions' },
          h('button', { type: 'button', class: 'btn-secondary small', onclick: () => finish(false) }, cancel),
          h('button', { type: 'button', class: `btn-primary small ${danger ? 'danger' : ''}`, onclick: () => finish(true) }, ok))));
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); finish(false); });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) finish(false); });
    document.body.append(dlg);
    dlg.showModal();
  });
}
