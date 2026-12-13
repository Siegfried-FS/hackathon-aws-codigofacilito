import { describe, expect, it } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { builtInThemes, validateTheme } from '../src/themes.js';

describe('themes', () => {
  it('every built-in theme is valid and its icon/image files exist', () => {
    const all = builtInThemes();
    expect(all.size).toBeGreaterThan(0);
    for (const t of all.values()) {
      validateTheme(t);
      for (const c of t.cards) {
        for (const f of [c.icon, c.image]) {
          if (!f) continue;
          const path = `themes/${t.id}/${f}`;
          expect(existsSync(path), path).toBe(true);
          expect(statSync(path).size, `${path} too big`).toBeLessThan(400_000);
        }
      }
    }
  });
  it('aws-cloud ships enough trivia for Pirinola and Papalote, with clean answer options', () => {
    const t = builtInThemes().get('aws-cloud')!;
    expect(t.trivia!.length).toBeGreaterThanOrEqual(40);
    const seen = new Set<string>();
    for (const q of t.trivia!) {
      expect(seen.has(q.q), `duplicate question: ${q.q}`).toBe(false);
      seen.add(q.q);
      expect(q.opts).toHaveLength(4);
      expect(new Set(q.opts).size, q.q).toBe(4);
      expect(q.exp?.length ?? 0, q.q).toBeGreaterThan(10);
    }
    // the right answer is not always in the same place
    expect(new Set(t.trivia!.map((q) => q.correct)).size).toBe(4);
  });
  it('every aws-cloud card explains what the service does, without giving its own name away', () => {
    const t = builtInThemes().get('aws-cloud')!;
    for (const c of t.cards) {
      expect(c.desc, `card ${c.name} has no desc`).toBeTruthy();
      expect(c.desc!.length).toBeLessThanOrEqual(160);
      const word = c.name.replace(/^(Amazon|AWS)\s+/i, '').toLowerCase();
      expect(c.desc!.toLowerCase().includes(word), `${c.name}: the desc names the service`).toBe(false);
    }
  });
  it('rejects a card description that is empty or too long', () => {
    const t = structuredClone(builtInThemes().get('aws-cloud')!);
    t.cards[0].desc = '   ';
    expect(() => validateTheme(t)).toThrow(/desc/);
    t.cards[0].desc = 'x'.repeat(161);
    expect(() => validateTheme(t)).toThrow(/desc/);
  });
  it('every built-in theme ships clean content: descriptions, trivia and room names', () => {
    const all = builtInThemes();
    expect(all.has('python-basico')).toBe(true); // the example for other subjects
    for (const t of all.values()) {
      for (const c of t.cards) {
        expect(c.desc, `${t.id}/${c.name} has no desc`).toBeTruthy();
        // neither the description nor the rhyme may give the name away (they double as hints in Deploy fallido)
        const word = c.name.replace(/^(Amazon|AWS)\s+/i, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(`(^|[^\\p{L}\\p{N}])${word}([^\\p{L}\\p{N}]|$)`, 'iu');
        expect(re.test(c.desc!), `${t.id}/${c.name}: desc names the card`).toBe(false);
        expect(re.test(c.rhyme), `${t.id}/${c.name}: rhyme names the card`).toBe(false);
      }
      expect(t.trivia!.length, `${t.id} trivia`).toBeGreaterThanOrEqual(10);
      for (const q of t.trivia!) {
        expect(new Set(q.opts).size, q.q).toBe(q.opts.length);
        expect(q.exp, q.q).toBeTruthy();
      }
      expect(t.roomNames!.length, `${t.id} roomNames`).toBeGreaterThanOrEqual(10);
      expect(new Set(t.roomNames).size).toBe(t.roomNames!.length);
    }
  });
  it('translated twins line up card by card and question by question', () => {
    const all = builtInThemes();
    let pairs = 0;
    for (const t of all.values()) {
      for (const [lang, id] of Object.entries(t.translations ?? {})) {
        const twin = all.get(id);
        expect(twin, `${t.id} -> ${id} missing`).toBeTruthy();
        expect(twin!.language.startsWith(lang), `${id} language`).toBe(true);
        expect(twin!.translations?.[t.language.slice(0, 2)], `${id} must point back to ${t.id}`).toBe(t.id);
        expect(twin!.cards.map((c) => [c.id, c.name])).toEqual(t.cards.map((c) => [c.id, c.name]));
        expect(twin!.levels.map((l) => l.cardIds)).toEqual(t.levels.map((l) => l.cardIds));
        expect(twin!.trivia!.map((q) => [q.correct, q.opts.length])).toEqual(t.trivia!.map((q) => [q.correct, q.opts.length]));
        pairs++;
      }
    }
    expect(pairs).toBeGreaterThanOrEqual(2);
  });
});
