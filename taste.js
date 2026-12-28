// Reads tasting notes, both the suggested ones and your own words, and turns them into what to try next.
import { split, grapeInfo, rating, title } from './core.js';
const low = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").toLowerCase();

// label, other words for it, wine types it is suggested for
const R = 'Red', W = 'White', B = 'Sparkling', P = 'Rosé', O = 'Orange', D = 'Dessert', F = 'Fortified';
const T = (name, re, ...types) => ({ name, re: new RegExp(`\\b(?:${re})\\b`, 'g'), types });
export const FLAVORS = [
  T('Red cherry', 'cherry|cherries', R), T('Blackberry', 'blackberry|blackberries|bramble|dark fruits?|black fruits?', R), T('Blackcurrant', 'blackcurrants?|cassis|black currants?', R), T('Plum', 'plums?|plummy', R), T('Strawberry', 'strawberry|strawberries', R, P), T('Raspberry', 'raspberry|raspberries|red fruits?', R, P),
  T('Black pepper', 'pepper|peppery|spice|spicy|spices', R), T('Violet', 'violets?', R), T('Vanilla', 'vanilla|oak|oaky', R, W), T('Cedar', 'cedar|pencil', R), T('Tobacco', 'tobacco|cigar', R), T('Leather', 'leather|leathery', R), T('Earth', 'earth|earthy|forest floor|soil', R), T('Mushroom', 'mushrooms?|truffles?', R), T('Chocolate', 'chocolate|cocoa|mocha', R, F), T('Smoke', 'smoke|smoky', R), T('Dried herbs', 'herbs?|herbal|thyme|sage', R),
  T('Lemon', 'lemon|lemony|citrus|citrusy', W, B, O), T('Lime', 'limes?', W), T('Grapefruit', 'grapefruit', W, P), T('Green apple', 'apples?', W, B), T('Pear', 'pears?', W, B), T('Peach', 'peach|peaches|peachy|stone fruits?', W, P), T('Tropical fruit', 'tropical|pineapple|mango|passion fruit|passionfruit', W), T('Honey', 'honey|honeyed', W, D, O), T('Butter', 'butter|buttery|creamy', W), T('Mineral', 'minerals?|minerality|stony|chalky|flinty?|saline|salty', W, B), T('Grass', 'grass|grassy|green pepper', W), T('Flowers', 'flowers?|floral|rose petals?|blossom|jasmine|lychee', W, P), T('Brioche', 'brioche|toast|toasty|yeasty|bread', B), T('Almond', 'almonds?|nuts?|nutty|walnuts?|hazelnuts?', B, F, O),
  T('Melon', 'melon|watermelon', P), T('Apricot', 'apricots?|marmalade', D, O), T('Caramel', 'caramel|toffee|butterscotch', D, F), T('Raisin', 'raisins?|figs?|dates|dried fruits?', D, F), T('Orange peel', 'orange peel|orange zest', D, O)];
const ALL = [R, W, B, P, O, D, F];
export const FEEL = [
  T('Light', 'light|light-bodied|delicate', R, W, B, P), T('Full-bodied', 'full|full-bodied|big|bold|powerful|heavy', R, W), T('Smooth', 'smooth|soft|round|silky|velvety|plush', ...ALL), T('Crisp', 'crisp|fresh|bright|zippy|zesty|refreshing', W, B, P, O), T('Firm tannin', 'tannins?|tannic|grippy|structured', R, O), T('Rich', 'rich|jammy|dense|concentrated', R, W, D, F), T('A little sweet', 'sweet|off-dry', W, B, P, D, F), T('Complex', 'complex|layered|complexity', ...ALL), T('Long finish', 'long finish|lingers|lingering|long', ...ALL)];
// What was wrong, and which way the next wine should lean.
const X = (name, re, lean, ...types) => ({ ...T(name, re, ...types), lean });
export const WISH = [
  X('Too sweet', "too sweet|cloying|sugary", { sweet: -2 }, ...ALL), X('Too sharp', 'too (?:sharp|acidic|tart|sour)|sour', { acid: -2 }, W, B, P, R, O), X('Too tannic', 'too (?:tannic|bitter|drying|grippy|astringent)|astringent', { tannin: -2 }, R, O), X('Too light', 'too (?:light|thin)|thin|watery', { body: 2 }, R, W, P), X('Too heavy', 'too (?:heavy|big|bold|rich|full|jammy)', { body: -2 }, R, W, D, F), X('Too oaky', 'too (?:oaky|much oak|buttery)', { oak: -1 }, R, W), X('Simple or short', 'too simple|simple|short finish|short|boring|flat|bland', {}, ...ALL)];
