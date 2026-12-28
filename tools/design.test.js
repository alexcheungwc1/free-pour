// Checks the app against DESIGN.md. Run with: node --test tools/design.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const css = read('style.css').replace(/\/\*[\s\S]*?\*\//g, ''), app = read('app.js');
const decls = p => [...css.matchAll(new RegExp(`(?<![\\w-])(${p})\\s*:([^;}]+)`, 'g'))].map(m => [m[1], m[2].trim()]);

test('all spacing comes from the 8-point scale', () => {
  for (const [p, v] of decls('margin(?:-\\w+)?|padding(?:-\\w+)?|gap')) {
    const raw = v.replace(/var\(--[\w-]+\)/g, '').match(/\d*\.?\d+(px|rem|em)/g) || [];
    assert.deepEqual(raw.filter(x => x !== '1px'), [], `${p}: ${v}`);
  }
});
test('spacing tokens and control sizes sit on the 8-point grid', () => {
  for (const [, k, v] of css.matchAll(/--(s\d+|r-control|r-surface|tap|row|rail|nav|col):(\d+)px/g)) assert.ok(k === 's1' ? v === '4' : v % 8 === 0, `--${k}: ${v}`);
  const ui = css;
  for (const [, p, v] of ui.matchAll(/(?<![\w-])((?:min-|max-)?(?:width|height)):(\d+)px[;}]/g)) assert.ok(v % 8 === 0, `${p}: ${v}`);
});
test('every type size is set with its own line height', () => {
  for (const [, body] of css.matchAll(/\{([^{}]*font-size:var\(--t-[^{}]*)\}/g)) assert.equal(body.match(/font-size:var\(--t-([\w]+)/)[1], body.match(/line-height:var\(--l-([\w]+)/)?.[1] ?? 'small', body);
});
test('type sizes and corners come from tokens, with three weights', () => {
  for (const [, v] of decls('font-size')) assert.ok(/^var\(--t-/.test(v) || ['106.25%', '11px'].includes(v), v);
  for (const [, v] of decls('border-radius')) assert.ok(/^(var\(--r-[\w]+\)|0|\s)+$/.test(v), v);
  for (const [, v] of decls('font-weight')) assert.ok(['400', '500', '600'].includes(v), v);
});
test('motion uses one curve and never bounces', () => { const l = css.match(/cubic-bezier\([^)]*\)/g); assert.equal(new Set(l).size, 1); const [, y1, , y2] = l[0].match(/[\d.]+/g).map(Number); assert.ok(y1 <= 1 && y2 <= 1); });
test('every tab has a full-bleed scene, an icon that moves, and a picture that exists', () => {
  for (const t of ['cellar', 'scan', 'taste', 'pair', 'feed']) { assert.match(css, new RegExp(`\\.on\\[data-v=${t}\\][^{]*\\{[^}]*animation`), t); if (t !== 'cellar') assert.ok(css.includes(`hero-${t}.jpg`), t); }
  for (const [, f] of css.matchAll(/url\(([\w-]+\.jpg)\)/g)) { assert.ok(readFileSync(new URL('../' + f, import.meta.url)).length < 2e5, f); assert.ok(read('sw.js').includes(`'${f}'`), f); }
});
test('glass falls back to solid for reduced transparency and more contrast', () => { for (const q of ['prefers-reduced-transparency:reduce', 'prefers-contrast:more']) assert.match(css, new RegExp(`${q}\\)\\{:root\\{[^}]*--g2:var\\(--card\\)[^}]*--glow:0`)); });
test('the cellar palette is used as given', () => { for (const v of ['--accent:#650320', '--on-accent:#fff7df', '--gold:#e6ac08', '--bg:#fbf7f1', '--card:#ffffff', '--txt:#302127', '--dim:#715f63', '--good:#285940', '--warn:#845400']) assert.ok(css.includes(v), v); });
test('no API key and no calls to Claude', () => { for (const x of [app, readFileSync(new URL('../index.html', import.meta.url), 'utf8')]) assert.ok(!/api\.anthropic|sk-ant|getKey|Connect Claude/.test(x)); });
test('wines are only added by scanning', () => assert.ok(!/data-a="form"|'form'|Add a wine/.test(app)));
test('no styling hides in the app code', () => assert.ok(!/style="/.test(app)));
test('text contrast is at least 4.5:1 in light and dark', () => {
  const [light, dark] = [...css.matchAll(/:root\{([^}]*--bg[^}]*)\}/g)].map(m => Object.fromEntries([...m[1].matchAll(/--([\w-]+):(#\w{6,8})/g)].map(x => [x[1], x[2]])));
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), hex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  // Floating glass can pass over anything, so check it over pure black and pure white.
  for (const t of [light, dark]) for (const g of ['g2', 'g3']) for (const [n, back] of [['black', 0], ['white', 255]]) { const a = parseInt(t[g].slice(7), 16) / 255; t[`${g} over ${n}`] = hex(rgb(t[g]).map(v => v * a + back * (1 - a))); }
  // The ambient light sits behind the page. Blurred and brightened, the darkest scene stays above 60 and the lightest can reach white.
  const glows = [...css.matchAll(/--glow:(\.\d+)/g)].map(m => +m[1]); [light, dark].forEach((t, i) => { for (const [n, back] of [['black', 60], ['white', 255]]) if (i === 0 ? n === 'black' : n === 'white') t['page in light'] = hex(rgb(t.bg).map(v => v * (1 - glows[i]) + back * glows[i])); });
  const glass = ['page in light', 'g2 over black', 'g2 over white', 'g3 over black', 'g3 over white'];
  const L = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
  for (const [n, t] of [['light', light], ['dark', dark]]) for (const [f, bs] of [['txt', ['bg', 'card', 'fill', ...glass]], ['dim', ['bg', 'card', 'fill', ...glass]], ['accent', ['bg', 'card', 'fill', ...glass]], ['warn', ['card', ...glass]], ['bad', ['card', 'fill', 'bg']], ['good', ['bg', 'card', ...glass]], ['on-accent', ['go']], ['on-inv', ['inv']]]) for (const b of bs) {
    const [x, y] = [L(t[f]), L(t[b])].sort((p, q) => q - p), r = (x + .05) / (y + .05); assert.ok(r >= 4.5, `${n} ${f} on ${b}: ${r.toFixed(2)}`);
  }
});
