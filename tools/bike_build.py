"""Build the road-cycling route (site/js/bike.js) with the BRouter bike router.

How the route is made:
  1. Upload a "road only" copy of BRouter's fastbike-verylowtraffic profile (quiet roads, and
     footpaths/bridleways/tracks forbidden, so waypoints always snap to roads).
  2. Put a waypoint on the river every 3 km (taken from the walking line in site/js/geo.js),
     route through them, and drop any waypoint that causes an out-and-back spur. Repeat.
  3. Where the nearest riverside road is a busy A-road, swap in quiet lanes instead:
       - Barden -> Bolton Abbey -> Ilkley on the standard profile (Nesfield lanes; this walks
         ~150 m of footway at Bolton Bridge rather than riding the A59)
       - Otley -> Leathley -> Weeton -> Kearby -> Linton -> Wetherby (avoids the A659)
       - Tadcaster -> Stutton -> Kirkby Wharfe (shortens the A162 stretch)
  4. Write tools/out/bike.js and print how close it stays to the river and how much A-road it uses.

Run:  python3 tools/bike_build.py        then compare with site/js/bike.js before copying it over.
Needs internet (brouter.de). Takes about a minute.
"""
import json, os, sys
from lib import OUT, curl, dist, load, read_site_data

FVL = 'fastbike-verylowtraffic'
places = load('places.json')
V = {k: tuple(v) for k, v in places['bike_villages'].items() if not k.startswith('_')}
CAWOOD = tuple(places['cawood'])
SOURCE = tuple(places['source_beckermonds'])


def road_only_profile():
    brf = curl(f'https://brouter.de/brouter/profiles2/{FVL}.brf').decode()
    a = """      switch bikeaccess 0
              switch footaccess
                     6
                     100000"""
    assert a in brf, 'BRouter profile changed; update road_only_profile()'
    brf = brf.replace(a, a.replace('                     6\n', '                     100000\n'))
    old = 'assign accesspenalty add accesspenalty_special accesspenalty_basic'
    assert old in brf
    brf = brf.replace(old, 'assign accesspenalty add add accesspenalty_special accesspenalty_basic '
                           '( if highway=footway|path|bridleway|steps|track|pedestrian then 100000 else 0 )')
    path = os.path.join(OUT, 'roadonly.brf')
    open(path, 'w').write(brf)
    pid = json.loads(curl('https://brouter.de/brouter/profile', data='@' + path))['profileid']
    print('uploaded road-only profile', pid, file=sys.stderr)
    return pid


def brouter(ws, profile):
    ll = '|'.join(f'{w[1]:.6f},{w[0]:.6f}' for w in ws)
    out = curl(f'https://brouter.de/brouter?lonlats={ll}&profile={profile}&alternativeidx=0&format=geojson')
    try:
        return json.loads(out)['features'][0]
    except Exception:
        raise RuntimeError('BRouter error: ' + out[:300].decode(errors='replace'))


def river_waypoints(profile, step_km=3):
    geo = read_site_data('geo.js', 'GEO')
    wps, nxt = [], 0
    for p, c in zip(geo['route'], geo['cum']):
        if c >= nxt:
            wps.append(tuple(p)); nxt += step_km * 1000
    wps[0] = SOURCE
    wps = [w for w in wps if dist(w, CAWOOD) > 1500] + [CAWOOD]
    for it in range(6):
        f = brouter(wps, profile)
        pts = [(c[1], c[0]) for c in f['geometry']['coordinates']]
        tc = [0]
        for a, b in zip(pts, pts[1:]): tc.append(tc[-1] + dist(a, b))
        bad = set()
        for wi, w in enumerate(wps[1:-1], 1):
            k = min(range(len(pts)), key=lambda i: dist(pts[i], w))
            lo = hi = k
            while lo > 0 and tc[k] - tc[lo] < 2500: lo -= 1
            while hi < len(pts) - 1 and tc[hi] - tc[k] < 2500: hi += 1
            for j in range(lo, k):
                if any(dist(pts[j], pts[m]) < 25 and tc[m] - tc[j] > 250 for m in range(k, hi + 1, 2)):
                    bad.add(wi); break
        print(f'  pass {it}: {len(wps)} waypoints, {tc[-1] / 1000:.1f} km, {len(bad)} spurs', file=sys.stderr)
        if not bad:
            return wps
        wps = [w for i, w in enumerate(wps) if i not in bad]
    return wps