const TERMS = [...WISH, ...FLAVORS, ...FEEL], NOT = /\b(?:no|not|without|lacks?|lacking|never|hardly|isn't|wasn't|didn't|less)\s+(?:(?!but\b|just\b|only\b|and\b)[\w'-]+\s+){0,2}$/;

// Every suggested note found in a tasting: the ones tapped, plus the ones in the typed words.
export function readNotes(t) {
  const out = new Set((t.tags || []).filter(x => TERMS.some(y => y.name === x))); let s = low(t.notes);
  for (const x of TERMS) s = s.replace(x.re, (m, ...a) => { const at = a.at(-2); if (NOT.test(s.slice(Math.max(0, at - 48), at))) return m; out.add(x.name); return WISH.includes(x) ? '#'.repeat(m.length) : m; });
  return [...out];
}
// Suggestions for the form. Flavors typical of the grape come first.
export function suggest(w) {
  const about = low(split(w.grapes).map(g => grapeInfo(g)?.about).join(' ')), own = l => l.filter(x => x.types.includes(w.type)), typical = x => about.search(x.re) >= 0 ? 0 : 1;
  return [['Flavors', own(FLAVORS).sort((a, b) => typical(a) - typical(b))], ['How it felt', own(FEEL)], ['What you would change', own(WISH)]].map(([h, l]) => [h, l.map(x => x.name)]);
}
export const noteText = t => [(t.tags || []).join(', '), t.notes].filter(Boolean).join('. ');
// Average rating of tastings that mention each flavor or feel, best first. Needs two mentions to count.
export function flavors(all) {
  const m = new Map(), skip = new Set(WISH.map(x => x.name));
  for (const w of all) for (const t of w.tastings || []) if (t.rating) for (const n of readNotes(t)) if (!skip.has(n)) m.set(n, [...m.get(n) || [], t.rating]);
  return [...m].filter(([, r]) => r.length > 1).map(([name, r]) => ({ name, n: r.length, avg: r.reduce((a, b) => a + b, 0) / r.length })).sort((a, b) => b.avg - a.avg || b.n - a.n);
}

