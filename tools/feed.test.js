import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as C from '../core.js';
import { parseFeed, merge, winesIn } from './feed.js';
import { search } from '../claude.js';
const now = Date.parse('2026-12-27');
const wine = (o, r) => ({ id: C.uid(), type: 'Red', bottles: [], tastings: [{ date: '2026-01-01', rating: r }], ...o });
const story = (title, o = {}) => ({ title, url: `https://a.com/${encodeURIComponent(title)}`, source: 'A', date: '2026-12-20', pick: true, ...C.tagsOf(title), ...o });

test('headlines are tagged by grape, place and type', () => {
  assert.deepEqual(C.tagsOf('The best Shiraz from Australia'), { grapes: ['Syrah'], places: ['Australia'], types: ['Red'] });
  assert.deepEqual(C.tagsOf('Rosés of Provence').types, ['Rosé']);
  assert.deepEqual(C.tagsOf('How prices rose at Vega Sicilia'), { grapes: [], places: [], types: [] });
  assert.deepEqual(C.tagsOf('Moscato d’Asti').types, ['Sparkling']);
});
test('the feed follows your ratings and mixes sources', () => {
  const cellar = [wine({ grapes: 'Nebbiolo', region: 'Piedmont' }, 5), wine({ grapes: 'Malbec', region: 'Mendoza, Argentina' }, 1)];
  const r = C.rankFeed([story('Best Malbec'), story('Best Gamay'), story('Best Barolo')], cellar, now);
  assert.deepEqual(r.map(x => x.x.title), ['Best Barolo', 'Best Gamay', 'Best Malbec']);
  assert.match(r[0].why, /Piedmont 5\.0/); assert.equal(r[1].why, 'You usually like Red');
  assert.equal(C.rankFeed([story('Best Gamay')], [], now)[0].why, '');
  const mixed = C.rankFeed([...Array(5)].map((_, i) => story(`Best Malbec ${i}`)).concat(story('Best Malbec B', { source: 'B' })), [], now);
  assert.equal(mixed[1].x.source, 'B');
});
test('unsafe or damaged entries are dropped', () => {
  assert.equal(C.readFeed([{ title: 'x', url: 'javascript:alert(1)', date: '2026-12-20' }, { title: 'x', url: 'http://a.com', date: '2026-12-20' }, null, { title: 'x', url: 'https://a.com', date: 'soon' }]).length, 0);
  assert.equal(C.readFeed('no').length, 0);
  const w = C.readWines('{"wines":[{"name":"A","url":"javascript:alert(1)"},{"name":"B","url":"https://b.com/x"}]}'); assert.deepEqual(w.map(x => x.url), [undefined, 'https://b.com/x']);
});
const item = (t, u, c = '') => `<item><title>${t}</title><link>${u}</link><pubDate>Fri, 25 Dec 2026 11:55:39 +0000</pubDate>${c}</item>`;
test('a site feed keeps wine recommendations and only its own links', () => {
  const l = parseFeed(item('<![CDATA[ Best Ros&#233; &amp; Gamay ]]>', 'https://www.a.com/1?utm=x') + item('Best Rye Whiskeys', 'https://a.com/2') + item('Best Merlot', 'https://evil.com/3') + item('Our Merlot sale', 'https://a.com/4') + item('Office news', 'https://a.com/5'), 'A', 'https://a.com/feed');
  assert.deepEqual(l.map(x => [x.title, x.url, x.date, x.pick]), [['Best Rosé & Gamay', 'https://www.a.com/1', '2026-12-25', true]]);
});
const from = (source, html, title = 'Best bottles') => winesIn(html, { source, title, url: 'https://a.com/x', date: '2026-12-20' }), pic = n => `<img class="wine__image" src="https://a.com/${n}.png" alt="">`;
test('each site’s articles become wines with their own photo, and no prose', () => {
  const [v, ...rest] = from('VinePair', `<h2>Best Value Reds</h2><h3>Ridge &#8216;Lytton&#8217; Zinfandel 2021</h3> <p><a href="#">${pic('r')}</a></p><p>Blackberry and pepper, never too sweet.</p><p><strong>Price: $45</strong></p><h2>The Latest</h2><p>${pic('ad')}</p>`);
  assert.equal(rest.length, 0); assert.deepEqual([v.title, v.vintage, v.price, v.img, v.grapes, v.types, v.notes], ['Ridge ‘Lytton’ Zinfandel', 2021, 45, 'https://a.com/r.png', ['Zinfandel'], ['Red'], ['Blackberry', 'Black pepper']]); assert.ok(!JSON.stringify(v).includes('never too sweet'));
  const [d] = from('Decanter', `<div class="wine wine--locked wine--white"><h3 class="wine__title">Palmer &amp; Co, Grands Terroirs, Champagne, France 2015</h3>${pic('p')}<span class="wine__region">Champagne</span></div>`); assert.deepEqual([d.title, d.vintage, d.types], ['Palmer & Co Grands Terroirs', 2015, ['Sparkling']]);
  const [a] = from('Wine Anorak', `<p>Intro</p>${pic('a')}<p><strong>Swift Chardonnay 2024</strong><br>Hawke’s Bay, New Zealand<br>13% alcohol. Mendoza clone. Lemon.</p>`); assert.deepEqual([a.title, a.places, a.notes], ['Swift Chardonnay', ['New Zealand'], ['Lemon']]);
  const [r] = from('Reverse Wine Snob', `<script type="application/ld+json">{"@graph":[{"@type":"Product","name":"Stoller Pinot Noir - A Smooth Operator","image":{"url":"https://a.com/s.jpg"},"description":"Cherry."}]}</script><h2>2025 Stoller</h2>`); assert.deepEqual([r.title, r.vintage, r.img], ['Stoller Pinot Noir', 2025, 'https://a.com/s.jpg']);
  assert.equal(from('Wine Anorak', '<p>No photos here</p>').length, 0); assert.equal(from('VinePair', '<h2>Old Rye Whiskey 2020</h2><p><img src="https://a.com/w.png"></p><p>Price: $50</p>').length, 0);
});
test('flavors you like lift a wine, and disliked styles are marked', () => {
  const l = ['One Red', 'Two Red'].map((t, i) => story(t, { grapes: [], places: [], types: [], notes: i ? ['Plum'] : [], img: 'https://a.com/i.png' })), r = C.rankFeed(l, [wine({ type: 'White' }, 4)], now, [{ name: 'Plum', n: 2, avg: 5 }]); assert.deepEqual([r[0].x.title, r[0].why], ['Two Red', 'You like plum']);
  assert.equal(C.rankFeed([story('Best Malbec')], [wine({ grapes: 'Malbec' }, 1)], now)[0].low, true);
});
test('merging keeps earlier stories, drops old ones and repeats', () => {
  const a = story('A'), old = story('Old', { date: '2026-08-01' });
  assert.deepEqual(merge([a, old], [{ ...a, price: 20 }], now).map(x => [x.title, x.price]), [['A', 20]]);
  assert.equal(merge([], [...Array(60)].map((_, i) => story('S' + i)), now).length, 40);
});
test('the published feed is well formed', () => { const d = JSON.parse(readFileSync(new URL('../feed.json', import.meta.url), 'utf8')); assert.ok(d.items.length); assert.equal(C.readFeed(d.items).length, d.items.length); const csp = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/img-src ([^;]+)/)[1]; for (const x of d.items) assert.ok(x.img && csp.includes(new URL(x.img).origin), x.img); });