def assemble(wps, ro):
    up = [w for w in wps if w[0] > 54.02]                                  # source -> above Barden
    ilk_otley = [w for w in wps if -1.82 < w[1] < -1.70 and w[0] < 53.95]  # Ilkley -> Otley
    weth_tad = [w for w in wps if -1.375 < w[1] < -1.275]                  # Wetherby -> Tadcaster
    tad_end = [w for w in wps if w[1] > -1.255]                            # below Tadcaster
    segs = [
        (ro, up + [V['Barden']]),
        (FVL, [V['Barden'], V['BoltonAbbey'], V['Ilkley']]),
        (ro, [V['Ilkley']] + ilk_otley + [V['Otley'], V['Leathley'], V['Weeton'], V['Kearby'], V['Linton'], V['Wetherby']]
             + weth_tad + [V['Tadcaster'], V['Stutton'], V['KirkbyWharfe']] + tad_end),
    ]
    feats = [brouter(ws, prof) for prof, ws in segs]
    coords, msgs, asc = [], [], 0
    for f in feats:
        c = f['geometry']['coordinates']; coords += c if not coords else c[1:]
        msgs += f['properties']['messages'][1:]; asc += int(f['properties']['filtered ascend'])
    return coords, msgs, asc


def highway(m):
    return dict(t.split('=', 1) for t in m[9].split() if '=' in t).get('highway')


def build(coords, msgs, asc):
    pts = [(c[1], c[0], c[2]) for c in coords]
    cum = [0]
    for a, b in zip(pts, pts[1:]): cum.append(cum[-1] + dist(a, b))
    keep = [0]
    for i in range(1, len(pts)):
        if cum[i] - cum[keep[-1]] >= 30 or i == len(pts) - 1: keep.append(i)
    prof, nxt = [], 0
    for i in keep:
        if cum[i] >= nxt or i == keep[-1]:
            prof.append([round(cum[i] / 1000, 2), round(pts[i][2])]); nxt += 500
    runs, seg = [], []
    for m in msgs:
        if highway(m) in ('primary', 'trunk', 'primary_link', 'trunk_link'):
            seg.append([int(m[1]) / 1e6, int(m[0]) / 1e6])
        else:
            if len(seg) > 1: runs.append(seg)
            seg = []
    types = {}
    for m in msgs:
        types[highway(m)] = types.get(highway(m), 0) + int(m[3])
    return {'route': [[round(pts[i][0], 5), round(pts[i][1], 5)] for i in keep], 'cum': [round(cum[i]) for i in keep],
            'profile': prof, 'busy': runs, 'ascent': asc,
            'mix': {k: round(v / 1000, 1) for k, v in sorted(types.items(), key=lambda x: -x[1]) if v >= 100}}


def river_closeness(route):
    geo = read_site_data('geo.js', 'GEO')
    river = [tuple(p) for line in geo['rivers']['River Wharfe'] for p in line]
    tot = near = 0
    for a, b in zip(route, route[1:]):
        L = dist(a, b); tot += L
        mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        if min(dist(mid, q) for q in river[::2]) <= 1000: near += L
    return near / tot


if __name__ == '__main__':
    ro = road_only_profile()
    wps = river_waypoints(ro)
    out = build(*assemble(wps, ro))
    path = os.path.join(OUT, 'bike.js')
    open(path, 'w').write(
        '// Road-cycling route generated with BRouter on OpenStreetMap data (ODbL): waypoints on the river every ~3 km\n'
        '// (road-only variant of the fastbike-verylowtraffic profile), with quiet near-river lanes where the riverside road\n'
        '// is an A-road. busy = short stretches on A-roads the route could not easily avoid. Built by tools/bike_build.py.\n'
        'window.BIKE = ' + json.dumps(out, separators=(',', ':')) + ';\n')
    a_road = sum(v for k, v in out['mix'].items() if k in ('primary', 'trunk'))
    print(f"wrote {path}: {out['cum'][-1] / 1000:.1f} km, climb {out['ascent']} m, A-road {a_road:.1f} km, "
          f"within 1 km of river {river_closeness(out['route']):.0%}", file=sys.stderr)
