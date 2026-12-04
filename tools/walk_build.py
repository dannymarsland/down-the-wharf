"""Build the walking route, rivers and height profile (site/js/geo.js).

RECIPE, NOT RE-RUN: this was reconstructed from the session that first built the site. The
cycling builder (bike_build.py) has been re-run and reproduces the published route; this one has
not, because it depends on the public Overpass servers, which were overloaded at the time. Expect
to fix small things if you run it. Results go to tools/out/; compare before copying to site/js/.

Steps (run in order, each saves its result in tools/out/):
  python3 walk_build.py dalesway  # Dales Way from OpenStreetMap, shortest path Beckermonds -> Ilkley Old Bridge
  python3 walk_build.py rivers    # River Wharfe, Skirfare, the source becks and the Wharfe below Ilkley, simplified
  python3 walk_build.py trace     # trace the Wharfe below Ilkley through water-coloured pixels of OSM map tiles
  python3 walk_build.py geo       # stitch it together, add heights, write tools/out/geo.js

How the line is made:
  - Beckermonds -> Kettlewell and Linton Falls -> Ilkley: the Dales Way.
  - Kettlewell -> Linton Falls: the river line itself (the Dales Way climbs away from the river there).
  - Ilkley -> the Ouse: the river line, traced from map tiles (no footpath data). The trace is guided by
    a rough sketch (tools/data/lower_river_sketch.json, which is the published line) and hand-clicked
    anchors near Ilkley (tools/data/places.json), and ends at the confluence point there.
"""
import heapq, json, math, os, sys, zlib, struct
from lib import OUT, DATA, catmull, curl, dist, elevations, load, overpass, rdp

P = load('places.json')
SOURCE, ILKLEY, CONF = tuple(P['source_beckermonds']), tuple(P['ilkley_old_bridge']), tuple(P['confluence_wharfe_ouse'])


def save(name, obj):
    json.dump(obj, open(os.path.join(OUT, name), 'w'), separators=(',', ':'))


def shortest(adj, S, T):
    D = {S: 0}; prev = {}; pq = [(0, S)]
    while pq:
        du, u = heapq.heappop(pq)
        if u == T: break
        if du > D[u]: continue
        for v, w in adj[u]:
            if du + w < D.get(v, 1e18): D[v] = du + w; prev[v] = u; heapq.heappush(pq, (du + w, v))
    p = [T]
    while p[-1] != S: p.append(prev[p[-1]])
    return p[::-1]


def step_dalesway():
    # OSM relation 29302 is the Dales Way. Ways are not in a clean order, so treat them as a graph.
    d = overpass('[out:json][timeout:90];relation(29302);way(r)(53.90,-2.30,54.24,-1.75);out geom;')
    adj = {}
    for e in d['elements']:
        g = [(round(p['lat'], 7), round(p['lon'], 7)) for p in e['geometry']]
        for a, b in zip(g, g[1:]):
            w = dist(a, b); adj.setdefault(a, []).append((b, w)); adj.setdefault(b, []).append((a, w))
    ends = [n for n in adj if len(adj[n]) == 1]
    for i, a in enumerate(ends):          # bridge small gaps in the mapping
        for b in ends[i + 1:]:
            if dist(a, b) < 40: adj[a].append((b, dist(a, b))); adj[b].append((a, dist(a, b)))
    S = min(adj, key=lambda n: dist(n, SOURCE)); T = min(adj, key=lambda n: dist(n, ILKLEY))
    path = rdp(shortest(adj, S, T), 6)
    save('dalesway.json', [[round(a, 5), round(b, 5)] for a, b in path])
    print('dalesway points', len(path), file=sys.stderr)


def step_rivers():
    q = ('[out:json][timeout:120];('
         'way["waterway"="river"]["name"~"^(River )?Wharfe$"](53.78,-2.30,54.24,-1.0);'
         'way["waterway"="river"]["name"="River Skirfare"](53.90,-2.30,54.24,-1.75);'
         'way["waterway"]["name"~"^(Oughtershaw Beck|Green Field Beck|Cray Gill)$"](54.180,-2.215,54.232,-2.085););out tags geom;')
    d = overpass(q)
    names = {'Wharfe': 'River Wharfe', 'River Wharfe': 'River Wharfe', 'River Skirfare': 'River Skirfare',
             'Oughtershaw Beck': 'Oughtershaw Beck', 'Green Field Beck': 'Greenfield Beck', 'Cray Gill': 'Cray Gill'}
    out = {}
    for e in d['elements']:
        n = names.get(e['tags'].get('name'))
        if not n: continue
        g = [(p['lat'], p['lon']) for p in e['geometry']]
        out.setdefault(n, []).append([[round(a, 4), round(b, 4)] for a, b in rdp(g, 20)])
    save('rivers.json', out)
    print({k: len(v) for k, v in out.items()}, file=sys.stderr)


