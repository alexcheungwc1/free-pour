// Everything that can be worked out without a screen: windows, match score, pairing, journeys, CSV.
export const TYPES = ['Red', 'White', 'Sparkling', 'Rosé', 'Orange', 'Dessert', 'Fortified'];
export const PROFILE = [['body', 'Body'], ['tannin', 'Tannin'], ['acid', 'Acidity'], ['sweet', 'Sweetness']];
export const num = v => { if (v === '' || v == null) return null; const n = +String(v).replace(/[$,\s]/g, ''); return isFinite(n) ? n : null; };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const today = () => new Date().toLocaleDateString('en-CA');
const low = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const split = s => String(s ?? '').split(/[,;]/).map(x => x.trim()).filter(Boolean);
export const grapesOf = w => split(w.grapes).map(low);
export const title = w => [w.producer, w.name].filter(Boolean).join(' ') || 'Unnamed wine';
const hay = w => low([w.type, w.producer, w.name, w.region, w.country, w.grapes].join(' '));

// ---------- grape guide: typical styles, used for the guide and to estimate blanks ----------
// name, other names, type, body, tannin, acidity, sweetness, years after the vintage to drink, pairs with, what to know
export const GRAPES = [
  ['Cabernet Sauvignon', '', 'Red', 5, 5, 3, 1, 4, 15, 'Steak, lamb, hard cheese', 'Blackcurrant and cedar with firm tannin. Often softened with Merlot.'],
  ['Merlot', '', 'Red', 4, 3, 3, 1, 3, 10, 'Roast chicken, pork, mushrooms', 'Plum and chocolate. Rounder and softer than Cabernet.'],
  ['Pinot Noir', 'spatburgunder', 'Red', 2, 2, 4, 1, 2, 9, 'Duck, salmon, mushrooms', 'Red cherry and forest floor. Pale, silky and quick to show where it grew.'],
  ['Syrah', 'shiraz', 'Red', 5, 4, 3, 1, 3, 12, 'Barbecue, lamb, stews', 'Black pepper and dark fruit. Savory in the Rhône, riper in Australia as Shiraz.'],
  ['Grenache', 'garnacha', 'Red', 4, 2, 2, 1, 2, 9, 'Roast pork, stews, spiced dishes', 'Strawberry and spice with generous alcohol. The base of many Rhône blends.'],
  ['Zinfandel', 'primitivo', 'Red', 4, 3, 3, 1, 2, 8, 'Barbecue, burgers, pizza', 'Jammy berries and pepper. The same grape as Primitivo in Italy.'],
  ['Malbec', '', 'Red', 4, 3, 3, 1, 2, 9, 'Steak, burgers, blue cheese', 'Blackberry and violet. From southwest France, now best known from Argentina.'],
  ['Nebbiolo', '', 'Red', 4, 5, 5, 1, 6, 20, 'Truffles, braised beef, aged cheese', 'Rose, tar and cherry. Pale in color but very firm. The grape of Barolo.'],
  ['Sangiovese', 'brunello', 'Red', 3, 4, 4, 1, 3, 11, 'Tomato pasta, pizza, steak', 'Sour cherry and dried herbs. The grape of Chianti and Brunello.'],
  ['Tempranillo', 'tinto fino', 'Red', 4, 4, 3, 1, 3, 13, 'Lamb, ham, roast pork', 'Red fruit, leather and vanilla from oak. The grape of Rioja.'],
  ['Gamay', '', 'Red', 2, 1, 4, 1, 1, 5, 'Charcuterie, roast chicken, salmon', 'Juicy red fruit. The grape of Beaujolais. Good slightly chilled.'],
  ['Chardonnay', '', 'White', 3, 1, 3, 1, 1, 7, 'Roast chicken, lobster, creamy dishes', 'Lean in Chablis, buttery with oak and warmth. The winemaker decides a lot.'],
  ['Sauvignon Blanc', '', 'White', 2, 1, 5, 1, 1, 4, 'Oysters, goat cheese, salads', 'Citrus, grass and passion fruit. Usually best young.'],
  ['Riesling', '', 'White', 2, 1, 5, 2, 1, 12, 'Spicy food, sushi, pork', 'Lime, peach and petrol with age. Runs from bone dry to very sweet.'],
  ['Chenin Blanc', '', 'White', 3, 1, 5, 1, 1, 10, 'Pork, shellfish, soft cheese', 'Apple, honey and wool. Can be dry, sweet or sparkling.'],
  ['Pinot Gris', 'pinot grigio', 'White', 2, 1, 3, 1, 1, 4, 'Fish, salads, light pasta', 'Light and crisp in Italy, rich and spicy in Alsace.'],
  ['Grüner Veltliner', 'gruner', 'White', 2, 1, 4, 1, 1, 7, 'Vegetables, schnitzel, sushi', 'White pepper and green apple. Handles asparagus and artichoke.'],
  ['Gewürztraminer', '', 'White', 4, 1, 2, 2, 1, 6, 'Spicy food, strong cheese', 'Lychee, rose and ginger. Low acidity, so it feels rich.'],
].map(([name, aka, type, body, tannin, acid, sweet, from, to, pairs, about]) => ({ name, aka, type, body, tannin, acid, sweet, from, to, pairs, about }));
export const grapeInfo = g => { const n = low(g); return n ? GRAPES.find(x => low(x.name) === n || x.aka && low(x.aka) === n) || null : null; };

