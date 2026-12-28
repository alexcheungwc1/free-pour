// Finds the wines that wine writers recommend and lists them in feed.json. Run with: node tools/feed.js
// Once a day it reads each site's public feed, opens the new articles, and keeps facts about each wine:
// its name, the address of its photo, price, grape, place and flavors. Never the writer's words, and never
// a copy of a photo: the app shows it from the site that took it and links to the article.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { tagsOf, webLink, siteOf, readFeed } from '../core.js';
import { readNotes, WISH } from '../taste.js';

// Only sites whose articles tie each photo to one wine. A new site needs a reader in READ below,
// and its photo address allowed in index.html.
export const SOURCES = [
  ['Decanter', 'https://www.decanter.com/feed/'], ['VinePair', 'https://vinepair.com/feed/'], ['Reverse Wine Snob', 'https://www.reversewinesnob.com/feed/'], ['Wine Anorak', 'https://wineanorak.com/feed/']];
const DAYS = 60, PER_SOURCE = 40, PER_ARTICLE = 10, OPEN = 15;
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', bull: '•', rsquo: '’', lsquo: '‘', eacute: 'é' };
const code = n => { try { return String.fromCodePoint(n); } catch { return ''; } };
const plain = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ').replace(/&#x([\da-f]+);/gi, (_, h) => code(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => code(+d)).replace(/&(\w+);/g, (m, n) => NAMED[n] ?? m).replace(/\s+/g, ' ').trim();
const all = (x, tag) => [...x.matchAll(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'g'))].map(m => plain(m[1]));

const PICK = /\b(best|reviews?|bottles?|top \d+|picks?|favou?rites?|to (?:try|buy|drink|pour|make)|unboxed|highlights?|wine of the week|under[- ][$£€]\d+|for every budget|smooth operator)\b/i;
const NOT_WINE = /\b(whiske?ys?|bourbons?|rye|scotch|cocktails?|martinis?|tequila|mezcal|gins?|rums?|vodkas?|beers?|ipas?|lagers?|spirits?|amaro|brandy|cognac|sake|cider|coffee|recipes?|podcasts?|quiz)\b/i;
const SKIP = /\b(deals?|sale|coupon|sponsored|heist|brief letters|obituary|jobs?|images|travel|vacations?|retreats|paradise|workers|passion|q&a|gen z|wine map|wine moments|drummer|clingfilm|splurge-worthy|expensive|gift ideas|standard volumes|wineries in)\b|% off|XX/i;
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

