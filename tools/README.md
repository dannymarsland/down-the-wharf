# Data tools

These scripts made the generated data files in `site/js/`. You only need them to change a route.
Everyday edits (commentary, stops, page text) don't touch them.

Requirements: Python 3 with `numpy` (for the river trace), `curl`, and internet access.
Each script writes to `tools/out/` (ignored by git). **Compare with the file in `site/js/` before
copying a result over.**

| File | What it makes | Status |
|---|---|---|
| `bike_build.py` | `bike.js`: road-cycling route | Re-run on 4 Dec 2026; reproduces the published route (123.3 km, 840 m climb) |
| `walk_build.py` | `geo.js`: walking route, rivers, height profile | Reconstructed recipe, **not re-run** (it needs the busy public Overpass servers). Expect small fixes |
| `lib.py` | shared helpers | |
| `data/places.json` | hand-picked points: source, confluence, trace anchors, cycle-route villages, Ouse sketch | |
| `data/lower_river_sketch.json` | the published walking line below Ilkley, used to guide the river trace | |

These scripts were rebuilt from the session that first made the site, after the original working
files were cleared.

## Walking route (`geo.js`)

```
python3 walk_build.py dalesway   # Dales Way (OSM relation 29302): shortest path Beckermonds -> Ilkley Old Bridge
python3 walk_build.py rivers     # river lines for the maps
python3 walk_build.py trace      # River Wharfe below Ilkley, traced through water-coloured OSM tile pixels
python3 walk_build.py geo        # join, add heights (Open-Meteo), write out/geo.js
```

- Kettlewell → Linton Falls follows the river line, not the Dales Way, which climbs over the hill above Conistone.
- Below Ilkley there's no footpath data: the line is the river itself, traced from map tiles between
  Ilkley Old Bridge and the confluence point in `places.json`. The hand-clicked anchors keep the trace
  in the river near Burley, where it otherwise wandered.

## Cycling route (`bike.js`)

```
python3 bike_build.py
```

Uses BRouter (brouter.de) with a road-only copy of its `fastbike-verylowtraffic` profile. It puts a
waypoint on the river every 3 km, drops waypoints that cause dead-end detours, and swaps in quiet
lanes where the riverside road is an A-road. Details are in the script's docstring. It prints the
distance, climb, A-road kilometres and how much of the route stays within 1 km of the river.

## Credits to keep on the site

OpenStreetMap contributors (ODbL), Open-Meteo, BRouter.