// ---------- a step up: places and styles widely seen as a notch more serious than the everyday version ----------
const U = (grape, name, type, body, tannin, acid, sweet, notes, why, oak) => ({ grape, name, type, body, tannin, acid, sweet, notes: notes.split(', '), why, oak });
export const STEPS = [
  U('Cabernet Sauvignon', 'Pauillac or Saint-Julien, Bordeaux', R, 4, 5, 4, 1, 'Blackcurrant, Cedar, Tobacco, Firm tannin, Long finish, Complex', 'Cabernet with more structure and savory detail.', 1),
  U('Cabernet Sauvignon', 'Napa mountain Cabernet, such as Howell Mountain', R, 5, 5, 3, 1, 'Blackberry, Blackcurrant, Chocolate, Vanilla, Full-bodied, Rich', 'Riper and more concentrated, from high vineyards.', 1),
  U('Cabernet Sauvignon', 'Coonawarra or Margaret River, Australia', R, 4, 4, 3, 1, 'Blackcurrant, Dried herbs, Plum, Smooth', 'Polished Cabernet, often good value for its level.', 1),
  U('Merlot', 'Pomerol or Saint-Émilion Grand Cru, Bordeaux', R, 4, 3, 3, 1, 'Plum, Chocolate, Earth, Mushroom, Smooth, Complex', 'Merlot at its most layered.', 1),
  U('Pinot Noir', 'Gevrey-Chambertin or Volnay, Burgundy', R, 3, 3, 4, 1, 'Red cherry, Earth, Mushroom, Violet, Complex, Long finish, Light', 'More earth and perfume than most everyday Pinot.'),
  U('Pinot Noir', 'Single-vineyard Willamette Valley or Sonoma Coast', R, 3, 2, 4, 1, 'Red cherry, Raspberry, Strawberry, Black pepper, Smooth', 'Generous fruit with a clearer sense of place.'),
  U('Syrah', 'Côte-Rôtie or Cornas, Northern Rhône', R, 4, 4, 4, 1, 'Black pepper, Violet, Smoke, Leather, Complex, Firm tannin', 'The savory, peppery side of Syrah.'),
  U('Syrah', 'Old-vine Barossa Shiraz, Australia', R, 5, 4, 3, 1, 'Blackberry, Plum, Chocolate, Vanilla, Rich, Full-bodied', 'Deeper and richer, from very old vines.', 1),
  U('Grenache', 'Châteauneuf-du-Pape or Gigondas, Rhône', R, 5, 3, 3, 1, 'Strawberry, Raspberry, Black pepper, Dried herbs, Leather, Full-bodied', 'Warm red fruit with herbs and more depth.'),
  U('Grenache', 'Priorat, Spain', R, 5, 4, 3, 1, 'Blackberry, Smoke, Mineral, Rich, Full-bodied', 'Dense wines from steep slate slopes.', 1),
  U('Zinfandel', 'Old-vine field blends from Sonoma', R, 4, 3, 3, 1, 'Blackberry, Black pepper, Raspberry, Rich, Complex', 'Old mixed vineyards add spice and balance to the fruit.'),
  U('Malbec', 'Single-vineyard Uco Valley Malbec, Argentina', R, 4, 3, 4, 1, 'Violet, Blackberry, Plum, Mineral, Smooth', 'High vineyards keep it fresher and more fragrant.'),
  U('Malbec', 'Cahors, France', R, 4, 4, 4, 1, 'Plum, Earth, Tobacco, Firm tannin', 'Malbec’s original home: darker and firmer.'),
  U('Nebbiolo', 'Single-vineyard Barolo or Barbaresco', R, 4, 5, 5, 1, 'Red cherry, Leather, Flowers, Earth, Firm tannin, Complex, Long finish', 'Perfume and grip that reward patience.'),
  U('Sangiovese', 'Brunello di Montalcino or Chianti Classico Gran Selezione', R, 4, 4, 4, 1, 'Red cherry, Dried herbs, Leather, Tobacco, Complex, Long finish', 'Longer aging and stricter rules than basic Chianti.'),
  U('Tempranillo', 'Rioja Gran Reserva', R, 3, 3, 4, 1, 'Leather, Tobacco, Vanilla, Red cherry, Smooth, Complex', 'Released after years of aging, so it is ready to drink.', 1),
  U('Tempranillo', 'Ribera del Duero Reserva', R, 5, 4, 3, 1, 'Blackberry, Chocolate, Vanilla, Full-bodied, Rich', 'Darker and more powerful than Rioja.', 1),
  U('Gamay', 'Morgon or Moulin-à-Vent, Beaujolais', R, 3, 2, 4, 1, 'Red cherry, Raspberry, Violet, Earth, Light, Complex', 'Village-level Beaujolais with real depth.'),
  U('Chardonnay', 'Meursault or Puligny-Montrachet, Burgundy', W, 4, 1, 4, 1, 'Butter, Almond, Lemon, Mineral, Rich, Complex, Long finish, Vanilla', 'Richness and freshness in the same glass.', 1),
  U('Chardonnay', 'Chablis Premier Cru', W, 3, 1, 5, 1, 'Lemon, Green apple, Mineral, Crisp, Long finish', 'Lean, stony Chardonnay with little or no obvious oak.'),
  U('Sauvignon Blanc', 'Single-vineyard Sancerre or Pouilly-Fumé, Loire', W, 2, 1, 5, 1, 'Lemon, Grapefruit, Mineral, Smoke, Grass, Crisp', 'Less tropical, more stony and precise.'),
  U('Sauvignon Blanc', 'White Pessac-Léognan, Bordeaux', W, 3, 1, 4, 1, 'Grapefruit, Peach, Honey, Vanilla, Rich, Complex', 'Blended with Semillon and often aged in oak.', 1),
  U('Riesling', 'Dry Riesling from top German sites, labeled GG', W, 3, 1, 5, 1, 'Lime, Peach, Mineral, Crisp, Long finish, Complex', 'Fully dry, from the best-ranked vineyards.'),
  U('Riesling', 'Mosel Kabinett or Spätlese', W, 1, 1, 5, 3, 'Lime, Green apple, Peach, Light, A little sweet', 'Light and gently sweet, balanced by bright acidity.'),
  U('Chenin Blanc', 'Savennières or dry Vouvray, Loire', W, 3, 1, 5, 1, 'Green apple, Honey, Mineral, Pear, Complex', 'Chenin with grip and years of life ahead.'),
  U('Pinot Gris', 'Alsace Grand Cru Pinot Gris', W, 4, 1, 3, 2, 'Pear, Honey, Smoke, Rich, Full-bodied', 'Far richer than light Pinot Grigio.'),
  U('Pinot Gris', 'Collio Pinot Grigio, northeast Italy', W, 3, 1, 4, 1, 'Pear, Green apple, Almond, Mineral, Crisp', 'Hillside vineyards give more texture and flavor.'),
  U('Grüner Veltliner', 'Wachau Smaragd, Austria', W, 4, 1, 4, 1, 'Black pepper, Green apple, Mineral, Rich, Complex', 'The ripest, fullest dry style from the Wachau.'),
  U('Gewürztraminer', 'Alsace Grand Cru Gewürztraminer', W, 4, 1, 2, 2, 'Flowers, Tropical fruit, Honey, Rich, Complex', 'More concentrated, from the best slopes.'),
  U('', 'Grower Champagne', B, 3, 1, 5, 1, 'Brioche, Lemon, Green apple, Mineral, Crisp, Complex', 'Made by the people who grow the grapes, so styles vary a lot.'),
  U('', 'Franciacorta, Italy', B, 3, 1, 4, 1, 'Brioche, Almond, Pear, Smooth', 'Made the same way as Champagne, from a warmer place.'),
  U('', 'Conegliano Valdobbiadene Superiore Prosecco', B, 2, 1, 4, 2, 'Pear, Green apple, Flowers, Light', 'Steep hillside vineyards rather than flat land.'),
  U('', 'Bandol rosé, Provence', P, 3, 1, 4, 1, 'Strawberry, Peach, Dried herbs, Full-bodied, Complex', 'A fuller rosé that suits a meal.'),
  U('', 'Tavel, Rhône', P, 4, 2, 3, 1, 'Strawberry, Raspberry, Melon, Rich', 'Deep-colored rosé with the weight of a light red.'),
  U('', 'Sauternes, Bordeaux', D, 5, 1, 4, 5, 'Honey, Apricot, Orange peel, Rich, Long finish', 'Very sweet, with acidity to balance it.'),
  U('', 'Tokaji Aszú, Hungary', D, 4, 1, 5, 5, 'Apricot, Honey, Orange peel, Complex', 'As sweet as Sauternes but sharper and fresher.'),
  U('', '20-year-old tawny Port', F, 4, 2, 3, 5, 'Caramel, Almond, Raisin, Smooth, Complex', 'Long barrel aging brings nuts and caramel.', 1),
  U('', 'Skin-contact Ribolla Gialla, northeast Italy', O, 4, 3, 4, 1, 'Apricot, Honey, Almond, Orange peel, Complex', 'From one of the classic homes of orange wine.')];

