# Free Pour

A free, personal wine cellar, tasting journal and pairing guide that runs in a phone browser. No server or accounts. Sibling to Free Birdie and Free Range.

- `index.html`, `style.css`, `app.js`: the app
- `core.js`: drinking windows, match score, pairing, tasting journeys, grape guide, CSV and backup checks
- `taste.js`: suggested tasting notes, reading notes you type, and step-up styles
- `feed.json`: wines for the Feed tab, refreshed daily by `.github/workflows/feed.yml` running `tools/feed.js`
- `sw.js`: keeps the app available without signal
- `DESIGN.md`: the design rules every screen follows
- `tools/`: tests (`node --test tools/*.test.js`) and the script that draws the vineyard pictures (`python tools/art.py`)

## Put it on your iPhone

1. Open the site in Safari.
2. Tap **Share > Add to Home Screen**.
3. Use the home screen icon from then on: Safari and the home screen app keep separate data.

## Scanning

Claude reads the photos in your own Claude app, so there is no API key and nothing extra to pay.

1. Tap **Scan a wine**. Claude opens with the question filled in. It is copied too, so paste it if it is missing.
2. Add a photo of the label and send.
3. Copy the answer, come back and tap **Paste answer**.

The app shows the producer, year, grapes, region, taste, food and drinking window. Check it, add a photo if you like, then choose:

- **I tried it**: goes on your tried list and asks for your rating. No bottle is added.
- **Add to cellar**: for bottles you own.
- **Save to wishlist**: for wines you want.

A wine can be both tried and in your cellar. The Taste tab ranks everything you tried by your stars and suggests similar or better styles. Several labels in one question work too. If the phone closes the app meanwhile, it reopens at the same step for an hour. To move a whole collection in, use Import a CSV.

Questions about lists, shelves, finding bottles and pairing include a summary of your cellar and ratings. Those are only copied, never put in a link. Wine facts from Claude, and those filled in from the grape, are estimates.

## The feed

Once a day a GitHub job checks four wine sites, opens new articles and lists the wines they recommend. It keeps facts only: name, year, price, grape, place, flavors, and the addresses of the article and photo. It never copies the writing or the photos. The phone loads each photo from the site that took it, so those sites see your visit like any other. Tapping a wine opens the article. The phone sorts wines by your ratings and tasting notes, which never leave it.

To add a site, add it to `SOURCES`, write its reader in `READ` (both in `tools/feed.js`), and allow its photo address in `index.html`.

**Find bottles like mine** asks Claude to search the web. It works the same way: copy the question, paste the answer. The app does not check the links.

## Your data

Wines, notes and photos stay in the browser on one phone. There is no automatic sync. **Save a backup** makes one file with everything, which another phone can restore. CSV import reads Vivino exports; CSV export keeps only the latest tasting of each wine.

Not affiliated with Vivino. There are no community ratings: the match score uses only your own.
