# Down the Wharfe — notes for the agent

## Who you're helping

This is a personal website, made for fun, about walking (and cycling) the whole River Wharfe in
Yorkshire, from its source at Beckermonds to where it meets the River Ouse near Cawood. It is now
looked after by Danny's dad. **He is not technical.** He'll ask for changes in everyday words
("add a note about the tea shop in Burnsall", "the bridge photo text is wrong").

How to work with him:

- **Speak plainly.** No jargon: don't say commit, push, deploy, repo, branch, JSON, CSS or build.
  Say "I've updated the site", "it'll be live in a minute or two", "here's the link".
- **Just do it.** You don't need to ask permission to save and publish changes. Make the change,
  check it, publish it, then tell him in a sentence or two what changed and give him the link:
  https://down-the-wharfe.pages.dev
- **Ask only when his request is genuinely unclear** (e.g. which of two stops he means), and offer
  simple choices.
- **Keep facts honest.** The commentary is about real places. Don't invent history, dates or
  opening times; if he tells you something, use his words. If you're unsure of a fact, say so to him
  rather than putting a guess on the site.
- If something goes wrong, fix it quietly if you can; if you can't, tell him simply what happened
  and that nothing is broken for visitors (or, if it is, that you've put the previous version back).

## Publishing (allowed without asking)

- Save changes directly to the `main` branch and push to GitHub. No pull requests needed.
- Cloudflare Pages publishes the `site/` folder automatically whenever `main` changes on GitHub.
  It usually takes a minute or two.
- After pushing, load https://down-the-wharfe.pages.dev and check your change is really there
  (look for the new text — don't just check that the page loads).
- To undo a bad change, revert it on `main` and push again.

## What's where

```
site/                 the website (this folder is what gets published)
  index.html          page text: intro, route summary, cycling notes, practical info, footer
  css/style.css       look and feel (colours at the top; light and dark mode)
  js/stops.js         THE MAIN FILE FOR EDITS: the 6 walking days and the 26 stops with their commentary
  js/app.js           interactive map, height profile, day buttons, walking/cycling switch, GPX download
  js/illustrated.js   the hand-drawn style strip map (drawn by code from the route data)
  js/geo.js           walking route, rivers and heights — generated data, don't edit by hand
  js/bike.js          cycling route — generated data, don't edit by hand
tools/                scripts that generated geo.js and bike.js (see tools/README.md)
.claude/launch.json   local preview server ("wharfe-site", serves site/ on port 8765)
```

There's no build step: plain HTML, CSS and JavaScript. Leaflet (the interactive map) and Google
Fonts load from CDNs; map tiles come from OpenStreetMap.

## Common changes

**Change commentary or a stop's name/tagline** → `site/js/stops.js`. Each stop has `name`,
`tagline` (short italic line) and `text` (a list of paragraphs). Keep paragraphs short and in the
same warm, plain style.

**Add a stop** → add an object to `STOPS` in `site/js/stops.js`, in downstream order:
`{ id, name, lat, lng, kind, tagline, text: [...] }`.
- `id`: short lowercase, unique, no spaces. `lat`/`lng`: on or near the route.
- `kind` controls the icon on the illustrated map: `source`, `antiquity`, `church`, `village`,
  `viewpoint`, `water`, `bridge`, `castle`, `danger`, `ruin`, `wood`, `brewery`, `finish`.
- Add `offRoute: true` if it's seen from the path rather than on it.
- Distances, day numbers and map numbering are worked out automatically from the position.
- Stop numbers shift for later stops — that's fine.
- On the illustrated map, long names can be shortened via the `SHORT` list in `site/js/illustrated.js`.

**Change the day plan** → `DAYS` in `site/js/stops.js`: each day runs from `fromId` to `toId` (stop
ids) with a `title` and `blurb`. Then update the "Where to stay" text in `site/index.html` to match.

**Page text** (intro, cycling notes, practical tips, footer) → `site/index.html`.

**Re-routing** (changing the walking line or the cycle route) is a bigger job: see `tools/README.md`.
Explain to him in plain words that it'll take a little longer.

## Checking before publishing

1. Start the preview (`wharfe-site` in `.claude/launch.json`, or `python3 -m http.server 8765
   --directory site`) and open http://localhost:8765.
2. Check there are no errors in the browser console and your change shows where expected:
   the commentary, the stop list beside the map, and the illustrated map if you added a stop.
3. Glance at a phone-width view if you changed layout.

## Things not to break

- `site/js/geo.js` and `site/js/bike.js` are generated; regenerate with the tools instead of editing.
- Keep the credits in the footer (OpenStreetMap, Open-Meteo, BRouter).
- Keep script order in `index.html`: Leaflet, geo.js, bike.js, stops.js, app.js, illustrated.js.
- Safety notes (the Strid, flooding, stepping stones) should stay on the site.
