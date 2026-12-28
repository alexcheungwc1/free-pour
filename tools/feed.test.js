import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as C from '../core.js';
import { parseFeed, merge } from './feed.js';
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
test('merging keeps earlier stories, drops old ones and repeats', () => {
  const a = story('A'), old = story('Old', { date: '2026-08-01' });
  assert.deepEqual(merge([a, old], [{ ...a, title: 'A2' }], now).map(x => x.title), ['A2']);
  assert.equal(merge([], [...Array(30)].map((_, i) => story('S' + i)), now).length, 20);
});
test('the published feed is well formed', () => { const d = JSON.parse(readFileSync(new URL('../feed.json', import.meta.url), 'utf8')); assert.ok(d.items.length); assert.equal(C.readFeed(d.items).length, d.items.length); });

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