# ---------- trace the lower river through OSM map-tile pixels ----------
Z = 13; RZ = 2 ** Z * 256


def to_px(lat, lng):
    s = math.sin(math.radians(lat)); return ((lng + 180) / 360 * RZ, (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * RZ)


def to_ll(x, y):
    n = math.pi - 2 * math.pi * y / RZ; return (math.degrees(math.atan(math.sinh(n))), x / RZ * 360 - 180)


def png_rgb(path):
    import numpy as np
    data = open(path, 'rb').read(); i = 8; idat = b''; plte = None
    while i < len(data):
        ln, = struct.unpack('>I', data[i:i + 4]); typ = data[i + 4:i + 8]; body = data[i + 8:i + 8 + ln]; i += 12 + ln
        if typ == b'IHDR': w, h, bd, ct = struct.unpack('>IIBB', body[:10])
        elif typ == b'PLTE': plte = np.frombuffer(body, np.uint8).reshape(-1, 3)
        elif typ == b'IDAT': idat += body
    ch = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}[ct]; raw = zlib.decompress(idat); stride = w * ch
    out = np.zeros((h, stride), np.int32); prev = np.zeros(stride, np.int32)
    for y in range(h):
        f = raw[y * (stride + 1)]; row = np.frombuffer(raw, np.uint8, stride, y * (stride + 1) + 1).astype(np.int32)
        if f == 0: cur = row
        elif f == 2: cur = (row + prev) & 255
        else:
            cur = np.zeros(stride, np.int32)
            for x in range(stride):
                a = cur[x - ch] if x >= ch else 0; b = prev[x]; c = prev[x - ch] if x >= ch else 0
                if f == 1: v = a
                elif f == 3: v = (a + b) >> 1
                else:
                    p = a + b - c; pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                    v = a if pa <= pb and pa <= pc else (b if pb <= pc else c)
                cur[x] = (row[x] + v) & 255
        out[y] = cur; prev = cur
    if ct == 3: return plte[out.astype(np.uint8)]
    img = out.reshape(h, w, ch)
    return img[:, :, :3] if ch >= 3 else np.repeat(img[:, :, :1], 3, 2)


