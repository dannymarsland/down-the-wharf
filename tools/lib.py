"""Shared helpers for the data-building scripts in tools/.

All paths are relative to the repository root. Scripts write to tools/out/ (git-ignored);
copy a result into site/js/ only after checking it.
"""
import json, math, os, re, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'tools', 'data')
OUT = os.path.join(ROOT, 'tools', 'out')
SITE_JS = os.path.join(ROOT, 'site', 'js')
os.makedirs(OUT, exist_ok=True)

UA = 'down-the-wharfe-site-tools'


def dist(a, b):
    """Metres between two (lat, lng) points (equirectangular, fine at this scale)."""
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    return 6371000 * math.hypot((lo2 - lo1) * math.cos((la1 + la2) / 2), la2 - la1)


def rdp(pts, eps):
    """Ramer-Douglas-Peucker simplification, tolerance in metres."""
    if len(pts) < 3:
        return pts
    a, b = pts[0], pts[-1]
    k = math.cos(math.radians(a[0]))
    ax, ay, bx, by = a[1] * k, a[0], b[1] * k, b[0]
    dx, dy = bx - ax, by - ay
    L = dx * dx + dy * dy or 1e-18
    idx, m = 0, 0
    for i in range(1, len(pts) - 1):
        px, py = pts[i][1] * k, pts[i][0]
        t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / L))
        v = math.hypot(px - (ax + t * dx), py - (ay + t * dy)) * 111195
        if v > m:
            idx, m = i, v
    if m > eps:
        return rdp(pts[:idx + 1], eps)[:-1] + rdp(pts[idx:], eps)
    return [a, b]


def catmull(pts, step_m=60):
    """Smooth a list of (lat, lng) points with a Catmull-Rom spline."""
    out = []
    for i in range(len(pts) - 1):
        p0, p1, p2 = pts[max(0, i - 1)], pts[i], pts[i + 1]
        p3 = pts[min(len(pts) - 1, i + 2)]
        n = max(2, int(dist(p1, p2) / step_m))
        for k in range(n):
            t = k / n; t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2
                                    + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    out.append(tuple(pts[-1]))
    return out


def curl(url, data=None, timeout=180):
    """HTTP GET (or POST with data) via curl, which copes with macOS certificate setups better than urllib."""
    cmd = ['curl', '-s', '-m', str(timeout), '-A', UA]
    if data is not None:
        cmd += ['--data-urlencode', data] if data.startswith('data=') else ['-X', 'POST', '--data-binary', data]
    return subprocess.check_output(cmd + [url])


def overpass(query, attempts=8):
    """Run an Overpass API query, backing off when the public servers are busy."""
    import time
    servers = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter',
               'https://overpass.private.coffee/api/interpreter']
    wait = 20
    for i in range(attempts):
        try:
            out = curl(servers[i % len(servers)], data='data=' + query, timeout=240)
            return json.loads(out)
        except Exception:
            time.sleep(wait); wait = min(wait * 2, 120)
    raise RuntimeError('Overpass is not answering; try again later')


def elevations(points):
    """Heights in metres for (lat, lng) points, from the Open-Meteo elevation API (100 per request)."""
    out = []
    for s in range(0, len(points), 100):
        ch = points[s:s + 100]
        url = ('https://api.open-meteo.com/v1/elevation?latitude=' + ','.join(f'{p[0]:.5f}' for p in ch)
               + '&longitude=' + ','.join(f'{p[1]:.5f}' for p in ch))
        out += json.loads(curl(url, timeout=60))['elevation']
    return out


def read_site_data(name, var):
    """Load window.<var> from site/js/<name>.js."""
    txt = open(os.path.join(SITE_JS, name)).read()
    return json.loads(re.search(r'window\.' + var + r' = (\{.*\});', txt).group(1))


def load(name):
    return json.load(open(os.path.join(DATA, name)))
