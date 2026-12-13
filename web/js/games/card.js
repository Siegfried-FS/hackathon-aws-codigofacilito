import { h } from '../dom.js';
// A traditional lotería card: number, artwork (generated illustration if the theme has it, else official service icon), name.
export function lotCard(theme, card, { size = 'md', marked = false } = {}) {
  const art = card.image || card.icon;
  return h('div', { class: `lot-card lot-${size} ${card.image ? 'has-image' : ''} ${marked ? 'marked' : ''}` },
    h('span', { class: 'lot-num' }, String(card.id)),
    h('div', { class: 'lot-art' }, art ? h('img', { src: `${theme.assetBase}${art}`, alt: '', loading: 'lazy' }) : null),
    h('span', { class: 'lot-name' }, card.name));
}