// Fills only what is blank, from the first grape the guide knows, and says so with w.est.
export function estimate(w) {
  const g = split(w.grapes).map(grapeInfo).find(Boolean), o = { ...w }; if (!g) return o;
  const plain = ['Red', 'White'].includes(w.type) && w.type === g.type;
  let used = false; const put = (k, v) => { if (o[k] == null || o[k] === '') { o[k] = v; used = true; } };
  if (plain) { for (const [k] of PROFILE) put(k, g[k]); if (o.vintage && o.from == null && o.to == null) { put('from', o.vintage + g.from); put('to', o.vintage + g.to); } put('pairings', g.pairs); }
  if (used) o.est = true; return o;
}

// ---------- inventory ----------
export const qty = w => (w.bottles || []).reduce((s, b) => s + (+b.qty || 0), 0);
export const paid = w => (w.bottles || []).reduce((s, b) => s + (+b.qty || 0) * (+b.price || 0), 0);
// What the bottles are worth: the price paid when known, otherwise the market estimate.
export const worth = w => (w.bottles || []).reduce((s, b) => s + (+b.qty || 0) * (+b.price || +w.price || 0), 0);
export const priceOf = w => (w.bottles || []).find(b => b.price)?.price ?? w.price ?? null;
export const rating = w => { const r = (w.tastings || []).map(t => t.rating).filter(Boolean); return r.length ? r.reduce((a, b) => a + b, 0) / r.length : null; };
// Tried means you logged a tasting, whether or not you own a bottle.
export const tried = w => (w.tastings || []).length > 0;
const latest = w => (w.tastings || []).map(t => String(t.date || '')).sort().at(-1) || '';
export function status(w, year = new Date().getFullYear()) {
  const { from: a, to: b } = w;
  if (a && year < a) return ['hold', `Hold until ${a}`];
  if (!b) return a ? ['ready', 'Ready now'] : ['none', 'No drinking window'];
  if (year > b) return ['past', `Best before ${b + 1}`];
  if (b - year <= 1) return ['soon', year === b ? 'Drink this year' : `Drink by ${b}`];
  return ['ready', `Ready until ${b}`];
}
// Takes one bottle from a lot, the first by default, and drops empty lots.
export function takeOne(w, lot = 0) {
  const bottles = (w.bottles || []).map((b, i) => i === lot ? { ...b, qty: b.qty - 1 } : b).filter(b => b.qty > 0);
  return { ...w, bottles };
}

// ---------- match score ----------
export const NEED = 3;
// Your own ratings, averaged so that wines more like this one count for more.
export function match(w, all) {
  const rated = all.filter(x => x.id !== w.id && rating(x)); if (rated.length < NEED) return null;
  const g = grapesOf(w); let sw = 0, s = 0;
  for (const x of rated) {
    let k = .05; if (x.type === w.type) k += .25;
    if (g.length && grapesOf(x).some(v => g.includes(v))) k += .35;
    if (w.region && low(x.region) === low(w.region)) k += .2; else if (w.country && low(x.country) === low(w.country)) k += .08;
    const d = PROFILE.filter(([p]) => w[p] && x[p]);
    if (d.length) k += .3 * (1 - d.reduce((t, [p]) => t + Math.abs(w[p] - x[p]), 0) / (4 * d.length));
    k *= k; sw += k; s += k * rating(x);
  }
  return Math.max(10, Math.min(99, Math.round(50 + (s / sw - 3) * 30)));
}
// Average rating for each value of something, best first.
export function groups(all, keys) {
  const m = new Map();
  for (const w of all) { const r = rating(w); if (r) for (const k of keys(w)) if (k) { const l = low(k); if (!m.has(l)) m.set(l, { name: k, r: [] }); m.get(l).r.push(r); } }
  return [...m.values()].map(x => ({ name: x.name, n: x.r.length, avg: x.r.reduce((a, b) => a + b, 0) / x.r.length })).sort((a, b) => b.avg - a.avg || b.n - a.n);
}
const verdict = a => a >= 4 ? 'You usually love' : a >= 3 ? 'You usually like' : 'You usually dislike';
// By-the-bottle insights: what your ratings say about this grape, region and type.
export function insights(w, all) {
  const others = all.filter(x => x.id !== w.id), out = [], first = [];
  const look = (keys, mine, noun) => { for (const v of mine) { if (!v) continue; const g = groups(others, keys).find(x => low(x.name) === low(v)); out.push(g ? g.n === 1 ? `You rated your one ${v} ${g.avg.toFixed(1)}` : `${verdict(g.avg)} ${v} (${g.avg.toFixed(1)} from ${g.n})` : ''); if (!g) { out.pop(); first.push(v + noun); } } };
  look(x => split(x.grapes), split(w.grapes).slice(0, 2), ''); look(x => [x.region], [w.region], '');
  if (!out.length && !first.length && w.type) look(x => [x.type], [w.type], ' wine');
  if (first.length) out.push(`${rating(w) ? 'Your first' : 'New to you:'} ${first.length > 1 ? `${first.slice(0, -1).join(', ')} and ${first.at(-1)}` : first[0]}`);
  return out;
}

