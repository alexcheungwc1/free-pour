// Run with: node --test tools/*.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../core.js';
const W = (o, r) => ({ id: C.uid(), type: 'Red', bottles: [], tastings: r ? [{ date: '2026-01-01', rating: r, notes: '' }] : [], ...o });
const cellar = [
  W({ producer: 'A', name: 'Zin', grapes: 'Zinfandel', region: 'Sonoma', country: 'USA', body: 4, tannin: 3, acid: 3, sweet: 1 }, 5),
  W({ producer: 'B', name: 'Cab', grapes: 'Cabernet Sauvignon', region: 'Napa', country: 'USA', body: 5, tannin: 5, acid: 3, sweet: 1 }, 4),
  W({ producer: 'C', name: 'SB', type: 'White', grapes: 'Sauvignon Blanc', region: 'Marlborough', country: 'New Zealand', body: 2, tannin: 1, acid: 5, sweet: 1 }, 2)];

test('drinking windows', () => {
  const s = (from, to) => C.status({ from, to }, 2026)[0];
  assert.deepEqual([s(2028, 2035), s(2024, 2035), s(2020, 2027), s(2020, 2026), s(2010, 2025), s(), s(2020), s(null, 2030)], ['hold', 'ready', 'soon', 'soon', 'past', 'none', 'ready', 'ready']);
});
test('match needs three other ratings and follows your taste', () => {
  assert.equal(C.match(cellar[0], cellar), null);
  const zin = C.match(W({ grapes: 'Zinfandel', region: 'Sonoma', country: 'USA' }), cellar), sb = C.match(W({ type: 'White', grapes: 'Sauvignon Blanc', region: 'Marlborough' }), cellar);
  assert.ok(zin > 80 && sb < 50, `${zin} ${sb}`);
});
test('insights say what you love and what is new', () => {
  const i = C.insights(W({ grapes: 'zinfandel', region: 'Jura' }), cellar);
  assert.match(i[0], /your one zinfandel 5\.0/); assert.match(i[1], /New to you: Jura/);
});
test('pairing picks the right bottle and ignores empty ones', () => {
  const all = cellar.map(w => ({ ...w, from: 2020, to: 2035, bottles: [{ qty: 1 }] }));
  assert.equal(C.pick(all, 'grilled ribeye steak', 2026)[0].w.name, 'Cab');
  assert.equal(C.pick(all, 'oysters', 2026)[0].w.name, 'SB');
  assert.equal(C.pick(cellar, 'oysters', 2026).length, 0);
  assert.equal(C.foodFor('quantum'), null); assert.equal(C.foodFor('Fish').name, 'Fish');
});
test('with no food, bottles that need drinking come first and young ones last', () => {
  const b = [{ qty: 1 }], r = C.pick([W({ name: 'hold', from: 2030, to: 2040, bottles: b }), W({ name: 'soon', from: 2020, to: 2027, bottles: b }), W({ name: 'ready', from: 2020, to: 2035, bottles: b })], '', 2026).map(x => x.w.name);
  assert.deepEqual(r, ['soon', 'ready', 'hold']);
});
test('taking a bottle keeps the other lots', () => {
  const w = C.takeOne({ bottles: [{ qty: 1, location: 'a' }, { qty: 2, location: 'b' }] }); assert.deepEqual(w.bottles, [{ qty: 2, location: 'b' }]);
  assert.equal(C.qty(C.takeOne(w)), 1);
});
test('estimates fill blanks only', () => {
  const e = C.estimate(W({ grapes: 'Shiraz, Viognier', vintage: 2020, body: 2 }));
  assert.equal(e.body, 2); assert.equal(e.from, 2023); assert.equal(e.to, 2032); assert.equal(e.est, true);
  assert.equal(C.estimate(W({ grapes: 'Mystery' })).est, undefined);
  assert.equal(C.estimate(W({ type: 'Sparkling', grapes: 'Pinot Noir', vintage: 2020 })).from, undefined);
});
test('CSV round trip keeps lots, quotes, accents and formulas safe', () => {
  const w = W({ producer: 'Château "X", Y', name: '=Cuvée', vintage: 2019, country: 'France', from: 2024, to: 2030, body: 4, bottles: [{ qty: 2, price: 40, location: 'Rack A', date: '2026-01-02' }, { qty: 1, price: 55, location: 'Fridge', date: '' }], wish: false }, 4.5);
  w.tastings[0].notes = 'line one\nline "two"'; const csv = C.toCSV([w]); assert.ok(csv.includes("'=Cuv"));
  const { wines: [x], skipped } = C.fromCSV(csv);
  assert.equal(skipped, 0); for (const k of ['producer', 'name', 'vintage', 'type', 'country', 'from', 'to', 'body', 'bottles', 'tastings']) assert.deepEqual(x[k], w[k], k);
  assert.deepEqual([C.fromCSV(csv, [w]).wines.length, C.fromCSV(csv, [w]).skipped], [0, 2]);
});
test('Vivino style CSV', () => {
  const { wines: [x] } = C.fromCSV('Winery,Wine name,Vintage,Region,Country,Average rating,Scan date,Your rating,Your review,Wine type,Drinking Window\nRidge,Geyserville,2019,Sonoma,United States,4.2,2025-03-01 10:00:00,4.5,Nice,Red Wine,2022 - 2030');
  assert.equal(x.tastings[0].rating, 4.5); assert.equal(x.tastings[0].date, '2025-03-01'); assert.equal(x.from, 2022); assert.equal(x.to, 2030); assert.equal(x.type, 'Red');
  assert.ok(C.fromCSV('a,b\n1,2').error);
});
test('journeys count tasted wines only', () => {
  const j = C.JOURNEYS.find(x => x.id === 'grapes'); assert.equal(C.progress(j, cellar).n, 2);
  const b = C.JOURNEYS.find(x => x.id === 'bordeaux'), t = (o) => C.progress(b, [W(o, 4)]).steps.map(s => +!!s.done).join('');
  assert.equal(t({ region: 'Saint-Émilion, Bordeaux' }), '0100'); assert.equal(t({ type: 'White', region: 'Bordeaux' }), '0010');
});
test("Claude's reply is read tolerantly and checked", () => {
  const [w] = C.readWines('Here you go:\n```json\n{"wines":[{"producer":"Ridge","name":"<b>X</b>","vintage":0,"type":"Beer","body":9,"from":2030,"to":2020,"price":50}]}\n```');
  assert.deepEqual([w.vintage, w.type, w.body, w.from, w.price], [null, 'Red', null, null, 50]);
  assert.equal(C.readWines('sorry, no'), null); assert.equal(C.readWines('[{"name":"A"},{"name":"B"}]').length, 2);
});
test('backups are checked', () => {
  const ok = { app: 'free-pour', wines: cellar, notes: [] }; assert.ok(C.validBackup(ok));
  assert.ok(!C.validBackup({ ...ok, app: 'x' })); assert.ok(!C.validBackup({ ...ok, wines: [{ ...cellar[0], id: '"><img' }] }));
});
test('search, filters and notes', () => {
  assert.equal(C.search(cellar, { q: 'usa napa' }).length, 1); assert.equal(C.search(cellar, { sort: 'rating' })[0].name, 'Zin'); assert.equal(C.search(cellar, { show: 'stock' }).length, 0);
  assert.equal(C.related(cellar[0], [{ id: '1', title: 'Why Zinfandel ages' }, { id: '2', title: 'Corks' }]).length, 1);
});
test('value uses the price paid, then the market estimate; expected taste survives CSV and a scan', () => {
  assert.equal(C.worth({ price: 30, bottles: [{ qty: 2, price: 10 }, { qty: 1 }] }), 50);
  assert.equal(C.fromCSV(C.toCSV([{ name: 'A', type: 'Red', taste: 'Plum', bottles: [], tastings: [] }])).wines[0].taste, 'Plum');
  assert.equal(C.readWines('{"wines":[{"name":"A","taste":"Plum"}]}')[0].taste, 'Plum');
});
test('an answer with one block per wine keeps every wine', () => {
  const b = n => '**Photo**\n```json\n{"wines":[{"producer":"Donum","name":"' + n + '","notes":"A {brace} and a \\"quote\\"."}]}\n```\n';
  assert.deepEqual(C.readWines('Two "wines":\n' + b('Home Ranch') + b('Anderson Valley')).map(w => w.name), ['Home Ranch', 'Anderson Valley']);
  assert.equal(C.readWines('Sorry, I cannot read {that}.'), null);
});
test('tried wines are kept apart from the cellar and ranked by rating, then star, then date', () => {
  const w = (name, rating, date, o) => ({ name, type: 'Red', bottles: [], tastings: rating === undefined ? [] : [{ rating, date }], ...o }), own = { bottles: [{ qty: 1 }] };
  const l = [w('Low', 2, '2026-01-01'), w('Old', 4, '2026-01-01'), w('New', 4, '2026-02-01'), w('Star', 4, '2025-01-01', { fav: true }), w('Owned', undefined, '', own), w('Both', 5, '2026-01-01', own), w('Unrated', null, '2026-03-01')];
  assert.deepEqual(C.search(l, { show: 'tried', sort: 'rating' }).map(x => x.name), ['Both', 'Star', 'New', 'Old', 'Low', 'Unrated']);
  assert.deepEqual(C.search(l, { show: 'stock' }).map(x => x.name), ['Both', 'Owned']);
});