test('a paused web search is resumed with the same blocks', async () => {
  const sse = l => new Response(new ReadableStream({ start(c) { const b = new TextEncoder().encode(l.map(e => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join('')); for (let i = 0; i < b.length; i += 7) c.enqueue(b.slice(i, i + 7)); c.close(); } }));
  const block = (index, content_block, ...deltas) => [{ type: 'content_block_start', index, content_block }, ...deltas.map(delta => ({ type: 'content_block_delta', index, delta })), { type: 'content_block_stop', index }], end = r => ({ type: 'message_delta', delta: { stop_reason: r } });
  const found = { type: 'web_search_tool_result', tool_use_id: 's1', content: [{ type: 'web_search_result', url: 'https://a.com/x', encrypted_content: 'zz' }] };
  const sent = [], replies = [[...block(0, { type: 'thinking', thinking: '', signature: '' }, { type: 'signature_delta', signature: 'sig' }), ...block(1, { type: 'server_tool_use', id: 's1', name: 'web_search', input: {} }, { type: 'input_json_delta', partial_json: '{"query":' }, { type: 'input_json_delta', partial_json: '"rosé"}' }), ...block(2, found), end('pause_turn')], [...block(0, { type: 'text', text: '' }, { type: 'text_delta', text: '{"wines":' }, { type: 'text_delta', text: '[]}' }), end('end_turn')]];
  const real = globalThis.fetch; globalThis.fetch = async (_, o) => { sent.push(JSON.parse(o.body)); return sse(replies.shift()); };
  try {
    const { text, urls } = await search({ prompt: 'hi' }); assert.equal(text, '{"wines":[]}'); assert.deepEqual([...urls], ['https://a.com/x']);
    assert.deepEqual(sent[1].messages[1].content, [{ type: 'thinking', thinking: '', signature: 'sig' }, { type: 'server_tool_use', id: 's1', name: 'web_search', input: { query: 'rosé' } }, found]);
    globalThis.fetch = async () => sse([{ type: 'error', error: { type: 'overloaded_error', message: 'x' } }]); await assert.rejects(search({ prompt: 'hi' }), /busy/);
  } finally { globalThis.fetch = real; }
});
