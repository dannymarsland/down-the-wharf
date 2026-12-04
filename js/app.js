(function () {
  const STOPS = window.STOPS, DAYS = window.DAYS;
  const $ = (s) => document.querySelector(s);
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const fmt = (n, d = 1) => n.toFixed(d);
  const num = (s) => STOPS.indexOf(s) + 1;
  const kx = Math.cos((54 * Math.PI) / 180);

  // ---------- Routes: walking and road cycling share the same machinery ----------
  // Each mode has its own line, distances, height profile and day split. Stops are shared;
  // each stop sits at the nearest point on each line.
  const BIKE_DAYS = [
    { id: 1, fromId: "beckermonds", toId: "ilkley", title: "Ride day 1 · The Dales" },
    { id: 2, fromId: "ilkley", toId: "mouth", toName: "Cawood, by Wharfe's Mouth", title: "Ride day 2 · The lower valley" },
  ];
  const MODES = {
    walk: { key: "walk", data: window.GEO, days: DAYS, noun: "walk", dayWord: "Day", color: css("--route") || "#b5452f" },
    bike: { key: "bike", data: window.BIKE, days: BIKE_DAYS, noun: "ride", dayWord: "Ride day", color: css("--bike") || "#6a4c93" },
  };
  for (const M of Object.values(MODES)) {
    const { route, cum } = M.data;
    M.route = route; M.cum = cum; M.profile = M.data.profile;
    M.totalKm = cum[cum.length - 1] / 1000;
    M.km = {};
    STOPS.forEach((s) => {
      let best = Infinity, bi = 0;
      route.forEach(([la, ln], i) => {
        const d = (la - s.lat) ** 2 + ((ln - s.lng) * kx) ** 2;
        if (d < best) { best = d; bi = i; }
      });
      M.km[s.id] = cum[bi] / 1000;
    });
    M.km[STOPS[0].id] = 0; M.km[STOPS[STOPS.length - 1].id] = M.totalKm;
    M.days.forEach((d) => {
      d.startKm = M.km[d.fromId]; d.endKm = M.km[d.toId];
      d.from = STOPS.find((s) => s.id === d.fromId).name; d.to = d.toName || STOPS.find((s) => s.id === d.toId).name;
    });
    M.dayOf = {};
    STOPS.forEach((s) => { M.dayOf[s.id] = (M.days.find((d) => M.km[s.id] <= d.endKm + 0.01) || M.days[M.days.length - 1]).id; });
    let up = 0, down = 0;
    for (let i = 1; i < M.profile.length; i++) { const d = M.profile[i][1] - M.profile[i - 1][1]; if (d > 0) up += d; else down -= d; }
    M.up = up; M.down = down; M.hi = Math.max(...M.profile.map((p) => p[1]));
  }
  // The commentary, illustration and day cards describe the walk.
  STOPS.forEach((s) => { s.km = MODES.walk.km[s.id]; s.day = MODES.walk.dayOf[s.id]; });
  let M = MODES.walk;

  // ---------- Stats ----------
  const W = MODES.walk;
  $("#stats").innerHTML = [
    ["Distance", `${Math.round(W.totalKm)} km`],
    ["Days", String(DAYS.length)],
    ["Descent", `${Math.round(W.down / 10) * 10} m`],
    ["Climb", `${Math.round(W.up / 10) * 10} m`],
    ["High point", `${W.hi} m`],
  ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");

  // ---------- Day cards (walking) ----------
  $("#days").innerHTML = DAYS.map((d) => `
    <article class="day-card">
      <span class="day-no">Day ${d.id}</span>
      <h3>${d.from} to ${d.to}</h3>
      <p class="leg">${fmt(d.endKm - d.startKm)} km · ${STOPS.filter((s) => s.day === d.id).length} stops</p>
      <p>${d.blurb}</p>
      <button class="link-btn" data-goday="${d.id}">See it on the map →</button>
    </article>`).join("");

  // ---------- Route helpers (on the active mode) ----------
  function idxAtKm(km) {
    const m = km * 1000, cum = M.cum;
    let lo = 0, hi = cum.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < m) lo = mid + 1; else hi = mid; }
    return Math.max(1, lo);
  }
  function pointAtKm(km) {
    const i = idxAtKm(Math.min(Math.max(km, 0), M.totalKm));
    const m = km * 1000, a = M.route[i - 1], b = M.route[i];
    const t = Math.min(1, Math.max(0, (m - M.cum[i - 1]) / Math.max(1, M.cum[i] - M.cum[i - 1])));
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  function sliceKm(a, b) {
    const pts = [pointAtKm(a)];
    for (let i = 0; i < M.route.length; i++) if (M.cum[i] > a * 1000 && M.cum[i] < b * 1000) pts.push(M.route[i]);
    pts.push(pointAtKm(b));
    return pts;
  }
  function elevAtKm(km) {
    const p = M.profile;
    for (let i = 1; i < p.length; i++) {
      if (p[i][0] >= km) {
        const [k0, e0] = p[i - 1], [k1, e1] = p[i];
        return e0 + (e1 - e0) * ((km - k0) / Math.max(0.001, k1 - k0));
      }
    }
    return p[p.length - 1][1];
  }

  // ---------- Leaflet map ----------
  const map = L.map("leaflet", { scrollWheelZoom: false, zoomSnap: 0.25 });
  const osm = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  const topo = L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
    maxZoom: 17, attribution: 'Map data &copy; OpenStreetMap contributors, SRTM | style &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)',
  });
  L.control.layers({ "Street map": osm, "Topographic": topo }, null, { position: "topright" }).addTo(map);
  L.control.scale({ imperial: true, metric: true }).addTo(map);

  for (const X of Object.values(MODES)) {
    X.layer = L.layerGroup([
      L.polyline(X.route, { color: "#fff", weight: 8, opacity: 0.9 }),
      (X.line = L.polyline(X.route, { color: X.color, weight: 4, opacity: 0.9 })),
    ]);
  }
  // A-road stretches on the cycle route
  MODES.bike.busyLayer = L.layerGroup(window.BIKE.busy.map((seg) =>
    L.polyline(seg, { color: "#e07b00", weight: 6, opacity: 0.95, dashArray: "6 6" })
      .bindTooltip("Short stretch on an A-road", { sticky: true })));
  let dayLine = null;

  const markers = {};
  STOPS.forEach((s, i) => {
    const end = i === 0 || i === STOPS.length - 1;
    const icon = L.divIcon({
      className: "", iconSize: [26, 26], iconAnchor: [13, 13],
      html: `<div class="pin${end ? " end" : ""}${s.offRoute ? " off" : ""}">${i + 1}</div>`,
    });
    const m = L.marker([s.lat, s.lng], { icon, title: s.name, riseOnHover: true }).addTo(map);
    m.bindPopup(() => `
      <h4>${i + 1}. ${s.name}</h4>
      <p class="meta">${fmt(M.km[s.id])} km · ${M.dayWord} ${M.dayOf[s.id]}${s.offRoute && M.key === "walk" ? " · seen from the path" : ""}</p>
      <p>${s.tagline}.</p>
      <button class="link-btn" data-read="${s.id}">Read the commentary →</button>`, { maxWidth: 260 });
    m.on("popupopen", () => setActive(s.id));
    markers[s.id] = m;
  });

  const walker = L.marker(MODES.walk.route[0], {
    icon: L.divIcon({ className: "", html: '<div class="walker"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }),
    interactive: false, opacity: 0,
  }).addTo(map);

  function renderChips() {
    $("#chips").innerHTML = `<button class="chip is-on" data-day="0">Whole ${M.noun}</button>` +
      M.days.map((d) => `<button class="chip" data-day="${d.id}">${M.dayWord} ${d.id}</button>`).join("");
  }
  function showDay(dayId) {
    document.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-on", +c.dataset.day === dayId));
    if (dayLine) { map.removeLayer(dayLine); dayLine = null; }
    document.querySelectorAll("#stopList li").forEach((li) => li.classList.toggle("dim", !!dayId && M.dayOf[li.dataset.id] !== dayId));
    if (!dayId) {
      M.line.setStyle({ opacity: 0.9 });
      map.fitBounds(M.line.getBounds(), { padding: [36, 36] });
      return;
    }
    const d = M.days.find((x) => x.id === dayId);
    M.line.setStyle({ opacity: 0.35 });
    dayLine = L.polyline(sliceKm(d.startKm, d.endKm), { color: M.color, weight: 5 }).addTo(map);
    map.fitBounds(dayLine.getBounds(), { padding: [30, 30] });
  }

  // ---------- Stop list ----------
  function renderStopList() {
    $("#stopList").innerHTML = STOPS.map((s, i) => `
      <li data-id="${s.id}"><button data-stop="${s.id}">
        <span class="pin${i === 0 || i === STOPS.length - 1 ? " end" : ""}${s.offRoute ? " off" : ""}">${i + 1}</span>
        <span class="nm">${s.name}<small>${s.tagline}</small></span>
        <span class="km">${fmt(M.km[s.id])} km</span>
      </button></li>`).join("");
  }
  function setActive(id) {
    document.querySelectorAll("#stopList button").forEach((b) => {
      const on = b.dataset.stop === id;
      b.classList.toggle("is-active", on);
      if (on) b.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }
  function flyToStop(id) {
    const s = STOPS.find((x) => x.id === id);
    map.flyTo([s.lat, s.lng], 14, { duration: 0.8 });
    map.once("moveend", () => markers[id].openPopup());
  }

  // ---------- Height profile ----------
  const svg = $("#profile");
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, parent = svg) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    parent.appendChild(n); return n;
  };
  let PW, PH, px, py, cursor, cursorDot;
  const pad = { l: 40, r: 10, t: 10, b: 22 };
  const eMin = 0, eMax = Math.ceil((Math.max(MODES.walk.hi, MODES.bike.hi) + 30) / 50) * 50;

  function drawProfile() {
    svg.innerHTML = "";
    const r = svg.getBoundingClientRect(); PW = r.width; PH = r.height;
    if (!PW) return;
    svg.setAttribute("viewBox", `0 0 ${PW} ${PH}`);
    px = (km) => pad.l + (km / M.totalKm) * (PW - pad.l - pad.r);
    py = (e) => pad.t + (1 - (e - eMin) / (eMax - eMin)) * (PH - pad.t - pad.b);
    M.days.forEach((d, i) => {
      if (i % 2 === 1) el("rect", { class: "day-band", x: px(d.startKm), y: pad.t, width: px(d.endKm) - px(d.startKm), height: PH - pad.t - pad.b });
      el("text", { x: (px(d.startKm) + px(d.endKm)) / 2, y: pad.t + 12, "text-anchor": "middle" }).textContent = `${M.dayWord} ${d.id}`;
    });
    for (let e = 100; e <= eMax; e += 100) {
      el("line", { class: "grid", x1: pad.l, x2: PW - pad.r, y1: py(e), y2: py(e) });
      el("text", { x: pad.l - 6, y: py(e) + 4, "text-anchor": "end" }).textContent = `${e} m`;
    }
    const step = M.totalKm > 80 ? (PW < 600 ? 20 : 10) : (PW < 500 ? 10 : 5);
    for (let k = 0; k <= M.totalKm; k += step) el("text", { x: px(k), y: PH - 6, "text-anchor": "middle" }).textContent = `${k} km`;
    STOPS.forEach((s) => el("line", { class: "stop-tick", x1: px(M.km[s.id]), x2: px(M.km[s.id]), y1: py(elevAtKm(M.km[s.id])), y2: PH - pad.b }));
    const pts = M.profile.map(([k, e]) => `${px(k).toFixed(1)},${py(e).toFixed(1)}`);
    el("path", { class: "area", d: `M${px(0)},${PH - pad.b} L${pts.join(" L")} L${px(M.totalKm)},${PH - pad.b} Z` });
    el("path", { class: "line", d: `M${pts.join(" L")}` });
    cursor = el("line", { class: "cursor", y1: pad.t, y2: PH - pad.b, visibility: "hidden" });
    cursorDot = el("circle", { class: "cursor-dot", r: 4.5, visibility: "hidden" });
  }
  let lastW = 0;
  new ResizeObserver(() => {
    const w = Math.round(svg.getBoundingClientRect().width);
    if (w > 0 && w !== lastW) { lastW = w; drawProfile(); }
  }).observe(svg);

  const readout = $("#profileReadout");
  const defaultReadout = () => `Height above sea level along the ${M.noun}`;
  function onProfileMove(ev) {
    if (!cursor) return;
    const r = svg.getBoundingClientRect();
    const x = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
    const km = Math.min(M.totalKm, Math.max(0, ((x - pad.l) / (PW - pad.l - pad.r)) * M.totalKm));
    const e = elevAtKm(km);
    cursor.setAttribute("x1", px(km)); cursor.setAttribute("x2", px(km)); cursor.setAttribute("visibility", "visible");
    cursorDot.setAttribute("cx", px(km)); cursorDot.setAttribute("cy", py(e)); cursorDot.setAttribute("visibility", "visible");
    walker.setLatLng(pointAtKm(km)); walker.setOpacity(1);
    let prev = STOPS[0], next = STOPS[STOPS.length - 1];
    STOPS.forEach((s) => { if (M.km[s.id] <= km) prev = s; });
    for (const s of STOPS) if (M.km[s.id] > km) { next = s; break; }
    const pk = M.km[prev.id], nk = M.km[next.id];
    const near = Math.abs(pk - km) < 0.4 ? `at ${prev.name}` : Math.abs(nk - km) < 0.4 ? `at ${next.name}` : `between ${prev.name} and ${next.name}`;
    readout.textContent = `${fmt(km)} km · ${Math.round(e)} m above sea level · ${near}`;
  }
  function onProfileLeave() {
    if (!cursor) return;
    cursor.setAttribute("visibility", "hidden"); cursorDot.setAttribute("visibility", "hidden");
    walker.setOpacity(0); readout.textContent = defaultReadout();
  }
  svg.addEventListener("pointermove", onProfileMove);
  svg.addEventListener("touchmove", onProfileMove, { passive: true });
  svg.addEventListener("pointerleave", onProfileLeave);

  // ---------- Mode switch ----------
  function setMode(key) {
    M = MODES[key];
    document.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === key)));
    for (const X of Object.values(MODES)) { if (X === M) X.layer.addTo(map); else map.removeLayer(X.layer); }
    if (key === "bike") MODES.bike.busyLayer.addTo(map); else map.removeLayer(MODES.bike.busyLayer);
    $("#mapLegend").innerHTML = key === "bike"
      ? `<span class="sw" style="background:${M.color}"></span>Road-cycling route <span class="sw dash"></span>Short A-road stretches`
      : `<span class="sw" style="background:${M.color}"></span>Walking route`;
    $("#gpxBtn").textContent = `Download ${key === "bike" ? "cycling" : "walking"} route (GPX)`;
    renderChips(); renderStopList(); map.closePopup();
    showDay(0); drawProfile(); readout.textContent = defaultReadout();
  }

  // ---------- GPX download ----------
  function downloadGpx() {
    const name = M.key === "bike" ? "Down the Wharfe — road cycling route" : "Down the Wharfe — walking route";
    const pts = M.route.map(([la, ln]) => `<trkpt lat="${la}" lon="${ln}"></trkpt>`).join("\n      ");
    const wpts = STOPS.map((s) => `<wpt lat="${s.lat}" lon="${s.lng}"><name>${s.name.replace(/&/g, "&amp;")}</name></wpt>`).join("\n  ");
    const gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Down the Wharfe" xmlns="http://www.topografix.com/GPX/1/1">
  ${wpts}
  <trk><name>${name}</name>
    <trkseg>
      ${pts}
    </trkseg>
  </trk>
</gpx>`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([gpx], { type: "application/gpx+xml" }));
    a.download = M.key === "bike" ? "wharfe-cycling.gpx" : "wharfe-walking.gpx";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- Cycling section ----------
  (function cycling() {
    const B = MODES.bike, mix = window.BIKE.mix;
    const total = Object.values(mix).reduce((a, b) => a + b, 0);
    const quiet = (mix.tertiary || 0) + (mix.unclassified || 0) + (mix.residential || 0) + (mix.service || 0) + (mix.cycleway || 0);
    const aroad = (mix.primary || 0) + (mix.trunk || 0);
    $("#bikeStats").innerHTML = [
      ["Distance", `${Math.round(B.totalKm)} km`],
      ["Climb", `${Math.round(window.BIKE.ascent / 10) * 10} m`],
      ["Lanes & minor roads", `${Math.round((quiet / total) * 100)}%`],
      ["B-roads", `${Math.round(((mix.secondary || 0) / total) * 100)}%`],
      ["A-roads", `${fmt(aroad)} km`],
    ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
    $("#bikeDays").innerHTML = BIKE_DAYS.map((d) => `<li><strong>${d.title}:</strong> ${d.from} to ${d.to}, ${fmt(d.endKm - d.startKm)} km</li>`).join("");
  })();

  // ---------- Commentary ----------
  $("#commentaryBody").innerHTML = DAYS.map((d) => `
    <section class="day-block">
      <header><h3>${d.title}</h3><span>${d.from} → ${d.to} · ${fmt(d.endKm - d.startKm)} km</span></header>
      <p>${d.blurb}</p>
      ${STOPS.filter((s) => s.day === d.id).map((s) => `
        <article class="stop${s.kind === "danger" ? " danger" : ""}" id="stop-${s.id}">
          <div class="num">${num(s)}<small>${fmt(s.km)} km</small></div>
          <div class="body">
            <h4>${s.name}${s.offRoute ? '<span class="badge">off the path</span>' : ""}</h4>
            <p class="tag">${s.tagline}</p>
            ${s.text.map((t) => `<p>${t}</p>`).join("")}
            <button class="link-btn" data-showmap="${s.id}">Show on map ↑</button>
          </div>
        </article>`).join("")}
    </section>`).join("");

  function readStop(id) {
    const n = document.getElementById(`stop-${id}`);
    n.scrollIntoView({ behavior: "smooth", block: "start" });
    n.classList.remove("flash"); void n.offsetWidth; n.classList.add("flash");
  }
  window.readStop = readStop;

  // ---------- Events ----------
  document.addEventListener("click", (ev) => {
    const t = ev.target.closest("[data-day],[data-goday],[data-stop],[data-read],[data-showmap],[data-mode],#gpxBtn");
    if (!t) return;
    if (t.id === "gpxBtn") downloadGpx();
    else if (t.dataset.mode) { setMode(t.dataset.mode); if (t.dataset.scroll) $("#map").scrollIntoView({ behavior: "smooth" }); }
    else if (t.dataset.day !== undefined) showDay(+t.dataset.day);
    else if (t.dataset.goday) { if (M.key !== "walk") setMode("walk"); $("#map").scrollIntoView({ behavior: "smooth" }); showDay(+t.dataset.goday); }
    else if (t.dataset.stop) flyToStop(t.dataset.stop);
    else if (t.dataset.read) readStop(t.dataset.read);
    else if (t.dataset.showmap) {
      $("#map").scrollIntoView({ behavior: "smooth" });
      setTimeout(() => flyToStop(t.dataset.showmap), 350);
    }
  });

  setMode("walk");
})();