// ---------- pairing ----------
const F = (name, words, type, want, why) => ({ name, words, type, want, why });
export const FOODS = [
  F('Steak or lamb', 'steak beef lamb ribeye brisket venison burger short rib roast beef', ['Red'], { body: 5, tannin: 4 }, 'firm tannin cuts through rich meat'),
  F('Barbecue', 'barbecue bbq ribs smoked grill sausage', ['Red', 'Rosé'], { body: 4, tannin: 3, acid: 3 }, 'ripe fruit stands up to smoke and sweet sauce'),
  F('Duck or turkey', 'duck turkey goose quail game', ['Red'], { body: 3, tannin: 2, acid: 4 }, 'bright acidity balances the fat'),
  F('Roast chicken', 'chicken poultry', ['White', 'Red'], { body: 3, tannin: 1, acid: 3 }, 'medium body matches the weight of the dish'),
  F('Pork', 'pork ham charcuterie schnitzel', ['White', 'Red', 'Rosé'], { body: 3, tannin: 2, acid: 4 }, 'acidity freshens each bite'),
  F('Fish', 'fish salmon tuna cod halibut trout', ['White', 'Rosé', 'Red'], { body: 2, tannin: 1, acid: 4 }, 'low tannin keeps fish from tasting metallic'),
  F('Shellfish', 'shellfish oyster oysters shrimp prawn crab lobster scallop clam mussel', ['White', 'Sparkling'], { body: 2, tannin: 1, acid: 5 }, 'high acidity works like a squeeze of lemon'),
  F('Sushi', 'sushi sashimi', ['White', 'Sparkling'], { body: 2, tannin: 1, acid: 5 }, 'a light, crisp wine leaves room for delicate flavors'),
  F('Spicy food', 'spicy curry thai indian sichuan szechuan chili korean', ['White', 'Rosé', 'Sparkling'], { body: 2, tannin: 1, acid: 4, sweet: 2 }, 'low tannin and a touch of sweetness calm the heat'),
  F('Tomato pasta or pizza', 'pasta pizza tomato lasagna bolognese spaghetti', ['Red', 'Rosé'], { body: 3, tannin: 3, acid: 4 }, 'tomato needs a wine with acidity to match'),
  F('Mushrooms or truffle', 'mushroom mushrooms truffle risotto', ['Red', 'White'], { body: 3, tannin: 3, acid: 4 }, 'earthy wines echo the dish'),
  F('Creamy dishes', 'cream creamy butter alfredo carbonara', ['White'], { body: 4, tannin: 1, acid: 3 }, 'a fuller white matches the richness'),
  F('Salad or vegetables', 'salad vegetable vegetables vegetarian asparagus greens vegan', ['White', 'Rosé'], { body: 2, tannin: 1, acid: 5 }, 'a crisp wine keeps up with greens and vinaigrette'),
  F('Cheese board', 'cheese', ['White', 'Red', 'Fortified', 'Dessert'], { body: 3, tannin: 2, acid: 4 }, 'acidity cuts through the salt and fat'),
  F('Dessert', 'dessert cake chocolate tart pie', ['Dessert', 'Fortified', 'Sparkling'], { sweet: 5 }, 'the wine should be sweeter than the dish'),
];
export const foodFor = q => { const t = ` ${low(q).replace(/[^a-z ]/g, ' ')} `; if (!t.trim()) return null; return FOODS.find(f => low(f.name) === low(q)) || FOODS.find(f => f.words.split(' ').some(x => t.includes(` ${x} `) || t.includes(` ${x}s `))) || null; };
export function foodFit(w, f, q = '') {
  const dims = Object.entries(f.want).filter(([k]) => w[k]);
  const shape = dims.length ? 1 - dims.reduce((t, [k, v]) => t + Math.abs(w[k] - v), 0) / (4 * dims.length) : .5;
  const at = f.type.indexOf(w.type), type = at < 0 ? 0 : 1 - at * .1;
  const p = low(w.pairings), named = p && [...low(q).split(/\W+/), ...f.words.split(' ')].some(x => x.length > 3 && p.includes(x));
  return Math.min(1, .45 * shape + .4 * type + (named ? .15 : 0));
}
// What to open: food first, then how soon the bottle needs drinking, then your taste.
export function pick(all, q = '', year = new Date().getFullYear()) {
  const f = foodFor(q);
  return all.filter(w => qty(w) > 0).map(w => {
    const [s, label] = status(w, year), when = { past: .9, soon: 1, ready: .75, none: .5, hold: .05 }[s], m = match(w, all), own = rating(w), like = own ? own / 5 : m ? m / 100 : .6, fit = f ? foodFit(w, f, q) : null;
    const why = [f && fit >= .7 && `Suits ${f.name.toLowerCase()}: ${f.why}`, f && fit < .7 && `Not a classic match for ${f.name.toLowerCase()}`, label, own ? `You rated it ${own.toFixed(1)}` : m && `${m}% match`].filter(Boolean);
    return { w, fit, score: f ? .6 * fit + .25 * when + .15 * like : .65 * when + .35 * like, why };
  }).sort((a, b) => b.score - a.score);
}

