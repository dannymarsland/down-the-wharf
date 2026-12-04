// Hand-drawn style strip map of the walk. River and path use real geometry; the whole course is
// rotated so the river runs left → right (source → Ouse), and the map scrolls sideways.
// North is shown by the compass. Fells in the Dales give way to fields below Harewood.
function drawIllustration() {
  const svg = document.getElementById("illus");
  const NS = "http://www.w3.org/2000/svg";
  const { route, rivers, confluence } = window.GEO;
  const DAYS = window.DAYS;
  const STOPS = window.STOPS;

  const C = {
    paper: "#efe4c8", ink: "#4a3a26", inkSoft: "#7a6646", hill: "#e3d5b0", hillShade: "#cdbb8e",
    valley: "#dfe0b4", valley2: "#d3d9a5", river: "#4f86ad", riverHi: "#a8cbe0",
    tree: "#7f9356", treeDark: "#5f7442", roof: "#9a5b3c", wall: "#f2e8d0", route: "#b5452f", sheep: "#fbf8f0",
  };

  // ---------- Projection: lat/lng → km → rotated screen ----------
  const LAT0 = 54.07, KX = Math.cos((LAT0 * Math.PI) / 180) * 111.32, KY = 111.32;
  const toKm = (lat, lng) => [lng * KX, lat * KY];
  const END = confluence || [53.9291, -1.8304];
  const B = toKm(54.2184, -2.1951), I = toKm(END[0], END[1]);
  const L = Math.hypot(I[0] - B[0], I[1] - B[1]);
  const u = [(I[0] - B[0]) / L, (I[1] - B[1]) / L];
  const S = 24; // px per km
  const PAD_A = 3.2, PAD_TOP = 9, PAD_BOT = 9;
  const rot = (lat, lng) => {
    const [x, y] = toKm(lat, lng), dx = x - B[0], dy = y - B[1];
    return [dx * u[0] + dy * u[1], u[0] * dy - u[1] * dx]; // [along, left-of-travel]
  };
  // perpendicular extent from the walk itself
  let minL = Infinity, maxL = -Infinity;
  route.forEach(([la, ln]) => { const [, l] = rot(la, ln); minL = Math.min(minL, l); maxL = Math.max(maxL, l); });
  const W = (L + PAD_A * 2) * S, H = (maxL - minL + PAD_TOP + PAD_BOT) * S;
  const P = (lat, lng) => { const [a, l] = rot(lat, lng); return [(a + PAD_A) * S, (maxL + PAD_TOP - l) * S]; };
  svg.setAttribute("viewBox", `0 0 ${W.toFixed(0)} ${H.toFixed(0)}`);
  const sizeSvg = () => { svg.style.width = `${Math.round(W * (window.innerWidth < 700 ? 0.62 : 1))}px`; };
  sizeSvg(); window.addEventListener("resize", sizeSvg);

  // ---------- helpers ----------
  const el = (tag, attrs = {}, parent = svg, text) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    parent.appendChild(n); return n;
  };
  const g = (attrs, parent = svg) => el("g", attrs, parent);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const smooth = (pts) => {
    if (pts.length < 3) return `M${pts.map((p) => p.join(",")).join(" L")}`;
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d;
  };
  const inView = ([x, y], m = 0) => x > -m && x < W + m && y > -m && y < H + m;

  // ---------- defs: paper, wobble, vignette ----------
  const defs = el("defs");
  defs.innerHTML = `
    <filter id="wobble" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3"/>
      <feDisplacementMap in="SourceGraphic" scale="3"/>
    </filter>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="8" result="n"/>
      <feColorMatrix in="n" values="0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0 0.1  0 0 0 0.09 0"/>
    </filter>
    <filter id="blotch" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="3" seed="2" result="n"/>
      <feColorMatrix in="n" values="0 0 0 0 0.55  0 0 0 0 0.42  0 0 0 0 0.2  0 0 0 0.22 -0.06"/>
    </filter>
    <radialGradient id="vignette" cx="50%" cy="50%" r="75%">
      <stop offset="60%" stop-color="#8a6a32" stop-opacity="0"/>
      <stop offset="100%" stop-color="#8a6a32" stop-opacity="0.28"/>
    </radialGradient>
    <clipPath id="frameClip"><rect x="14" y="14" width="${W - 28}" height="${H - 28}"/></clipPath>`;

  el("rect", { width: W, height: H, fill: C.paper });
  el("rect", { width: W, height: H, filter: "url(#blotch)" });
  const world = g({ "clip-path": "url(#frameClip)" });

  // ---------- river geometry in screen space ----------
  const riverLines = {};
  for (const name in rivers) riverLines[name] = rivers[name].map((line) => line.map(([la, ln]) => P(la, ln)));
  const wharfeSegs = [];
  riverLines["River Wharfe"].forEach((line) => { for (let i = 1; i < line.length; i++) wharfeSegs.push([line[i - 1], line[i]]); });
  const routePts = route.map(([la, ln]) => P(la, ln));
  const segDist = (p, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  };
  const distRiver = (p) => Math.min(...wharfeSegs.map(([a, b]) => segDist(p, a, b)));
  const distRoute = (p) => { let m = Infinity; for (let i = 1; i < routePts.length; i += 2) m = Math.min(m, segDist(p, routePts[i - 1], routePts[i])); return m; };

  const X_LOW = P(53.905, -1.55)[0];
  const isLow = (p) => p[0] > X_LOW + (rnd() - 0.5) * 220;

  // ---------- valley floor ----------
  const valley = g({ fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, world);
  Object.values(riverLines).flat().forEach((line) => {
    const d = smooth(line);
    el("path", { d, stroke: C.valley, "stroke-width": 64, opacity: 0.75 }, valley);
  });
  riverLines["River Wharfe"].forEach((line) => el("path", { d: smooth(line), stroke: C.valley2, "stroke-width": 34, opacity: 0.8 }, valley));

  // ---------- fells ----------
  const fells = g({ filter: "url(#wobble)" }, world);
  const hatch = g({ filter: "url(#wobble)", stroke: C.inkSoft, "stroke-width": 1, fill: "none", opacity: 0.8 }, world);
  function fell(x, y, w, h) {
    const d = `M${x - w / 2},${y} C${x - w / 3},${y - h * 0.55} ${x - w / 6},${y - h} ${x},${y - h} C${x + w / 5},${y - h} ${x + w / 3},${y - h * 0.5} ${x + w / 2},${y}`;
    el("path", { d: d + "Z", fill: C.hill, stroke: "none" }, fells);
    el("path", { d: `M${x},${y - h} C${x + w / 5},${y - h} ${x + w / 3},${y - h * 0.5} ${x + w / 2},${y} L${x + w * 0.05},${y} Z`, fill: C.hillShade, opacity: 0.55 }, fells);
    el("path", { d, fill: "none", stroke: C.ink, "stroke-width": 1.4, "stroke-linecap": "round" }, fells);
    const n = Math.max(3, Math.round(w / 9));
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 1), sx = x + (w / 2) * t * 0.85, sy = y - h * (1 - t) * 0.95;
      el("path", { d: `M${sx},${sy + 2} l${-2},${h * 0.28 * (1 - t * 0.5)}` }, hatch);
    }
  }
  // background: fells in the Dales, a patchwork of fields in the lower valley
  const fields = g({ filter: "url(#wobble)", opacity: 0.7 }, world);
  const FIELD = ["#e4dfae", "#d9dda6", "#e9d9a4", "#dfe3b8", "#d2d69c"];
  for (let y = 20; y < H; y += 38) {
    for (let x = X_LOW - 140; x < W; x += 52) {
      const cx = x + (rnd() - 0.5) * 14, cy = y + (rnd() - 0.5) * 10, c = [cx, cy];
      if (!isLow(c) || distRiver(c) < 30 || distRoute(c) < 14 || rnd() < 0.22) continue;
      const far = distRiver(c); if (far > 260 && rnd() < Math.min(0.75, (far - 260) / 300)) continue;
      const j = () => (rnd() - 0.5) * 10, w = 25, h = 18;
      const pts = [[cx - w + j(), cy - h + j()], [cx + w + j(), cy - h + j()], [cx + w + j(), cy + h + j()], [cx - w + j(), cy + h + j()]];
      el("path", { d: `M${pts.map((q) => q.map((v) => v.toFixed(1)).join(",")).join(" L")} Z`, fill: FIELD[Math.floor(rnd() * FIELD.length)], stroke: "#7d8a57", "stroke-width": 1 }, fields);
      if (rnd() < 0.3) for (let k = -2; k <= 2; k++) el("line", { x1: cx - 18, y1: cy + k * 6, x2: cx + 18, y2: cy + k * 6 + 3, stroke: "#b4a46e", "stroke-width": 0.8 }, fields);
      if (rnd() < 0.45) { const q = pts[Math.floor(rnd() * 4)]; el("circle", { cx: q[0], cy: q[1] - 3, r: 4.5, fill: C.treeDark, stroke: C.ink, "stroke-width": 0.8 }, fields); }
    }
  }
  const cand = [];
  for (let y = 40; y < H - 10; y += 50) {
    for (let x = 30; x < W - 20; x += 74) {
      if (rnd() < 0.18) continue;
      const p = [x + (rnd() - 0.5) * 56, y + (rnd() - 0.5) * 30];
      const dr = distRiver(p), dw = distRoute(p);
      if (dr < 58 || dw < 30 || p[0] > X_LOW - 40 + (rnd() - 0.5) * 280) continue;
      cand.push([p, Math.min(1, (dr - 58) / 160)]);
    }
  }
  cand.sort((a, b) => a[0][1] - b[0][1]).forEach(([[x, y], far]) => {
    const w = 34 + rnd() * 28 + far * 26, h = w * (0.38 + rnd() * 0.16);
    fell(x, y, w, h);
  });

  // ---------- named fells ----------
  const NAMED = [
    ["Yockenthwaite Moor", 54.226, -2.135, 0],
    ["Horse Head Moor", 54.183, -2.165, 0],
    ["Buckden Pike", 54.2003, -2.0566, 702],
    ["Old Cote Moor", 54.152, -2.088, 0],
    ["Great Whernside", 54.1606, -1.9985, 704],
    ["Grassington Moor", 54.097, -1.958, 0],
    ["Barden Moor", 54.004, -1.968, 0],
    ["Simon's Seat", 54.0322, -1.8873, 485],
    ["Beamsley Beacon", 53.9787, -1.8540, 393],
    ["Ilkley Moor", 53.913, -1.862, 402],
    ["The Chevin", 53.893, -1.700, 0],
    ["Almscliffe Crag", 53.937, -1.611, 0],
  ];
  const labels = g({ "font-family": "Fraunces, Georgia, serif", fill: C.ink }, world);
  const fellLabelBoxes = [];
  NAMED.forEach(([name, la, ln, ht]) => {
    const [x, y] = P(la, ln);
    if (!inView([x, y], 40)) return;
    fellLabelBoxes.push({ x1: x - name.length * 4.3, x2: x + name.length * 4.3, y1: y + 8, y2: y + (ht ? 40 : 26) });
    el("rect", { x: x - 60, y: y - 48, width: 120, height: 66, fill: C.paper, opacity: 0.85, rx: 30 }, fells);
    fell(x - 24, y - 4, 46, 22); fell(x + 22, y - 2, 52, 30); fell(x, y + 4, 70, 40);
    el("text", { x, y: y + 22, "text-anchor": "middle", "font-size": 15, "font-style": "italic", "font-weight": 600 }, labels, name);
    if (ht) el("text", { x, y: y + 37, "text-anchor": "middle", "font-size": 11, fill: C.inkSoft }, labels, `${ht} m`);
  });

  // ---------- woods ----------
  const trees = g({ filter: "url(#wobble)" }, world);
  function tree(x, y, s = 1) {
    el("line", { x1: x, y1: y, x2: x, y2: y - 7 * s, stroke: C.ink, "stroke-width": 1.2 }, trees);
    el("circle", { cx: x, cy: y - 10 * s, r: 5.5 * s, fill: rnd() > 0.5 ? C.tree : C.treeDark, stroke: C.ink, "stroke-width": 1 }, trees);
  }
  function wood(la, ln, n, r, name) {
    const [cx, cy] = P(la, ln);
    const pts = [];
    for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r; pts.push([cx + Math.cos(a) * d * 1.4, cy + Math.sin(a) * d * 0.8]); }
    pts.filter((p) => distRiver(p) > 9).sort((a, b) => a[1] - b[1]).forEach(([x, y]) => tree(x, y, 0.85 + rnd() * 0.35));
    if (name) el("text", { x: cx, y: cy + r * 0.8 + 18, "text-anchor": "middle", "font-size": 12, "font-style": "italic", fill: C.treeDark }, labels, name);
  }
  wood(54.2033, -2.1156, 14, 22, "Hubberholme Wood");
  wood(54.0846, -2.0192, 30, 34);
  wood(53.8940, -1.6900, 18, 26);
  wood(53.9010, -1.5250, 14, 22);
  wood(53.9080, -1.3300, 12, 18);
  wood(53.8960, -1.3050, 8, 14);
  wood(54.0010, -1.9000, 40, 38, "Strid Wood");
  wood(53.9935, -1.8860, 16, 20);
  wood(54.0570, -1.9700, 8, 14);
  wood(53.9620, -1.8770, 10, 18);
  wood(54.0200, -1.9230, 8, 14);

  // ---------- rivers & route ----------
  const water = g({ fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, world);
  for (const name in riverLines) {
    const main = name === "River Wharfe" || name === "River Skirfare" || name === "River Ouse";
    const wid = { "River Wharfe": 7, "River Ouse": 11, "River Skirfare": 5 }[name] || 3;
    riverLines[name].forEach((line) => {
      const d = smooth(line);
      el("path", { d, stroke: C.river, "stroke-width": wid }, water);
      if (main) el("path", { d, stroke: C.riverHi, "stroke-width": wid > 6 ? 2 : 1.5, opacity: 0.9 }, water);
    });
  }
  const rl = g({ "font-family": "Fraunces, Georgia, serif", fill: C.river, "font-style": "italic", "font-size": 14, "letter-spacing": 3 }, world);
  [["River Wharfe", 54.128, -2.044, 0], ["River Wharfe", 53.958, -1.885, 0], ["River Skirfare", 54.135, -2.09, 0],
   ["River Wharfe", 53.902, -1.615, 0], ["River Wharfe", 53.868, -1.236, 0], ["River Ouse", 53.852, -1.098, 0]].forEach(([t, la, ln]) => {
    const [x, y] = P(la, ln); el("text", { x: x + 14, y: y + 22, "text-anchor": "start" }, rl, t);
  });

  el("path", { d: smooth(routePts), fill: "none", stroke: C.paper, "stroke-width": 5, opacity: 0.7 }, world);
  el("path", { d: smooth(routePts), fill: "none", stroke: C.route, "stroke-width": 2.6, "stroke-dasharray": "7 5", "stroke-linecap": "round" }, world);

  // ---------- buildings & icons ----------
  const bld = g({ filter: "url(#wobble)", stroke: C.ink, "stroke-width": 1.1, "stroke-linejoin": "round" }, world);
  function house(x, y, s = 1) {
    const w = 11 * s, h = 7 * s;
    el("rect", { x: x - w / 2, y: y - h, width: w, height: h, fill: C.wall }, bld);
    el("path", { d: `M${x - w / 2 - 1.5},${y - h} L${x},${y - h - 6 * s} L${x + w / 2 + 1.5},${y - h} Z`, fill: C.roof }, bld);
  }
  function church(x, y) {
    house(x - 6, y, 1.2);
    el("rect", { x: x + 4, y: y - 16, width: 8, height: 16, fill: C.wall }, bld);
    el("path", { d: `M${x + 3},${y - 16} L${x + 8},${y - 24} L${x + 13},${y - 16} Z`, fill: C.roof }, bld);
  }
  function hamlet(x, y, n) {
    const spots = [[0, 0], [-14, 6], [13, 5], [-4, 12], [16, -6], [-18, -5], [6, -9], [-10, 18], [22, 12]];
    spots.slice(0, n).sort((a, b) => a[1] - b[1]).forEach(([dx, dy]) => house(x + dx, y + dy, 0.9 + rnd() * 0.25));
  }
  const ICONS = {
    source(x, y) { for (let r = 4; r <= 12; r += 4) el("circle", { cx: x, cy: y, r, fill: "none", stroke: C.river, "stroke-width": 1.4 }, bld); hamlet(x + 18, y - 14, 3); },
    antiquity(x, y) { for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; el("ellipse", { cx: x + Math.cos(a) * 13, cy: y + Math.sin(a) * 6, rx: 2, ry: 3, fill: "#9a9282" }, bld); } },
    church(x, y) { church(x, y); },
    village(x, y, n = 5) { hamlet(x, y, n); },
    viewpoint(x, y) {
      el("path", { d: `M${x - 26},${y + 8} L${x - 20},${y - 18} L${x - 6},${y - 22} L${x + 10},${y - 20} L${x + 26},${y - 16} L${x + 22},${y + 8} Z`, fill: "#e9e4d6" }, bld);
      for (let i = -18; i <= 18; i += 5) el("path", { d: `M${x + i},${y - 17} l${1},${20}`, "stroke-width": 0.8 }, bld);
    },
    water(x, y) { for (let i = -2; i <= 2; i++) el("path", { d: `M${x + i * 4},${y - 6} q2,6 0,12`, stroke: "#ffffff", "stroke-width": 1.6, fill: "none" }, bld); },
    bridge(x, y) {
      el("path", { d: `M${x - 22},${y} Q${x},${y - 14} ${x + 22},${y}`, fill: "none", "stroke-width": 1.6 }, bld);
      for (let i = -16; i <= 16; i += 8) el("line", { x1: x + i, y1: y - 9 + Math.abs(i) * 0.4, x2: x + i, y2: y - 2, "stroke-width": 0.8 }, bld);
    },
    castle(x, y) {
      el("rect", { x: x - 9, y: y - 22, width: 18, height: 22, fill: "#e6dcc4" }, bld);
      el("path", { d: `M${x - 9},${y - 22} v-4 h4 v4 h4 v-4 h2 v4 h4 v-4 h4 v4`, fill: "none" }, bld);
      el("rect", { x: x - 3, y: y - 15, width: 6, height: 8, fill: "#5b4a34" }, bld);
    },
    danger(x, y) {
      el("path", { d: `M${x - 16},${y - 8} l6,4 l5,-3 l5,4 l6,-3 l6,3`, fill: "none", "stroke-width": 1.6 }, bld);
      el("path", { d: `M${x - 16},${y + 8} l6,-3 l5,4 l5,-4 l6,4 l6,-3`, fill: "none", "stroke-width": 1.6 }, bld);
    },
    ruin(x, y) {
      el("path", { d: `M${x - 18},${y} v-18 q8,-14 16,0 v18 M${x + 2},${y} v-14 q6,-10 12,-2`, fill: "none", "stroke-width": 1.6 }, bld);
      el("rect", { x: x - 30, y: y - 10, width: 12, height: 10, fill: C.wall }, bld);
      el("path", { d: `M${x - 32},${y - 10} L${x - 24},${y - 22} L${x - 16},${y - 10} Z`, fill: C.roof }, bld);
    },
    finish(x, y) {
      el("line", { x1: x, y1: y, x2: x, y2: y - 34, "stroke-width": 1.6 }, bld);
      el("path", { d: `M${x},${y - 34} l18,6 l-18,6 Z`, fill: C.route }, bld);
      el("circle", { cx: x, cy: y, r: 4, fill: C.route }, bld);
    },
    wood(x, y) { [[-8, 2], [6, -2], [0, 8], [12, 7], [-14, 9]].forEach(([dx, dy]) => tree(x + dx, y + dy, 0.9)); },
    brewery(x, y) {
      hamlet(x - 20, y + 6, 5);
      el("rect", { x: x - 2, y: y - 18, width: 26, height: 18, fill: C.wall }, bld);
      el("path", { d: `M${x - 4},${y - 18} l15,-9 l15,9 Z`, fill: C.roof }, bld);
      el("rect", { x: x + 16, y: y - 38, width: 5, height: 22, fill: "#b9a68a" }, bld);
      el("path", { d: `M${x + 18},${y - 40} q6,-6 0,-12 q-6,-6 2,-12`, fill: "none", stroke: "#9b9080", "stroke-width": 1 }, bld);
      el("ellipse", { cx: x + 30, cy: y - 5, rx: 6, ry: 5.5, fill: "#b07a45" }, bld);
      el("path", { d: `M${x + 24},${y - 7} h12 M${x + 24},${y - 3} h12`, "stroke-width": 0.8 }, bld);
    },
    house(x, y) {
      el("rect", { x: x - 30, y: y - 16, width: 60, height: 16, fill: C.wall }, bld);
      el("path", { d: `M${x - 33},${y - 16} L${x - 24},${y - 24} L${x + 24},${y - 24} L${x + 33},${y - 16} Z`, fill: "#b8b3a2" }, bld);
      el("path", { d: `M${x - 8},${y - 16} l8,-12 l8,12 Z`, fill: C.wall }, bld);
      for (let i = -24; i <= 24; i += 8) el("rect", { x: x + i - 1.5, y: y - 12, width: 3, height: 6, fill: "#5b4a34", "stroke-width": 0 }, bld);
    },
  };

  // ---------- sheep ----------
  const sheep = g({ filter: "url(#wobble)" }, world);
  function sheepAt(x, y, flip) {
    const s = flip ? -1 : 1;
    el("ellipse", { cx: x, cy: y, rx: 7, ry: 4.5, fill: C.sheep, stroke: C.ink, "stroke-width": 1 }, sheep);
    el("ellipse", { cx: x + 7 * s, cy: y - 2, rx: 2.4, ry: 2, fill: "#2e2a24" }, sheep);
    el("path", { d: `M${x - 3},${y + 4} v4 M${x + 3},${y + 4} v4`, stroke: C.ink, "stroke-width": 1 }, sheep);
  }
  function cowAt(x, y, flip) {
    const s = flip ? -1 : 1;
    el("rect", { x: x - 8, y: y - 5, width: 16, height: 9, rx: 3, fill: "#f4efe4", stroke: C.ink, "stroke-width": 1 }, sheep);
    el("circle", { cx: x - 2, cy: y - 1, r: 2.6, fill: "#3a2f26" }, sheep);
    el("ellipse", { cx: x + 9 * s, cy: y - 3, rx: 3, ry: 2.6, fill: "#3a2f26" }, sheep);
    el("path", { d: `M${x - 5},${y + 4} v4 M${x + 5},${y + 4} v4`, stroke: C.ink, "stroke-width": 1 }, sheep);
  }
  let placed = 0, tries = 0;
  while (placed < 40 && tries < 1500) {
    tries++;
    const p = [40 + rnd() * (W - 80), 40 + rnd() * (H - 80)];
    const dr = distRiver(p);
    if (dr > 22 && dr < 64 && distRoute(p) > 12) { (p[0] > X_LOW ? cowAt : sheepAt)(p[0], p[1], rnd() > 0.5); placed++; }
  }

  // ---------- landmarks off the path ----------
  const lm = [["Harewood House", 53.8997, -1.5133, "house"]];
  const lmBoxes = [];
  lm.forEach(([name, la, ln, kind]) => {
    const [x, y] = P(la, ln); ICONS[kind](x, y);
    el("text", { x, y: y + 16, "text-anchor": "middle", "font-size": 13, "font-style": "italic", "font-weight": 600, fill: C.ink, "paint-order": "stroke", stroke: C.paper, "stroke-width": 3 }, labels, name);
    lmBoxes.push({ x1: x - 50, x2: x + 50, y1: y - 26, y2: y + 20 });
  });

  // ---------- numbered stops (greedy label placement, staggered above/below the river) ----------
  const boxes = [
    { x1: 26, y1: H - 156, x2: 342, y2: H - 24 },          // cartouche
    { x1: W - 130, y1: H - 135, x2: W - 30, y2: H - 30 },   // compass
    ...fellLabelBoxes, ...lmBoxes,
  ];
  const hits = (b) => boxes.some((o) => !(b.x2 < o.x1 || b.x1 > o.x2 || b.y2 < o.y1 || b.y1 > o.y2));
  const measure = (txt, size, italic) => {
    const t = el("text", { "font-size": size, "font-weight": 600, "font-family": "Fraunces, Georgia, serif", "font-style": italic ? "italic" : "normal", visibility: "hidden" }, svg, txt);
    const w = t.getComputedTextLength(); t.remove(); return w;
  };
  const SHORT = { hebden: "Suspension Bridge", barden: "Barden Tower", ilkley: "Ilkley Old Bridge", bostonspa: "Boston Spa" };
  const DAY_END = {};
  DAYS.slice(0, -1).forEach((d) => { DAY_END[d.toId] = `end of day ${d.id}`; });
  const marks = g({}, svg);
  const OFFS = [-48, 48, -84, 84, -120, 120, -156, 156, -192, 192];
  STOPS.forEach((s, i) => {
    const [x, y] = P(s.lat, s.lng);
    const draw = ICONS[s.kind] || ICONS.village;
    if (s.kind === "village" && s.offRoute) draw(x, y, 4); else draw(x, y);
    const name = SHORT[s.id] || s.name, tw = measure(name, 16), extra = DAY_END[s.id] ? 14 : 0;
    let place = null;
    for (const off of OFFS) {
      const my = y + off;
      for (const side of [1, -1]) {
        const b = side > 0 ? { x1: x - 16, x2: x + 24 + tw, y1: my - 16, y2: my + 16 + extra } : { x1: x - 24 - tw, x2: x + 16, y1: my - 16, y2: my + 16 + extra };
        if (b.x1 < 24 || b.x2 > W - 24 || b.y1 < 24 || b.y2 > H - 24 || hits(b)) continue;
        place = { my, side, b }; break;
      }
      if (place) break;
    }
    if (!place) place = { my: y - 48, side: 1, b: null };
    if (place.b) boxes.push(place.b);
    const { my, side } = place;
    const hit = el("g", { class: "stop-hit", tabindex: 0, role: "button", "aria-label": `${i + 1}. ${s.name}: read the commentary` }, marks);
    el("title", {}, hit, `${i + 1}. ${s.name}: ${s.tagline}`);
    el("line", { x1: x, y1: y, x2: x, y2: my, stroke: C.ink, "stroke-width": 0.9, "stroke-dasharray": "2 2" }, hit);
    el("circle", { cx: x, cy: y, r: 2.5, fill: C.ink }, hit);
    el("circle", { cx: x, cy: my, r: 13, fill: "#fbf5e6", stroke: C.route, "stroke-width": 2.4 }, hit);
    el("text", { x, y: my + 4.5, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: C.route, "font-family": "Source Sans 3, sans-serif" }, hit, i + 1);
    const lx = x + side * 19, anchor = side > 0 ? "start" : "end";
    const halo = { "paint-order": "stroke", stroke: C.paper, "stroke-linejoin": "round" };
    el("text", { x: lx, y: my + 5.5, "text-anchor": anchor, "font-size": 16, "font-weight": 600, fill: C.ink, "font-family": "Fraunces, Georgia, serif", ...halo, "stroke-width": 4 }, hit, name);
    if (DAY_END[s.id]) el("text", { x: lx, y: my + 20, "text-anchor": anchor, "font-size": 11.5, "font-style": "italic", fill: C.route, "font-family": "Fraunces, Georgia, serif", ...halo, "stroke-width": 3 }, hit, DAY_END[s.id]);
    const go = () => window.readStop && window.readStop(s.id);
    hit.addEventListener("click", go);
    hit.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
  });

  // Unnumbered villages for context (label skipped if it would collide)
  [["Oughtershaw", 54.2288, -2.2018, 3], ["Deepdale", 54.2134, -2.1646, 2], ["Cray", 54.2096, -2.0938, 2], ["Arncliffe", 54.1405, -2.1037, 5],
   ["Conistone", 54.103, -2.0297, 4], ["Kilnsey", 54.1065, -2.0411, 3], ["Threshfield", 54.0683, -2.0173, 4], ["Linton", 54.0608, -2.0059, 4],
   ["Hebden", 54.0637, -1.9623, 4], ["Bolton Abbey", 53.9823, -1.8912, 3], ["", 53.9255, -1.8230, 9],
   ["Burley-in-Wharfedale", 53.9105, -1.7530, 6], ["Pool", 53.9030, -1.6280, 5], ["Collingham", 53.9050, -1.4110, 5],
   ["Kirkby Wharfe", 53.8467, -1.2338, 3], ["Ryther", 53.8260, -1.1640, 3], ["Cawood", 53.8330, -1.1300, 8]]
    .forEach(([name, la, ln, n]) => {
      const p = P(la, ln); if (!inView(p, 0)) return;
      hamlet(p[0], p[1], n);
      if (!name) return;
      const w = name.length * 7.5, b = { x1: p[0] - w / 2, x2: p[0] + w / 2, y1: p[1] + 8, y2: p[1] + 24 };
      if (hits(b)) return;
      boxes.push(b);
      el("text", { x: p[0], y: p[1] + 20, "text-anchor": "middle", "font-size": 11.5, "letter-spacing": 1.2, fill: C.ink, "font-variant": "small-caps", "paint-order": "stroke", stroke: C.paper, "stroke-width": 3 }, labels, name);
    });

  // ---------- grain, vignette, frame ----------
  el("rect", { width: W, height: H, filter: "url(#grain)", "pointer-events": "none" }, svg).parentNode.insertBefore(svg.lastChild, marks);
  el("rect", { width: W, height: H, fill: "url(#vignette)", "pointer-events": "none" }, svg).parentNode.insertBefore(svg.lastChild, marks);
  el("rect", { x: 8, y: 8, width: W - 16, height: H - 16, fill: "none", stroke: C.ink, "stroke-width": 2 });
  el("rect", { x: 14, y: 14, width: W - 28, height: H - 28, fill: "none", stroke: C.ink, "stroke-width": 0.8 });

  // ---------- cartouche ----------
  const cart = g({ transform: `translate(34, ${H - 148})` });
  el("rect", { x: 0, y: 0, width: 300, height: 116, fill: C.paper, stroke: C.ink, "stroke-width": 1.5, rx: 4 }, cart);
  el("rect", { x: 5, y: 5, width: 290, height: 106, fill: "none", stroke: C.ink, "stroke-width": 0.6, rx: 2 }, cart);
  el("text", { x: 150, y: 44, "text-anchor": "middle", "font-family": "Fraunces, Georgia, serif", "font-size": 30, "font-weight": 700, fill: C.ink }, cart, "Down the Wharfe");
  el("text", { x: 150, y: 66, "text-anchor": "middle", "font-family": "Fraunces, Georgia, serif", "font-size": 13, "font-style": "italic", fill: C.inkSoft }, cart, "from the source at Beckermonds to its meeting with the Ouse");
  el("line", { x1: 26, y1: 80, x2: 64, y2: 80, stroke: C.route, "stroke-width": 2.6, "stroke-dasharray": "7 5" }, cart);
  el("text", { x: 72, y: 84, "font-size": 12, fill: C.ink, "font-family": "Source Sans 3, sans-serif" }, cart, "The walk");
  el("line", { x1: 186, y1: 80, x2: 220, y2: 80, stroke: C.river, "stroke-width": 6, "stroke-linecap": "round" }, cart);
  el("text", { x: 228, y: 84, "font-size": 12, fill: C.ink, "font-family": "Source Sans 3, sans-serif" }, cart, "River");
  // scale bar
  const sb = g({ transform: "translate(26, 98)", "font-family": "Source Sans 3, sans-serif", "font-size": 10, fill: C.ink }, cart);
  for (let k = 0; k < 5; k++) el("rect", { x: k * S, y: 0, width: S, height: 5, fill: k % 2 ? C.paper : C.ink, stroke: C.ink, "stroke-width": 0.6 }, sb);
  el("text", { x: 5 * S + 6, y: 6 }, sb, "5 km  ·  about 3 miles");

  // ---------- compass rose ----------
  const north = (() => { const [x0, y0] = P(54.0, -2.0), [x1, y1] = P(54.01, -2.0); return Math.atan2(x1 - x0, -(y1 - y0)) * 180 / Math.PI; })();
  const cr = g({ transform: `translate(${W - 80}, ${H - 82}) rotate(${north.toFixed(1)})` });
  el("circle", { r: 40, fill: C.paper, stroke: C.ink, "stroke-width": 1 }, cr);
  el("circle", { r: 33, fill: "none", stroke: C.ink, "stroke-width": 0.5 }, cr);
  el("path", { d: "M0,-38 L7,0 L0,38 L-7,0 Z", fill: C.paper, stroke: C.ink, "stroke-width": 1 }, cr);
  el("path", { d: "M0,-38 L7,0 L-7,0 Z", fill: C.route }, cr);
  el("path", { d: "M-30,0 L0,-5 L30,0 L0,5 Z", fill: C.paper, stroke: C.ink, "stroke-width": 0.8 }, cr);
  el("text", { x: 0, y: -46, "text-anchor": "middle", "font-family": "Fraunces, Georgia, serif", "font-size": 15, "font-weight": 700, fill: C.ink }, cr, "N");

  // ---------- drag to scroll along the river (mouse) ----------
  const frame = svg.parentElement;
  let drag = null, moved = false;
  frame.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; drag = { x: e.clientX, left: frame.scrollLeft }; moved = false; });
  window.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 4) { moved = true; frame.classList.add("dragging"); }
    frame.scrollLeft = drag.left - dx;
  });
  window.addEventListener("pointerup", () => { drag = null; frame.classList.remove("dragging"); });
  frame.addEventListener("click", (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
}
(document.fonts ? document.fonts.ready : Promise.resolve()).then(drawIllustration);
