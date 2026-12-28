# Free Pour

A free, personal wine cellar, tasting journal and pairing guide that runs in a phone browser. No server or accounts. Sibling to Free Birdie and Free Range.

- `index.html`, `style.css`, `app.js`: the app
- `core.js`: drinking windows, match score, pairing, tasting journeys, grape guide, CSV and backup checks
- `taste.js`: suggested tasting notes, reading notes you type, and step-up styles
- `feed.json`: wines for the Feed tab, refreshed daily by `.github/workflows/feed.yml` running `tools/feed.js`
- `claude.js`: optional calls to Claude for photo scanning, open questions and finding bottles on the web
- `sw.js`: keeps the app available without signal
- `DESIGN.md`: the design rules every screen follows
- `tools/`: tests (`node --test tools/*.test.js`) and the script that draws the vineyard pictures (`python tools/art.py`)

## Put it on your iPhone

1. Open the site in Safari.
2. Tap **Share > Add to Home Screen**.
3. Use the home screen icon from then on: Safari and the home screen app keep separate data.

## Scanning

To add a wine, photograph its label. Claude fills in the producer, year, grapes, region, taste, food and drinking window, you check it, and one tap adds it. To move a whole collection in, use Import a CSV.

Claude reads the photos, in one of two ways:

- **Your Claude app, no key:** the app gives you a question to copy. Paste it into Claude with the photo, then paste the answer back.
- **Your own API key, one tap:** create a key in the Claude Console and paste it under Menu > Settings and more > Connect Claude. It is billed per use. The key is kept in this browser, sent only to Anthropic, and left out of backups. Other pages on the same web address could read it, so use a key made only for this app with a low spend limit.

Never put a key in this repository. Wine facts from Claude, and those filled in from the grape, are estimates.

## The feed

Once a day a GitHub job checks four wine sites, opens new articles and lists the wines they recommend. It keeps facts only: name, year, price, grape, place, flavors, and the addresses of the article and photo. It never copies the writing or the photos. The phone loads each photo from the site that took it, so those sites see your visit like any other. Tapping a wine opens the article. The phone sorts wines by your ratings and tasting notes, which never leave it.

To add a site, add it to `SOURCES`, write its reader in `READ` (both in `tools/feed.js`), and allow its photo address in `index.html`.

**Find bottles like mine** asks Claude to search the web. With your own key, web searches are billed on top of the usual cost, and links that were not in the search results are dropped.

## Your data

Wines, notes and photos stay in the browser on one phone. There is no automatic sync. **Save a backup** makes one file with everything, which another phone can restore. CSV import reads Vivino exports; CSV export keeps only the latest tasting of each wine.

Not affiliated with Vivino. There are no community ratings: the match score uses only your own.
