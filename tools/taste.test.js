import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../taste.js';
import { TYPES, GRAPES, validBackup, toCSV } from '../core.js';
const wine = (o, rating, notes = '', tags = []) => ({ id: 'a', type: 'Red', bottles: [], tastings: [{ date: '2026-01-01', rating, notes, tags }], ...o });
const read = notes => N.readNotes({ notes }).sort();

test('typed notes are read, including synonyms, complaints and "not"', () => {
  assert.deepEqual(read('Lots of cassis and a peppery, long finish'), ['Black pepper', 'Blackcurrant', 'Long finish']);
  assert.deepEqual(read('Too tannic for me'), ['Too tannic']);
  assert.deepEqual(read('not smoky but plummy'), ['Plum']);
  assert.deepEqual(read('No oak, crisp'), ['Crisp']);
  assert.deepEqual(read('reminded me of holidays'), []);
  assert.deepEqual(N.readNotes({ tags: ['Plum', 'Nonsense'], notes: 'cherry' }).sort(), ['Plum', 'Red cherry']);
});
test('every wine type has suggestions, typical flavors first', () => {
  for (const type of TYPES) for (const [h, l] of N.suggest({ type })) assert.ok(l.length > 1, `${type} ${h}`);
  assert.ok(N.suggest({ type: 'Red', grapes: 'Syrah' })[0][1].slice(0, 3).includes('Black pepper'));
});
test('step-up styles exist for every grape and type, with known notes', () => {
  const known = new Set([...N.FLAVORS, ...N.FEEL].map(x => x.name));
  for (const g of GRAPES) assert.ok(N.STEPS.some(s => s.grape === g.name), g.name);
  for (const t of TYPES) assert.ok(N.STEPS.some(s => s.type === t), t);
  for (const s of N.STEPS) for (const n of s.notes) assert.ok(known.has(n), n);
});
test('step up follows the stars and notes', () => {
  const top = (...a) => N.stepUp(wine(...a))[0].name;
  assert.match(top({ grapes: 'Syrah' }, 4.5, 'smoky, violets, pepper'), /Côte-Rôtie/);
  assert.match(top({ grapes: 'Shiraz' }, 4.5, 'jammy, chocolate and blackberry'), /Barossa/);
  assert.match(top({ type: 'White', grapes: 'Chardonnay', body: 4, acid: 3 }, 3, '', ['Too oaky']), /Chablis/);
  assert.doesNotMatch(top({ grapes: 'Cabernet Sauvignon', body: 5, tannin: 5, acid: 3 }, 2, 'too tannic'), /Napa|Pauillac/);
  assert.deepEqual(N.stepUp(wine({ grapes: 'Syrah' }, null)), []);
  assert.doesNotMatch(top({ grapes: 'Nebbiolo', name: 'Barbaresco' }, 5), /Barbaresco/);
});
test('flavors average the ratings that mention them', () => assert.deepEqual(N.flavors([wine({}, 5, 'cherry'), wine({}, 4, '', ['Red cherry']), wine({}, 1, 'plum')]), [{ name: 'Red cherry', n: 2, avg: 4.5 }]));
test('selected notes survive backup and CSV', () => {
  const w = { ...wine({ producer: 'A', name: 'B' }, 4, 'nice', ['Plum']) };
  assert.ok(validBackup({ app: 'free-pour', wines: [w], notes: [] })); assert.ok(!validBackup({ app: 'free-pour', wines: [{ ...w, tastings: [{ tags: [1] }] }], notes: [] }));
  assert.match(toCSV([w]), /Plum\. nice/);
});