// Styles close to a wine you rated, leaning the way your notes point. No rating, no advice.
export function stepUp(w, n = 3) {
  const r = rating(w) || (w.fav ? 5 : 0); if (!r) return [];
  const notes = [...new Set((w.tastings || []).flatMap(readNotes))], change = WISH.filter(x => notes.includes(x.name)), liked = notes.filter(x => !change.some(c => c.name === x));
  const names = split(w.grapes).map(g => grapeInfo(g)?.name).filter(Boolean), g = names[0] && grapeInfo(names[0]), want = {}, self = low(`${title(w)} ${w.region}`);
  for (const k of ['body', 'tannin', 'acid', 'sweet']) { const base = w[k] ?? (g?.type === w.type ? g[k] : null); if (base != null) want[k] = Math.max(1, Math.min(5, base + change.reduce((s, c) => s + (c.lean[k] || 0), 0))); }
  const noOak = change.some(c => c.lean.oak), dims = Object.keys(want);
  // A wine you disliked says nothing in favor of its own grape.
  const grape = r >= 3 ? 1 : 0;
  return STEPS.filter(s => s.type === w.type).map(s => {
    const near = dims.length ? 1 - dims.reduce((t, k) => t + Math.abs(want[k] - s[k]), 0) / (3 * dims.length) : .5, both = liked.filter(x => s.notes.includes(x));
    const at = names.indexOf(s.grape), same = at < 0 ? 0 : at ? .6 : 1;
    // Already there: the wine is from one of the places named.
    const there = low(s.name).split(/,| or | such as /).some(p => p.trim().length > 5 && self.includes(p.trim()));
    const why = [r >= 3 && both.length && `You noted ${both.slice(0, 3).map(low).join(', ')}`, ...change.filter(c => Object.entries(c.lean).some(([k, v]) => k === 'oak' ? !s.oak : w[k] != null && (s[k] - w[k]) * v > 0)).map(c => `Less ${low(c.name).replace('too ', '')} for you`)].filter(Boolean);
    return { ...s, why2: why, score: near + grape * same + (r >= 3 ? Math.min(.8, .25 * both.length) : 0) - (noOak && s.oak ? .6 : 0) - (there ? 2 : 0) - change.filter(c => Object.entries(c.lean).some(([k, v]) => want[k] != null && (s[k] - (w[k] ?? g?.[k])) * v <= 0)).length * .5 };
  }).sort((a, b) => b.score - a.score).slice(0, n);
}