// ---------- tasting journeys ----------
const S = (t, re, cue) => ({ t, re, cue });
export const JOURNEYS = [
  { id: 'grapes', name: 'The noble grapes', about: 'Six grapes that most wine lists are built on.', steps: [S('Cabernet Sauvignon', /cabernet sauv/, 'Notice the drying grip on your gums. That is tannin.'), S('Merlot', /merlot/, 'Compare the grip with Cabernet. It should feel rounder.'), S('Pinot Noir', /pinot n(oir|ero)|spatburgunder/, 'Look at how pale it is, then see how much aroma it has.'), S('Chardonnay', /chardonnay|chablis/, 'Is it lean and citrusy, or buttery? Butter and vanilla come from the cellar.'), S('Sauvignon Blanc', /sauvignon blanc|sancerre/, 'Notice how much your mouth waters. That is acidity.'), S('Riesling', /riesling/, 'Check for sweetness and acidity together. They hide each other.')] },
  { id: 'italy', name: 'Italy, north to south', about: 'One bottle from each of five regions.', steps: [S('Piedmont', /piedmont|piemonte|barolo|barbaresco|barbera|langhe/, 'Nebbiolo looks light but grips hard. Try it with food.'), S('Veneto', /veneto|valpolicella|amarone|soave|prosecco/, 'Amarone is made from dried grapes. Look for raisin and high alcohol.'), S('Tuscany', /tuscany|toscana|chianti|brunello|montepulciano|bolgheri/, 'Look for sour cherry and dried herbs, then try it with tomato.'), S('Campania', /campania|taurasi|fiano|greco|falanghina|aglianico/, 'Volcanic soils here often give a salty, smoky edge.'), S('Sicily', /sicil|etna|nero d.avola/, 'Compare an Etna red with your Piedmont bottle. They can be surprisingly close.')] },
  { id: 'bordeaux', name: 'Bordeaux basics', about: 'Left bank, right bank and beyond.', steps: [S('Left bank red', /saint-julien|st-julien|pauillac|margaux|saint-estephe|medoc|graves|pessac/, 'Cabernet leads here: blackcurrant, cedar and firm structure.'), S('Right bank red', /saint-emilion|st-emilion|pomerol|fronsac/, 'Merlot leads here: plum, softer edges, often ready sooner.'), S('Dry white Bordeaux', /(?=.*white)(?=.*(bordeaux|graves|pessac|entre-deux))/, 'Semillon adds a waxy weight to Sauvignon Blanc.'), S('Sauternes', /sauternes|barsac/, 'Find the acidity under the sweetness. It keeps the wine from cloying.')] },
  { id: 'burgundy', name: 'Burgundy and its cousins', about: 'Two grapes, many places.', steps: [S('Red Burgundy', /(?=.*(burgundy|bourgogne|cote d))(?=.*(red|pinot))/, 'Look for earth and spice behind the fruit.'), S('White Burgundy', /(?=.*(burgundy|bourgogne|chablis))(?=.*(white|chardonnay))/, 'Notice texture as much as flavor.'), S('Beaujolais', /beaujolais|gamay|morgon|fleurie|moulin-a-vent/, 'Chill it for 20 minutes and see how the fruit lifts.'), S('Pinot Noir from elsewhere', /^(?!.*(burgundy|bourgogne)).*pinot noir/, 'Taste it against red Burgundy. Warmer places taste riper.')] },
  { id: 'california', name: 'Around California', about: 'Four regions close to home.', steps: [S('Napa Valley', /napa|oakville|rutherford|stags leap/, 'Look for ripe black fruit and plush tannin.'), S('Sonoma', /sonoma|russian river|dry creek|alexander valley/, 'Fog cools the coast here. Compare with Napa.'), S('Santa Cruz Mountains', /santa cruz/, 'Mountain fruit tends to be leaner and firmer.'), S('Central Coast', /paso robles|santa barbara|central coast|santa ynez|sta\.? rita|monterey|santa lucia/, 'Try a Rhône grape or a coastal Pinot Noir.')] },
  { id: 'bubbles', name: 'Bubbles', about: 'Three ways to make wine sparkle.', steps: [S('Champagne', /champagne/, 'Toast and brioche come from aging on spent yeast.'), S('Cava or crémant', /cava|cremant/, 'Made the same way as Champagne, usually for much less.'), S('Prosecco', /prosecco/, 'Made in tanks, so it stays fruity: pear and white flowers.')] },
];
export function progress(j, all) {
  const tasted = all.filter(w => (w.tastings || []).length);
  const steps = j.steps.map(s => ({ ...s, done: tasted.find(w => s.re.test(hay(w))) || null }));
  return { steps, n: steps.filter(s => s.done).length };
}