// ---------- one reader per site: article page in, [{ name, img, about, price, type }] out ----------
const clean = h => h.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|noscript|nav|footer)\b[\s\S]*?<\/\1>/g, '');
const src = h => plain(h.match(/<img\b[^>]*?\ssrc="(https:[^"]+)"/)?.[1] || '');
export const READ = {
  // A heading with the wine's name, its photo, then the review.
  VinePair: (h, part = '') => clean(h).split(/(?=<h[23][\s>])/).map(x => { const head = plain(x.match(/^<h[23][^>]*>([\s\S]*?)<\/h[23]>/)?.[1] || ''); if (/\bwines?$/i.test(head)) part = head; const m = x.match(/^<h[23][^>]*>([\s\S]*?)<\/h[23]>\s*(<p[^>]*>(?:\s|<a [^>]*>)*<img\b[^>]*>)([\s\S]*)/); return m && /price:/i.test(m[3]) && { name: head, place: part, img: src(m[2]), about: plain(m[3]), price: m[3].match(/price:\s*(?:<[^>]+>|\s)*\$([\d,]+)/i)?.[1] }; }),
  // Wine boxes: "Producer, Wine, Region, Country, Year".
  Decanter: h => clean(h).split(/(?=<div class="wine wine--)/).filter(x => x.startsWith('<div class="wine wine--')).map(x => { const t = plain(x.match(/class="wine__title"[^>]*>([\s\S]*?)<\/h\d>/)?.[1] || ''), img = src(x.match(/<img class="wine__image"[^>]*>/)?.[0] || ''), p = t.replace(/,?\s*\b(19|20)\d\d$/, '').split(/,\s*/), get = k => plain(x.match(new RegExp(`class="wine__${k}">([^<]*)`))?.[1] || ''), stop = [get('appellation'), get('region'), get('country')].filter(Boolean);
    const name = p.slice(0, 3).filter((s, i) => !i || !stop.includes(s) && !/cru class/i.test(s)).slice(0, 2).join(' '); return { name: `${name} ${t.match(/\b(19|20)\d\d$/)?.[0] || ''}`, place: t, img, about: plain(x.match(/class="wine__tasting_note">([\s\S]*?)<\/p>/)?.[1] || ''), type: x.match(/^<div class="wine wine--[^"]*?wine--(red|white|sparkling|ros[eé]|sweet|fortified)/)?.[1] }; }),
  // One wine per article, described for search engines.
  'Reverse Wine Snob': h => [...h.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/g)].flatMap(m => { try { const d = JSON.parse(m[1]); return d['@graph'] || [d]; } catch { return []; } }).flatMap(x => [x, x.mainEntity, x.itemReviewed]).filter(x => x && [x['@type']].flat().includes('Product')).slice(0, 1).map(x => {
    const name = plain(x.name || '').replace(/\s+[-–—]\s+.*$/, '').replace(/\s+Review\b.*$|\s*•.*$/i, ''), year = clean(h).match(/<h2[^>]*>\s*((?:19|20)\d\d)\s/)?.[1]; return { name: /\b(19|20)\d\d\b/.test(name) || !year ? name : `${name} ${year}`, img: [x.image].flat().map(i => i?.url || i)[0], about: plain(x.description || '') + ' ' + [...clean(h).matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map(m => plain(m[1])).join(' ').slice(0, 1500) }; }),
  // A photo, then a paragraph that opens with the name in bold.
  'Wine Anorak': h => (clean(h).split(/You May Also Like/)[0].split(/(?=<img\b)/).slice(1)).map(x => { const m = x.match(/<p[^>]*>\s*<(?:strong|b)>([\s\S]*?)<\/(?:strong|b)>([\s\S]*?)<\/p>/); if (!m) return null; const t = plain(m[1]), y = t.match(/^.*?\b(?:(?:19|20)\d\d|NV)\b/); return y && { name: y[0], place: `${t} ${plain(m[2]).split(/\d+(?:\.\d+)?%/)[0].slice(0, 90)}`, img: src(x), about: plain(m[2]) }; }),
};
// Labels often leave the grape unsaid, so spell out what the name implies before tagging it.
const spell = s => [[/\bchenin\b(?! blanc)/i, 'Chenin Blanc'], [/(?<!cabernet )\bsauvignon\b(?! blanc)/i, 'Sauvignon Blanc'], [/\bcab sauv\b/i, 'Cabernet Sauvignon'], [/(?<![\p{L}])côt(?![\p{L}])/iu, 'Malbec'], [/\bbarolo\b|\bbarbaresco\b/i, 'Nebbiolo'], [/nobile di montepulciano|\bchianti\b|\bbrunello\b/i, 'Sangiovese, Tuscany'], [/\bchablis\b|\bbourgogne blanc\b|mâcon-villages/i, 'Chardonnay, Burgundy'], [/\bblanc\b(?! de)/i, 'white wine']].reduce((o, [re, add]) => re.test(s) ? `${o}, ${add}` : o, s);
const TYPE = { red: 'Red', white: 'White', sparkling: 'Sparkling', rose: 'Rosé', 'rosé': 'Rosé', sweet: 'Dessert', fortified: 'Fortified' };
export function winesIn(html, a) {
  const skip = new Set(WISH.map(w => w.name)), seen = new Set(), whole = tagsOf(a.title);
  return READ[a.source](html).flatMap(x => {
    const img = x ? webLink(x.img) : '', year = x?.name?.match(/\b(?:19|20)\d\d\b/)?.[0], title = (x?.name || '').replace(/\b(?:19|20)\d\d\b/, '').replace(/\bNV\b/, '').replace(/[\s,]+/g, m => m.includes(',') ? ', ' : ' ').replace(/^[\s,]+|[\s,]+$/g, '');
    if (!img || /\.svg$/i.test(img) || title.split(' ').length < 2 || title.length > 110 || /^\d+\./.test(title) || NOT_WINE.test(title) || seen.has(title)) return []; seen.add(title);
    const named = tagsOf(spell(x.name)), wide = tagsOf(`${spell(x.name)}, ${x.place || ''}`), own = { places: wide.places, grapes: named.grapes.length ? named.grapes : wide.grapes, types: named.types.length ? named.types : wide.types }, one = l => l.length === 1 ? l : [], price = +String(x.price || '').replace(/,/g, '') || null;
    let types = x.type ? [TYPE[x.type]] : own.types.length ? own.types.slice(0, 2) : one(whole.types); if (own.places.includes('Champagne') && !types.includes('Sparkling')) types = ['Sparkling', ...types.filter(t => t === 'Rosé')];
    return [{ title, vintage: year ? +year : null, url: a.url, img, source: a.source, date: a.date, price, pick: true, grapes: own.grapes.length ? own.grapes : one(whole.grapes), places: own.places.length ? own.places.slice(0, 2) : one(whole.places), types, notes: readNotes({ notes: x.about }).filter(n => !skip.has(n)).slice(0, 5) }];
  }).slice(0, PER_ARTICLE);
}
const keyOf = x => `${x.title} ${x.vintage || ''}`.toLowerCase();
// New entries replace old ones for the same wine. A site that is down keeps what it had.
export function merge(old, fresh, now = Date.now()) {
  const m = new Map([...old, ...fresh].map(x => [keyOf(x), x])), n = {};
  return [...m.values()].filter(x => { const age = (now - Date.parse(x.date)) / 864e5; return age < DAYS && age > -2; }).sort((a, b) => b.date.localeCompare(a.date) || keyOf(a).localeCompare(keyOf(b))).filter(x => (n[x.source] = (n[x.source] || 0) + 1) <= PER_SOURCE);
}
const get = async url => { const r = await fetch(url, { headers: { 'user-agent': 'free-pour-feed/1.0' }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); };
async function main() {
  const file = new URL('../feed.json', import.meta.url); let old = [], read = []; try { const d = JSON.parse(readFileSync(file, 'utf8')); old = readFeed(d.items).filter(x => x.img); read = Array.isArray(d.read) ? d.read : []; } catch { /* first run */ }
  const done = new Set(read), now = [];
  const got = await Promise.all(SOURCES.map(async ([name, url]) => {
    let list; try { const xml = await get(url); if (!/<item[\s>]/.test(xml)) throw new Error('no entries'); list = parseFeed(xml, name, url); } catch (e) { console.log(`${name}: skipped (${e.message})`); return null; }
    const out = []; now.push(...list.filter(a => done.has(a.url)).map(a => a.url));
    // One article at a time, so no site gets a burst of requests. Articles already read are not opened again.
    for (const a of list.filter(a => !done.has(a.url)).slice(0, OPEN)) try { out.push(...winesIn(await get(a.url), a)); now.push(a.url); } catch (e) { console.log(`  ${a.url}: ${e.message}`); }
    console.log(`${name}: ${list.length} articles, ${out.length} new wines`); return out;
  }));
  if (got.every(l => !l)) throw new Error('No site could be read, so feed.json was left alone.');
  const items = merge(old, got.flatMap(l => l || []));
  writeFileSync(file, JSON.stringify({ updated: new Date().toISOString(), read: [...new Set([...read, ...now])].slice(-300).sort(), items }, null, 1) + '\n'); console.log(`${items.length} wines in feed.json`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