def step_trace(corr=55):
    """Cheapest path from Ilkley Old Bridge to the confluence over the map-tile pixels near the sketch:
    water-coloured pixels cost 1, anything else 40 (so it can hop bridges and labels)."""
    import numpy as np
    td = os.path.join(OUT, 'tiles13'); os.makedirs(td, exist_ok=True)
    sketch = [tuple(p) for p in P['trace_anchors_ilkley_otley']['points']] + \
             [tuple(p) for p in load('lower_river_sketch.json') if p[1] > -1.715][::3] + [CONF]
    sketch = [ILKLEY] + sketch
    sk = [to_px(*p) for p in sketch]
    xs = [p[0] for p in sk]; ys = [p[1] for p in sk]
    x0, y0 = int(min(xs) - corr - 3), int(min(ys) - corr - 3); x1, y1 = int(max(xs) + corr + 3), int(max(ys) + corr + 3)
    W, H = x1 - x0, y1 - y0
    mask = np.zeros((H, W), bool)
    yy, xx = np.mgrid[-corr:corr + 1, -corr:corr + 1]; disc = xx ** 2 + yy ** 2 <= corr ** 2
    for (ax, ay), (bx, by) in zip(sk, sk[1:] + sk[-1:]):
        n = max(1, int(math.hypot(bx - ax, by - ay) / 25))
        for k in range(n + 1):
            cx, cy = int(ax + (bx - ax) * k / n) - x0, int(ay + (by - ay) * k / n) - y0
            mask[cy - corr:cy + corr + 1, cx - corr:cx + corr + 1] |= disc
    water = np.zeros((H, W), bool)
    for ty in range(y0 // 256, y1 // 256 + 1):
        for tx in range(x0 // 256, x1 // 256 + 1):
            sy0, sx0 = ty * 256 - y0, tx * 256 - x0
            if not mask[max(0, sy0):max(0, sy0 + 256), max(0, sx0):max(0, sx0 + 256)].any(): continue
            f = os.path.join(td, f'{tx}_{ty}.png')
            if not os.path.exists(f): open(f, 'wb').write(curl(f'https://tile.openstreetmap.org/{Z}/{tx}/{ty}.png', timeout=30))
            img = png_rgb(f); r, g, b = (img[:, :, k].astype(int) for k in range(3))
            wm = (b - r > 28) & (g - r > 18) & (r < 205)
            ya, xa = max(0, sy0), max(0, sx0); yb, xb = min(H, sy0 + 256), min(W, sx0 + 256)
            water[ya:yb, xa:xb] = wm[ya - sy0:yb - sy0, xa - sx0:xb - sx0]
    cost = np.where(water, 1.0, 40.0)
    sx, sy = [int(v) for v in to_px(*ILKLEY)]; s = (sy - y0, sx - x0)
    ex, ey = [int(v) for v in to_px(*CONF)]; t = (ey - y0, ex - x0)
    D = np.full((H, W), np.inf); prev = {}; D[s] = 0; pq = [(0.0, s)]
    N8 = [(1, 0, 1), (-1, 0, 1), (0, 1, 1), (0, -1, 1), (1, 1, 1.414), (1, -1, 1.414), (-1, 1, 1.414), (-1, -1, 1.414)]
    while pq:
        d, (y, x) = heapq.heappop(pq)
        if d > D[y, x]: continue
        if (y, x) == t: break
        for dy, dx, c in N8:
            ny, nx = y + dy, x + dx
            if 0 <= ny < H and 0 <= nx < W and mask[ny, nx]:
                nd = d + c * cost[ny, nx]
                if nd < D[ny, nx]: D[ny, nx] = nd; prev[(ny, nx)] = (y, x); heapq.heappush(pq, (nd, (ny, nx)))
    path = [t]
    while path[-1] != s: path.append(prev[path[-1]])
    path.reverse()
    ll = [to_ll(x + x0 + 0.5, y + y0 + 0.5) for y, x in path]
    save('lower_trace.json', [[round(a, 5), round(b, 5)] for a, b in ll])
    print('trace px', len(path), 'land px', sum(1 for p in path if not water[p]), file=sys.stderr)


def step_geo():
    base = [tuple(p) for p in json.load(open(os.path.join(OUT, 'dalesway.json')))]
    rv = json.load(open(os.path.join(OUT, 'rivers.json')))
    trace = [tuple(p) for p in json.load(open(os.path.join(OUT, 'lower_trace.json')))]
    trace = [ILKLEY] + trace[1:]
    # river line upstream of Ilkley as a graph, for the Kettlewell -> Linton Falls valley-floor section
    adj = {}
    for line in rv['River Wharfe']:
        line = [tuple(p) for p in line]
        for a, b in zip(line, line[1:]):
            w = dist(a, b); adj.setdefault(a, []).append((b, w)); adj.setdefault(b, []).append((a, w))
    ends = [p for p in adj if len(adj[p]) == 1]
    for i, a in enumerate(ends):
        for b in ends[i + 1:]:
            if dist(a, b) < 60: adj[a].append((b, dist(a, b))); adj[b].append((a, dist(a, b)))
    near = lambda p: min(adj, key=lambda n: dist(n, p))
    idx = lambda p: min(range(len(base)), key=lambda i: dist(base[i], p))
    iK = idx(tuple(P['walk_valley_floor']['kettlewell'])); iL = idx(tuple(P['walk_valley_floor']['linton_falls']))
    mid = shortest(adj, near(base[iK]), near(base[iL]))
    full = base[:iK + 1] + mid + base[iL + 1:] + rdp(trace, 8)[1:]
    full = [p for i, p in enumerate(full) if i == 0 or dist(p, full[i - 1]) > 1]
    cum = [0]
    for a, b in zip(full, full[1:]): cum.append(cum[-1] + dist(a, b))
    samples, j = [], 0
    for k in list(range(0, int(cum[-1]), 500)) + [cum[-1]]:
        while j < len(cum) - 2 and cum[j + 1] < k: j += 1
        t = (k - cum[j]) / max(1, cum[j + 1] - cum[j]); a, b = full[j], full[j + 1]
        samples.append((k, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    elev = elevations([(s[1], s[2]) for s in samples])
    rivers = dict(rv)
    rivers['River Wharfe'] = [l for l in rv['River Wharfe'] if max(p[1] for p in l) < -1.80] + \
                             [[[round(a, 4), round(b, 4)] for a, b in rdp(trace, 25)]]
    rivers['River Ouse'] = [[[round(a, 4), round(b, 4)] for a, b in catmull([tuple(p) for p in P['ouse_sketch']['points']], 200)]]
    out = {'route': [[round(a, 5), round(b, 5)] for a, b in full], 'cum': [round(c) for c in cum],
           'profile': [[round(s[0] / 1000, 2), round(e)] for s, e in zip(samples, elev)],
           'rivers': rivers, 'confluence': list(CONF)}
    path = os.path.join(OUT, 'geo.js')
    open(path, 'w').write('// Walking route, rivers and heights. Built by tools/walk_build.py from OpenStreetMap (ODbL),\n'
                          '// OSM map tiles (river below Ilkley) and Open-Meteo elevation data.\n'
                          'window.GEO = ' + json.dumps(out, separators=(',', ':')) + ';\n')
    print(f'wrote {path}: {cum[-1] / 1000:.1f} km', file=sys.stderr)


if __name__ == '__main__':
    steps = {'dalesway': step_dalesway, 'rivers': step_rivers, 'trace': step_trace, 'geo': step_geo}
    if len(sys.argv) < 2 or sys.argv[1] not in steps:
        sys.exit('usage: python3 walk_build.py ' + '|'.join(steps))
    steps[sys.argv[1]]()