// Notes that mention this wine's producer, region or grapes, in either direction.
export function related(w, notes) {
  const keys = [w.producer, w.region, ...split(w.grapes), ...split(w.grapes).map(g => grapeInfo(g)?.name)].filter(Boolean).map(low);
  return notes.filter(n => n.wine === w.id || keys.some(k => k.length > 2 && low(n.title).includes(k)));
}

// ---------- search and filters ----------
export function search(all, f, year) {
  const q = low(f.q), has = (v, x) => !v || low(x) === low(v);
  const list = all.filter(w => {
    const t = low([w.producer, w.name, w.region, w.country, w.grapes, w.vintage, w.type, w.pairings, w.lists, w.taste, w.notes, ...(w.bottles || []).map(b => b.location)].join(' '));
    if (q && !q.split(/\s+/).every(x => t.includes(x))) return false;
    if (!has(f.type, w.type) || !has(f.country, w.country)) return false;
    if (f.location && !(w.bottles || []).some(b => low(b.location) === low(f.location))) return false;
    if (f.list && !split(w.lists).some(l => low(l) === low(f.list))) return false;
    if (f.max && !(priceOf(w) != null && priceOf(w) <= +f.max)) return false;
    if (f.show === 'wish') return !!w.wish; if (f.show === 'fav') return !!w.fav; if (f.show === 'stock') return qty(w) > 0; if (f.show === 'tried') return tried(w);
    if (f.show === 'soon') return qty(w) > 0 && ['soon', 'past'].includes(status(w, year)[0]);
    return !f.show || qty(w) > 0 && status(w, year)[0] === f.show;
  });
  const by = { name: (a, b) => title(a).localeCompare(title(b)), window: (a, b) => (a.to || 9999) - (b.to || 9999), rating: (a, b) => (rating(b) || 0) - (rating(a) || 0) || !!b.fav - !!a.fav || latest(b).localeCompare(latest(a)), match: (a, b) => (match(b, all) || 0) - (match(a, all) || 0), price: (a, b) => (priceOf(b) || 0) - (priceOf(a) || 0), added: (a, b) => (b.added || 0) - (a.added || 0) }[f.sort || 'name'];
  return list.sort((a, b) => by(a, b) || title(a).localeCompare(title(b)));
}

