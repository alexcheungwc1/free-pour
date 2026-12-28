// Collects wine recommendations into feed.json. Run with: node tools/feed.js
// Reads the public feeds these sites publish, once a day. It keeps the headline, link, date and
// which wines it is about, never the article itself, so readers go to the source.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { tagsOf, webLink, siteOf, readFeed } from '../core.js';

export const SOURCES = [
  ['Decanter', 'https://www.decanter.com/feed/'], ['VinePair', 'https://vinepair.com/feed/'], ['Wine Enthusiast', 'https://www.wineenthusiast.com/feed/'],
  ['Reverse Wine Snob', 'https://www.reversewinesnob.com/feed/'], ['Vinography', 'https://www.vinography.com/feed'], ['Wine Anorak', 'https://wineanorak.com/feed/'],
  ['Grape Collective', 'https://grapecollective.com/feed'], ['Tim Atkin', 'https://timatkin.com/feed/'], ['The Wine Economist', 'https://wineeconomist.com/feed/'], ['The Guardian', 'https://www.theguardian.com/food/wine/rss']];
const DAYS = 60, PER_SOURCE = 20;
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const code = n => { try { return String.fromCodePoint(n); } catch { return ''; } };
const plain = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ').replace(/&#x([\da-f]+);/gi, (_, h) => code(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => code(+d)).replace(/&(\w+);/g, (m, n) => NAMED[n] ?? m).replace(/\s+/g, ' ').trim();
const all = (x, tag) => [...x.matchAll(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'g'))].map(m => plain(m[1]));

const PICK = /\b(best|reviews?|bottles?|top \d+|picks?|favou?rites?|to (?:try|buy|drink|pour|make)|unboxed|highlights?|wine of the week|under[- ][$£€]\d+|for every budget|smooth operator)\b/i;
const NOT_WINE = /\b(whiske?ys?|bourbons?|rye|scotch|cocktails?|martinis?|tequila|mezcal|gins?|rums?|vodkas?|beers?|ipas?|lagers?|spirits?|amaro|brandy|cognac|sake|cider|coffee|recipes?|podcasts?|quiz)\b/i;
const SKIP = /\b(deals?|sale|coupon|sponsored|heist|brief letters|obituary|jobs?|images|travel|vacations?|retreats|paradise|workers|passion|q&a|gen z|wine map|wine moments|drummer|clingfilm|splurge-worthy|gift ideas|standard volumes|wineries in)\b|% off|XX/i;
export function parseFeed(xml, source, home) {
  const out = [];
  for (const [, x] of xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/g)) {
    const title = all(x, 'title')[0], url = webLink(all(x, 'link')[0]), when = new Date(all(x, 'pubDate')[0] || NaN), cats = all(x, 'category').join(', ');
    if (!title || !url || isNaN(when) || siteOf(url) !== siteOf(home)) continue;
    if (NOT_WINE.test(`${title}, ${cats}`) || SKIP.test(title)) continue;
    const tags = tagsOf(`${title}, ${cats}`), pick = PICK.test(title), some = tags.grapes.length + tags.places.length + tags.types.length;
    if (!some && !(pick && /\bwines?\b/i.test(title))) continue;
    const u = new URL(url); u.search = u.hash = '';
    out.push({ title: title.slice(0, 200), url: u.href, source, date: when.toISOString().slice(0, 10), pick, grapes: tags.grapes.slice(0, 4), places: tags.places.slice(0, 4), types: tags.types.slice(0, 3) });
  }
  return out;
}
// New entries replace old ones with the same address. A site that is down keeps what it had.
export function merge(old, fresh, now = Date.now()) {
  const m = new Map([...old, ...fresh].map(x => [x.url, x])), n = {};
  return [...m.values()].filter(x => { const age = (now - Date.parse(x.date)) / 864e5; return age < DAYS && age > -2; }).sort((a, b) => b.date.localeCompare(a.date) || a.url.localeCompare(b.url)).filter(x => (n[x.source] = (n[x.source] || 0) + 1) <= PER_SOURCE);
}
async function main() {
  const file = new URL('../feed.json', import.meta.url); let old = []; try { old = readFeed(JSON.parse(readFileSync(file, 'utf8')).items); } catch { /* first run */ }
  const got = await Promise.all(SOURCES.map(async ([name, url]) => {
    try { const r = await fetch(url, { headers: { 'user-agent': 'free-pour-feed/1.0' }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); const xml = await r.text(); if (!/<item[\s>]/.test(xml)) throw new Error('no entries'); const l = parseFeed(xml, name, url); console.log(`${name}: ${l.length} kept`); return l; }
    catch (e) { console.log(`${name}: skipped (${e.message})`); return null; }
  }));
  if (got.every(l => !l)) throw new Error('No site could be read, so feed.json was left alone.');
  const items = merge(old, got.flatMap(l => l || []));
  writeFileSync(file, JSON.stringify({ updated: new Date().toISOString(), items }, null, 1) + '\n'); console.log(`${items.length} in feed.json`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