// ---------- CSV ----------
export function parseCSV(t) {
  t = t.replace(/^\uFEFF/, ''); const first = t.split('\n')[0], sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  const rows = [[]]; let c = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
    else if (ch === '"') q = true; else if (ch === sep) { rows.at(-1).push(c); c = ''; }
    else if (ch === '\n') { rows.at(-1).push(c.replace(/\r$/, '')); c = ''; rows.push([]); } else c += ch;
  }
  rows.at(-1).push(c.replace(/\r$/, '')); return rows.filter(r => r.some(x => x.trim()));
}
const COLS = ['Winery', 'Wine name', 'Vintage', 'Wine type', 'Country', 'Region', 'Grapes', 'ABV', 'Quantity', 'Price paid', 'Location', 'Purchase date', 'Your rating', 'Your review', 'Tasting date', 'Drink from', 'Drink by', 'Body', 'Tannin', 'Acidity', 'Sweetness', 'Market price', 'Food pairings', 'Lists', 'Notes', 'Wishlist', 'Favorite', 'Tastes like'];
// One row per lot of bottles. The latest tasting goes on the wine's first row; a backup file keeps them all.
export function toCSV(wines) {
  const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const rows = wines.flatMap(w => (w.bottles?.length ? w.bottles : [{}]).map((b, i) => { const t = i ? {} : (w.tastings || [])[0] || {}; return [w.producer, w.name, w.vintage, w.type, w.country, w.region, w.grapes, w.abv, b.qty ?? 0, b.price, b.location, b.date, t.rating, [(t.tags || []).join(', '), t.notes].filter(Boolean).join('. '), t.date, w.from, w.to, w.body, w.tannin, w.acid, w.sweet, w.price, w.pairings, w.lists, w.notes, w.wish ? 'yes' : '', w.fav ? 'yes' : '', w.taste]; }));
  return '\uFEFF' + [COLS, ...rows].map(r => r.map(cell).join(',')).join('\r\n');
}
const isoDate = s => /^\d{4}-\d\d-\d\d/.test(s) ? s.slice(0, 10) : '';
export const keyOf = w => [low(w.producer), low(w.name), w.vintage || ''].join('|');
export function fromCSV(text, have = []) {
  const [head, ...rows] = parseCSV(text); if (!head) return { error: 'That file is empty.' };
  const h = head.map(low), col = (...n) => { const i = n.map(x => h.indexOf(x)).find(i => i >= 0); return i ?? -1; };
  const C = { producer: col('winery', 'producer'), name: col('wine name', 'wine', 'name'), vintage: col('vintage', 'year'), type: col('wine type', 'type'), country: col('country'), region: col('region'), grapes: col('grapes', 'grape', 'varietal'), abv: col('abv'), qty: col('quantity', 'user cellar count', 'bottles', 'qty'), paid: col('price paid', 'wine price', 'price'), location: col('location'), bought: col('purchase date'), rating: col('your rating', 'my rating', 'rating'), review: col('your review', 'personal note'), tasted: col('tasting date', 'scan date'), from: col('drink from'), to: col('drink by', 'drink to'), window: col('drinking window'), body: col('body'), tannin: col('tannin'), acid: col('acidity'), sweet: col('sweetness'), price: col('market price'), pairings: col('food pairings', 'pairings'), lists: col('lists'), notes: col('notes'), wish: col('wishlist'), fav: col('favorite'), taste: col('tastes like') };
  if (C.name < 0) return { error: 'No “Wine name” column found in that file.' };
  const old = new Set(have.map(keyOf)), made = new Map(); let skipped = 0;
  for (const r of rows) {
    const g = k => C[k] < 0 ? '' : String(r[C[k]] ?? '').trim().replace(/^'(?=[=+\-@])/, ''), five = k => { const v = num(g(k)); return v >= 1 && v <= 5 ? v : null; };
    if (!g('name') && !g('producer')) continue;
    const win = g('window').match(/\b(19|20)\d\d\b/g) || [], w = { id: uid(), added: Date.now(), producer: g('producer'), name: g('name'), vintage: num(g('vintage')) || null, type: TYPES.find(t => low(g('type')).includes(low(t))) || 'Red', country: g('country'), region: g('region'), grapes: g('grapes'), abv: num(g('abv')), from: num(g('from')) ?? num(win[0]), to: num(g('to')) ?? num(win[1]), body: five('body'), tannin: five('tannin'), acid: five('acid'), sweet: five('sweet'), price: num(g('price')), pairings: g('pairings'), lists: g('lists'), notes: g('notes'), taste: g('taste'), wish: /^(yes|true|1)$/i.test(g('wish')), fav: /^(yes|true|1)$/i.test(g('fav')), bottles: [], tastings: [] };
    const k = keyOf(w); if (old.has(k)) { skipped++; continue; }
    const x = made.get(k) || w; made.set(k, x);
    const n = Math.floor(num(g('qty')) || 0); if (n > 0) x.bottles.push({ qty: n, price: num(g('paid')), location: g('location'), date: isoDate(g('bought')) });
    const rt = num(g('rating')); if (rt || g('review')) x.tastings.push({ date: isoDate(g('tasted')) || today(), rating: rt >= .5 && rt <= 5 ? rt : null, notes: g('review') });
  }
  return { wines: [...made.values()], skipped };
}

// ---------- feed: which wines a headline is about, and how it fits your taste ----------
const words = l => new RegExp(`\\b(?:${l})\\b`);
const WHITES = ['Viognier', 'Albariño', 'Semillon', 'Assyrtiko', 'Verdicchio', 'Picpoul', 'Torrontés'];
const MORE_GRAPES = { Dolcetto: 'dolcetto', Verdicchio: 'verdicchio', Picpoul: 'picpoul', 'Torrontés': 'torrontes', 'Cabernet Franc': 'cabernet franc|cab franc', Barbera: 'barbera', Viognier: 'viognier', Moscato: 'moscato|muscat', Albariño: 'albarino', Aglianico: 'aglianico', Carmenère: 'carmenere', Mourvèdre: 'mourvedre|monastrell', Semillon: 'semillon', Assyrtiko: 'assyrtiko', 'Petite Sirah': 'petite sirah' };
const GRAPE_RE = [...GRAPES.map(g => [g.name, words([g.name, g.aka].filter(Boolean).map(low).join('|')), g.type]), ...Object.entries(MORE_GRAPES).map(([n, l]) => [n, words(l), n === 'Moscato' ? null : WHITES.includes(n) ? 'White' : 'Red'])];
const PLACE_RE = Object.entries({
  Bordeaux: 'bordeaux|saint-emilion|st-emilion|pomerol|pauillac|margaux|medoc|saint-julien|sauternes', Burgundy: 'burgundy|bourgogne|chablis|cote de nuits|cote de beaune', Beaujolais: 'beaujolais|morgon|fleurie', Champagne: 'champagnes?', Rhône: 'rhone|chateauneuf-du-pape|hermitage|cote-rotie|gigondas', Loire: 'loire|sancerre|vouvray|chinon|muscadet', Alsace: 'alsace', Provence: 'provence|bandol', Languedoc: 'languedoc|roussillon',
  Piedmont: 'piedmont|piemonte|barolo|barbaresco|langhe|asti', Tuscany: 'tuscany|tuscan|toscana|chianti|brunello|montalcino|bolgheri', Veneto: 'veneto|valpolicella|amarone|soave|prosecco', Sicily: 'sicily|sicilian|(?<!vega )sicilia|etna', Campania: 'campania|taurasi',
  Rioja: 'rioja', 'Ribera del Duero': 'ribera del duero', Priorat: 'priorat', Galicia: 'galicia|rias baixas', Portugal: 'portugal|portuguese|douro|alentejo|dao|vinho verde', Germany: 'germany|german|mosel|rheingau|pfalz', Austria: 'austria|austrian|wachau', Greece: 'greece|greek|santorini',
  Napa: 'napa|oakville|rutherford|stags leap', Sonoma: 'sonoma|russian river|dry creek|alexander valley', 'Santa Cruz Mountains': 'santa cruz mountains', 'Paso Robles': 'paso robles', 'Santa Barbara': 'santa barbara|santa ynez|sta\\.? rita', Oregon: 'oregon|willamette', Washington: 'washington state|walla walla|columbia valley', 'New York': 'finger lakes|long island|hudson valley',
  Argentina: 'argentina|argentine|mendoza|salta', Chile: 'chile|chilean|maipo|colchagua', Australia: 'australian?|barossa|mclaren vale|yarra|margaret river|tasmania', 'New Zealand': "new zealand|marlborough|central otago|hawke'?s bay", 'South Africa': 'south african?|stellenbosch|swartland', England: 'english sparkling|english wines?|sussex|kent',
  France: 'france|french', Italy: 'italy|italian', Spain: 'spain|spanish', California: 'california|californian',
}).map(([n, l]) => [n, words(l)]);
const TYPE_RE = [['Sparkling', words('sparkling|champagnes?|prosecco|moscato d.astis?|cava|cremant|brut|franciacorta|bubbles|bubbly')], ['Red', words('red wines?|reds')], ['White', words('white wines?|whites')], ['Orange', words('orange wines?|skin-contact')], ['Dessert', words('dessert wines?|sweet wines?|sauternes|ice wines?|tokaji')], ['Fortified', words('sherry|madeira|fortified|port wines?|tawny|vintage ports?')]];
export function tagsOf(text) {
  const t = low(text).replace(/[’‘]/g, "'"), g = GRAPE_RE.filter(([, re]) => re.test(t)), types = TYPE_RE.filter(([, re]) => re.test(t)).map(([n]) => n);
  if (/\bros(é|e\u0301)s?(?![a-z])|\brose wines?\b/i.test(String(text))) types.push('Rosé');
  if (!types.length) for (const [, , type] of g) if (type && !types.includes(type)) types.push(type);
  return { grapes: g.map(([n]) => n), places: PLACE_RE.filter(([, re]) => re.test(t)).map(([n]) => n), types };
}
// A web address that is safe to link to, or nothing.
export const webLink = u => { try { const x = new URL(String(u)); return x.protocol === 'https:' && !x.username && !x.password ? x.href : ''; } catch { return ''; } };
export const siteOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const list = v => Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];
// Keeps only well-formed entries, so a damaged file or backup cannot break the page.
export const sameRead = (a, b) => a.url === b.url && a.title === b.title;
export const readFeed = l => (Array.isArray(l) ? l : []).filter(x => x && typeof x.title === 'string' && x.title && webLink(x.url) && /^\d{4}-\d\d-\d\d$/.test(x.date)).map(x => ({ title: x.title.slice(0, 200), url: webLink(x.url), source: String(x.source || siteOf(x.url)).slice(0, 60), date: x.date, pick: !!x.pick, grapes: list(x.grapes), places: list(x.places), types: list(x.types), ...webLink(x.img) && { img: webLink(x.img), vintage: num(x.vintage), price: num(x.price), notes: list(x.notes) } }));
// Orders headlines by your ratings, then bottle recommendations, then how new they are, mixing the sources.
export function rankFeed(items, all, now = Date.now(), flavors = []) {
  const by = new Map(), add = (kind, gs) => { for (const g of gs) by.set(kind + g.name, g); };
  add('g', groups(all, w => tagsOf(w.grapes).grapes)); add('p', groups(all, w => tagsOf([w.region, w.country, w.name].join(' ')).places)); add('t', groups(all, w => [w.type])); add('n', flavors);
  const left = items.map(x => {
    const about = [...x.grapes.map(n => ['g', n]), ...x.places.map(n => ['p', n])], known = about.map(([k, n]) => by.get(k + n)).filter(Boolean), type = x.types.map(n => by.get('t' + n)).filter(Boolean);
    const use = known.length ? known : type, taste = use.length ? use.reduce((s, g) => s + g.avg - 3, 0) / use.length / 2 * (known.length ? 1 : .5) : 0;
    const tasted = (x.notes || []).map(n => by.get('n' + n)).filter(Boolean).sort((a, b) => b.avg - a.avg);
    const top = [...use].sort((a, b) => Math.abs(b.avg - 3) - Math.abs(a.avg - 3))[0], age = Math.max(0, (now - Date.parse(x.date)) / 864e5);
    const why = top ? top.n === 1 ? `You rated ${top.name} ${top.avg.toFixed(1)}` : `${verdict(top.avg)} ${top.name}` : tasted[0]?.avg >= 3.5 ? `You like ${tasted[0].name.toLowerCase()}` : by.size && about.length ? `New to you: ${about[0][1]}` : '';
    return { x, why, low: use.length > 0 && top.avg < 2.5, score: taste + (tasted.length ? tasted.reduce((s, g) => s + g.avg - 3, 0) / tasted.length * .15 : 0) + (x.pick ? .35 : 0) + .5 * Math.max(0, 1 - age / 30) };
  });
  const out = [], seen = {};
  while (left.length) { let b = 0; const v = i => left[i].score - .12 * (seen[left[i].x.source] || 0) - .2 * (seen[left[i].x.url] || 0); for (let i = 1; i < left.length; i++) if (v(i) > v(b)) b = i; const [r] = left.splice(b, 1); for (const k of [r.x.source, r.x.url]) seen[k] = (seen[k] || 0) + 1; out.push(r); }
  return out;
}

// ---------- what Claude sends back ----------
const FIELDS = { producer: 's', name: 's', vintage: 'n', type: 's', country: 's', region: 's', grapes: 's', abv: 'n', from: 'n', to: 'n', body: 'n', tannin: 'n', acid: 'n', sweet: 'n', price: 'n', pairings: 's', taste: 's', notes: 's', why: 's', listed: 's' };
// Accepts JSON with or without text around it. Zero and blank mean unknown. Anything out of range is dropped.
// Every complete {...} in a text that is valid JSON.
function blocks(t) {
  const out = []; let depth = 0, from = 0, quoted = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i]; if (quoted) { if (c === '\\') i++; else if (c === '"') quoted = false; continue; }
    if (c === '"' && depth) quoted = true; else if (c === '{') { if (!depth++) from = i; } else if (c === '}' && depth && !--depth) try { out.push(JSON.parse(t.slice(from, i + 1))); } catch { /* not JSON */ }
  }
  return out;
}
export function readWines(text) {
  let d; const t = String(text).replace(/[“”]/g, '"');
  for (const s of [String(text), t]) { for (const [a, b] of [['{', '}'], ['[', ']']]) { if (d) break; const i = s.indexOf(a), j = s.lastIndexOf(b); if (i >= 0 && j > i) try { d = JSON.parse(s.slice(i, j + 1)); } catch { /* try the next shape */ } } }
  // Claude sometimes answers with one block per wine, so gather them all.
  if (!d) { const l = blocks(t).flatMap(x => Array.isArray(x.wines) ? x.wines : x.name || x.producer ? [x] : []); if (l.length) d = l; }
  const list = Array.isArray(d) ? d : Array.isArray(d?.wines) ? d.wines : d && (d.name || d.producer) ? [d] : null; if (!list) return null;
  const year = new Date().getFullYear(), ok = { vintage: [1800, year + 1], from: [1800, 2200], to: [1800, 2200], abv: [3, 25], price: [1, 1e6] };
  return list.filter(x => x && typeof x === 'object').slice(0, 20).map(x => {
    const w = {};
    for (const [k, t] of Object.entries(FIELDS)) { if (t === 's') w[k] = typeof x[k] === 'string' ? x[k].trim().slice(0, 600) : Array.isArray(x[k]) ? x[k].join(', ').slice(0, 600) : ''; else { const n = num(x[k]), [a, b] = ok[k] || [1, 5]; w[k] = n != null && n >= a && n <= b ? n : null; } }
    if (!TYPES.includes(w.type)) w.type = 'Red'; if (w.from && w.to && w.from > w.to) w.from = w.to = null; w.est = true; const url = webLink(x.url); if (url) w.url = url; return w;
  }).filter(w => w.name || w.producer);
}

export function validBackup(d) {
  const str = x => x == null || typeof x === 'string', n = x => x == null || typeof x === 'number' && isFinite(x), arr = Array.isArray;
  return !!(d && d.app === 'free-pour' && arr(d.wines) && arr(d.notes) && (d.saved_reads == null || arr(d.saved_reads)) && d.wines.every(w => w && typeof w.id === 'string' && /^[\w-]+$/.test(w.id) && TYPES.includes(w.type) && ['producer', 'name', 'country', 'region', 'grapes', 'pairings', 'lists', 'taste', 'notes'].every(k => str(w[k])) && ['vintage', 'from', 'to', 'body', 'tannin', 'acid', 'sweet', 'price', 'abv'].every(k => n(w[k])) && arr(w.bottles) && w.bottles.every(b => b && n(b.qty) && n(b.price) && str(b.location) && str(b.date)) && arr(w.tastings) && w.tastings.every(t => t && n(t.rating) && str(t.notes) && str(t.date) && (t.tags == null || arr(t.tags) && t.tags.every(x => typeof x === 'string')))) && d.notes.every(x => x && typeof x.id === 'string' && /^[\w-]+$/.test(x.id) && typeof x.title === 'string' && str(x.body)));
}
