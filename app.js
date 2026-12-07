// Aerospace Atlas: map, filters, search and compare. No build step; data lives in data/*.json.
const REPO = 'https://github.com/MoacirMFB/aerospace-atlas';
const STYLE = 'https://tiles.openfreemap.org/styles/dark';
const US = [[-125, 24], [-66.5, 49.5]];
const MAX_Z = 16, CR = 40; // CR: logos closer than this many pixels share one group
const TINT = ['#1D4ED8', '#B91C1C', '#047857', '#6D28D9', '#B45309', '#0E7490', '#BE185D', '#334155'];
const SIZE_TXT = { Small: 'Small, under 200 staff', Medium: 'Medium, 200 to 2,000', Large: 'Large, 2,000+ staff' };
const SIZE_RANK = { Small: 1, Medium: 2, Large: 3 };
const yearsTxt = (c) => `Founded ${c.founded} · ${c.years} ${c.years === 1 ? 'year' : 'years'}`;
const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const vals = (c, key) => (Array.isArray(c[key]) ? c[key] : [c[key]]);
const ICON = {
  x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  ext: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>',
  pin: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.2"/></svg>',
  cmp: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="7" height="14" rx="1.5"/><rect x="14" y="5" width="7" height="14" rx="1.5"/></svg>',
  map: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/></svg>',
  zoom: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/></svg>',
  links: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="5" cy="17" r="2.5"/><circle cx="19" cy="7" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M7 15.5C10 9 13 7.5 16.6 7.4M7.4 17.6l8.1 1.2"/></svg>',
  chev: '<svg class="chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  filter: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
};

const STATES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', PR: 'Puerto Rico', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };
const ABBR = Object.fromEntries(Object.entries(STATES).map(([k, v]) => [v, k]));
// Extra words so a search finds a category by its everyday name (searching "robotics" finds in-space servicing).
const SYN = {
  Launch: 'rocket rockets launcher launch vehicle', Spacecraft: 'satellite satellites smallsat cubesat bus spacecraft', 'Earth observation': 'imagery remote sensing eo sar radar hyperspectral weather climate',
  Telecom: 'communications connectivity broadband satcom internet iot', 'Human spaceflight': 'astronaut crew space station habitat', 'In-space services': 'servicing refueling debris docking robotics robotic in-orbit manufacturing',
  'Propulsion & parts': 'engine engines thruster components supplier parts propulsion', 'Ground & software': 'software ground station data analytics ai cyber', Aviation: 'aircraft airplane plane drone drones uav uas evtol helicopter jet',
  Defense: 'military missile missiles weapons hypersonic national security', Advisory: 'consulting consultant research policy analysis',
  Airspace: 'atmosphere stratosphere', VLEO: 'very low earth orbit', LEO: 'low earth orbit', MEO: 'medium earth orbit gps navigation', GEO: 'geostationary geosynchronous',
  Cislunar: 'moon lunar orbit', 'Lunar surface': 'moon lunar lander rover', 'Deep space': 'mars asteroid planetary interplanetary', Suborbital: 'sounding rocket',
  Government: 'agency federal gov government military', Academia: 'university college school academic lab', Nonprofit: 'non-profit association society foundation',
  'Prime contractor': 'prime contractor', 'Advisor / research': 'advisor consultant research lab',
};
const words = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9&+]+/).filter(Boolean);
// Every word of the query must start a word somewhere in the organization's text.
// ponytail: names and cities match as you type; other words of 3 letters or fewer must match whole, so GEO is not Georgia
const matches = (c, q) => { const ws = words(q); return ws.length > 0 && ws.every((w) => c.pre.some((h) => h.startsWith(w)) || c.hay.some((h) => (w.length > 3 ? h.startsWith(w) : h === w))); };

// ---------- data ----------
const [FIELDS, CO] = await Promise.all(['data/fields.json', 'data/companies.json'].map((u) => fetch(u).then((r) => r.json())));
CO.forEach((c, i) => {
  c.color = TINT[i % TINT.length];
  c.years = new Date().getFullYear() - c.founded;
  c.age = c.years < 5 ? 'Under 5' : c.years < 10 ? '5 to 10' : c.years < 25 ? '10 to 25' : c.years < 50 ? '25 to 50' : 'Over 50';
  c.host = new URL(c.website).hostname.replace(/^www\./, '');
  c.sites.sort((a, b) => (b.hq ? 1 : 0) - (a.hq ? 1 : 0));
  c.sites.forEach((s, j) => { s.c = c; s.i = j; s.state = STATES[s.city.split(', ').pop()] || ''; });
  c.states = [...new Set(c.sites.map((s) => s.state).filter(Boolean))];
});
// State is worked out from each site's city, so it needs no field in the data.
FIELDS.splice(1, 0, { key: 'states', label: 'State', hint: 'any location', options: [...new Set(CO.flatMap((c) => c.states))].sort() });
CO.forEach((c) => {
  const v = FIELDS.flatMap((g) => vals(c, g.key));
  c.pre = words([c.name, ...c.sites.map((s) => s.city)].join(' '));
  c.hay = [...new Set(words([c.name, c.description, c.host, ...v, ...v.map((x) => SYN[x] || ''), ...c.sites.map((s) => s.city), ...c.states.map((x) => ABBR[x])].join(' ')))];
});
const BY = Object.fromEntries(CO.map((c) => [c.id, c]));
const FACETS = FIELDS.flatMap((g) => g.options.map((o) => ({ key: g.key, group: g.label, label: o, n: CO.filter((c) => vals(c, g.key).includes(o)).length, hay: words([o, SYN[o] || '', g.key === 'states' ? ABBR[o] : ''].join(' ')) })));
const emptyF = () => Object.fromEntries(FIELDS.map((g) => [g.key, []]));

const S = { f: emptyF(), text: '', fold: new Set(JSON.parse(localStorage.getItem('fold') || '["states"]')), sel: null, cmp: [], cmpOpen: false, pal: false, q: '', act: 0, showF: false, pop: null };
// With a state filter on, only the sites in those states are drawn.
const siteOk = (s) => !S.f.states.length || S.f.states.includes(s.state);
const passes = (c) => (!S.text || matches(c, S.text)) && FIELDS.every((g) => !S.f[g.key].length || S.f[g.key].some((v) => vals(c, g.key).includes(v)));

// ---------- logos: the company's own icon, falling back to its initials ----------
// ponytail: favicon service at view time; drop files in logos/ and set "logo" for crisp ones
const badLogo = new Set(), goodLogo = new Set();
const logoSrc = (c) => c.logo || `https://www.google.com/s2/favicons?domain=${encodeURIComponent(c.host)}&sz=128`;
function tile(c, px) {
  const fs = Math.round(px * (c.short.length > 2 ? 0.3 : 0.38));
  const img = badLogo.has(c.id) ? '' : `<img src="${esc(logoSrc(c))}" alt="" data-co="${esc(c.id)}"${goodLogo.has(c.id) ? ' class="ok"' : ''} referrerpolicy="no-referrer">`;
  return `<span class="tile" style="width:${px}px;height:${px}px;color:${c.color};font-size:${fs}px">${esc(c.short)}${img}</span>`;
}
const dropLogo = (img) => { badLogo.add(img.dataset.co); img.remove(); };
document.addEventListener('error', (e) => { if (e.target.dataset?.co) dropLogo(e.target); }, true);
// ponytail: under 32px means no real icon (generic globe); a size check beats a logo database for now
// The initials show until the icon has loaded, so a slow icon never leaves a blank tile.
document.addEventListener('load', (e) => {
  const img = e.target;
  if (!img.dataset?.co) return;
  if (img.naturalWidth < 32) dropLogo(img);
  else { goodLogo.add(img.dataset.co); img.classList.add('ok'); }
}, true);

// ---------- map ----------
const map = new maplibregl.Map({
  container: 'map', style: STYLE, bounds: US, fitBoundsOptions: { padding: 40 },
  maxZoom: MAX_Z, dragRotate: false, pitchWithRotate: false, attributionControl: { compact: true },
});
map.touchZoomRotate.disableRotation();
window.map = map; // for poking at it from the browser console
const layer = document.createElement('div');
layer.className = 'markers';
map.getCanvasContainer().appendChild(layer);
const pool = new Map();

// One base style, repainted per theme: the free dark style is near-black, so land, water and borders need their own colors.
const MAP_COLORS = {
  dark: { land: '#17243F', water: '#03060D', waterway: '#0A1428', green: '#1A2A49', building: '#1E2D4E', buildingLine: '#2A3C63', state: '#5A74AA', country: '#8EA8DE', road: '#283C66', text: '#C6D1E6', halo: 'rgba(3,6,13,.92)', arc: '#86B8FF' },
  light: { land: '#F4F2ED', water: '#B3D0EC', waterway: '#B3D0EC', green: '#E2EADB', building: '#E5E1D9', buildingLine: '#D3CEC4', state: '#9AA6BC', country: '#5D6C88', road: '#FFFFFF', text: '#344058', halo: 'rgba(255,255,255,.95)', arc: '#1D5FD6' },
};
const theme = () => document.documentElement.dataset.theme || 'dark';
function recolor() {
  const C = MAP_COLORS[theme()];
  for (const l of map.getStyle().layers) {
    const set = (k, v) => map.setPaintProperty(l.id, k, v);
    if (l.id === 'background') set('background-color', C.land);
    else if (l.id === 'water') set('fill-color', C.water);
    else if (l.id === 'waterway') set('line-color', C.waterway);
    else if (l.type === 'fill' && /^(landcover|landuse|park)/.test(l.id)) set('fill-color', C.green);
    else if (l.id === 'building') { set('fill-color', C.building); set('fill-outline-color', C.buildingLine); }
    else if (l.id === 'boundary_state') set('line-color', C.state);
    else if (l.id.startsWith('boundary_country')) set('line-color', C.country);
    else if (l.type === 'line' && /^(highway|railway|road|aeroway)/.test(l.id)) set('line-color', C.road);
    else if (l.id === 'arcs') set('line-color', C.arc);
    else if (l.type === 'symbol' && l.paint && 'text-color' in l.paint) { set('text-color', C.text); set('text-halo-color', C.halo); set('text-halo-width', 1.2); }
  }
}
function toggleTheme() {
  const next = theme() === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem('theme', next);
  if (map.getLayer('arcs')) recolor();
}

map.on('load', () => {
  map.addSource('arcs', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'arcs', type: 'line', source: 'arcs', paint: { 'line-width': 2, 'line-dasharray': [3, 2.5], 'line-opacity': 0.95 } });
  recolor();
  const id = decodeURIComponent((location.hash.match(/^#c=(.+)$/) || [])[1] || '');
  if (BY[id]) selectCo(id, true);
});
map.on('move', drawMarkers);
map.on('resize', drawMarkers);
map.on('movestart', (e) => { if (e.originalEvent) $('#hint').hidden = true; });
map.on('click', (e) => {
  if (!e.originalEvent.target.closest('.mk, .pop') && (S.sel || S.pop)) set({ sel: null, pop: null });
});

function single(s, x, y, on, labels) {
  const c = s.c;
  return {
    key: (on ? 'on:' : 's:') + c.id + ':' + s.i, x, y, z: on ? 8 : s.hq ? 4 : 2, op: S.sel && !on ? 0.4 : 1,
    cls: 'mk' + (s.hq ? '' : ' st') + (on ? ' on' : '') + (labels ? ' lb' : ''), act: 'sel', id: c.id, i: s.i,
    aria: `${c.name}, ${s.city}${s.hq ? ', headquarters' : ''}`,
    html: tile(c, s.hq ? 34 : 26) + `<span class="lbl">${esc(s.hq ? c.name : c.name + ' · ' + s.city.split(',')[0])}</span>`,
  };
}

function drawMarkers() {
  const { clientWidth: w, clientHeight: h } = map.getContainer();
  const sel = S.sel && BY[S.sel];
  const pts = [];
  for (const c of CO) {
    if (c === sel || !passes(c)) continue;
    for (const s of c.sites) {
      if (!siteOk(s)) continue;
      const p = map.project([s.lon, s.lat]);
      if (p.x > -60 && p.x < w + 60 && p.y > -60 && p.y < h + 60) pts.push({ s, c, x: p.x, y: p.y });
    }
  }
  pts.sort((a, b) => (!!b.s.hq - !!a.s.hq) || (SIZE_RANK[b.c.size] - SIZE_RANK[a.c.size]));
  // ponytail: greedy O(n^2) grouping in screen space; fine for a few thousand sites, supercluster past that
  const groups = [];
  for (const p of pts) {
    const g = groups.find((g) => Math.abs(g.x - p.x) < CR && Math.abs(g.y - p.y) < CR);
    if (g) g.items.push(p); else groups.push({ x: p.x, y: p.y, items: [p] });
  }
  const labels = map.getZoom() >= 7;
  const want = groups.map((g) => {
    const p = g.items[0];
    if (g.items.length === 1) return single(p.s, p.x, p.y, false, labels);
    const names = [...new Set(g.items.map((i) => i.c.name))];
    return {
      key: 'g:' + p.c.id + ':' + p.s.i + ':' + g.items.length, x: g.x, y: g.y, z: 3, op: S.sel ? 0.4 : 1, cls: 'mk', act: 'grp', g,
      aria: `${g.items.length} locations: ${names.join(', ')}. Zoom in`,
      html: `<span class="stack">${tile(p.c, 34)}<span class="badge">${g.items.length}</span></span><span class="lbl">${esc(names.slice(0, 2).join(', ') + (names.length > 2 ? ` +${names.length - 2} more` : ''))}</span>`,
    };
  });
  if (sel) for (const s of sel.sites) { const p = map.project([s.lon, s.lat]); want.push(single(s, p.x, p.y, true, true)); }
  if (S.pop) {
    const p = map.project(S.pop.at);
    want.push({
      key: 'pop:' + S.pop.sites.map((s) => s.c.id + s.i).join(), x: p.x, y: p.y, z: 40, op: 1, cls: 'pop', tag: 'div', shift: ' translate(-50%, 30px)',
      html: `<p>${S.pop.sites.length} locations here</p>` + S.pop.sites.map((s) => `<button class="row hv" data-act="sel" data-id="${esc(s.c.id)}">${tile(s.c, 28)}<span><strong>${esc(s.c.name)}</strong><small>${esc(s.city)}${s.hq ? ' · HQ' : ''}</small></span></button>`).join(''),
    });
  }

  const seen = new Set();
  for (const m of want) {
    let el = pool.get(m.key);
    if (!el) {
      el = document.createElement(m.tag || 'button');
      el.innerHTML = m.html;
      if (m.tag) for (const ev of ['mousedown', 'touchstart', 'wheel', 'dblclick']) el.addEventListener(ev, (e) => e.stopPropagation());
      layer.appendChild(el);
      pool.set(m.key, el);
    }
    seen.add(m.key);
    el.className = m.cls;
    if (m.act) { el.dataset.act = m.act; el.dataset.id = m.id || ''; el.dataset.i = m.i ?? ''; el.setAttribute('aria-label', m.aria); el._g = m.g; }
    el.style.transform = `translate(${m.x}px, ${m.y}px)${m.shift || ''}`;
    el.style.zIndex = m.z;
    el.style.opacity = m.op;
  }
  for (const [k, el] of pool) if (!seen.has(k)) { el.remove(); pool.delete(k); }
}

function updateArcs() {
  const src = map.getSource('arcs');
  if (!src) return;
  const sel = S.sel && BY[S.sel];
  const features = [];
  if (sel) {
    const a = sel.sites[0];
    for (const b of sel.sites.slice(1)) {
      // ponytail: quadratic curve in lon/lat, bowed north; fine at country scale
      const dx = b.lon - a.lon, dy = b.lat - a.lat, L = Math.hypot(dx, dy);
      if (L < 1e-4) continue;
      let nx = -dy / L, ny = dx / L;
      if (ny < 0) { nx = -nx; ny = -ny; }
      const cx = (a.lon + b.lon) / 2 + nx * L * 0.2, cy = (a.lat + b.lat) / 2 + ny * L * 0.2;
      const coords = [];
      for (let t = 0; t <= 1.0001; t += 1 / 32) coords.push([(1 - t) ** 2 * a.lon + 2 * (1 - t) * t * cx + t * t * b.lon, (1 - t) ** 2 * a.lat + 2 * (1 - t) * t * cy + t * t * b.lat]);
      features.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: coords } });
    }
  }
  src.setData({ type: 'FeatureCollection', features });
}

const sidePad = () => (innerWidth > 760 ? { top: 90, bottom: 90, left: 60, right: 420 } : 40);
function boundsOf(sites) {
  const b = new maplibregl.LngLatBounds();
  for (const s of sites) b.extend([s.lon, s.lat]);
  return b;
}

// ---------- actions ----------
function set(patch) {
  const selChanged = 'sel' in patch && patch.sel !== S.sel;
  Object.assign(S, patch);
  $('#hint').hidden = true;
  render();
  drawMarkers();
  if (selChanged) {
    updateArcs();
    history.replaceState(null, '', S.sel ? '#c=' + encodeURIComponent(S.sel) : location.pathname + location.search);
  }
}

function selectCo(id, fly) {
  set({ sel: id, pal: false, pop: null });
  if (!fly) return;
  const sites = BY[id].sites;
  if (sites.length === 1) map.flyTo({ center: [sites[0].lon, sites[0].lat], zoom: 10 });
  else map.fitBounds(boundsOf(sites), { padding: sidePad(), maxZoom: 10 });
}

// One click shows how the company's sites connect; a second click within 320 ms flies to the clicked site instead.
let lastClick = { id: null, t: 0 }, clickTimer;
function markerClick(id, i) {
  const now = performance.now();
  clearTimeout(clickTimer);
  if (lastClick.id === id && now - lastClick.t < 320) {
    lastClick = { id: null, t: 0 };
    set({ sel: id, pop: null });
    goTo(BY[id].sites[i]);
    return;
  }
  lastClick = { id, t: now };
  set({ sel: id, pop: null });
  clickTimer = setTimeout(() => showLinks(id), 320);
}
function showLinks(id) {
  const sites = BY[id].sites;
  if (sites.length > 1) map.fitBounds(boundsOf(sites), { padding: sidePad(), maxZoom: 10 });
}
const goTo = (s) => map.flyTo({ center: [s.lon, s.lat], zoom: 14 });
// the map zooms on double-click by itself; keep that off when the double-click lands on a logo
window.addEventListener('dblclick', (e) => { if (e.target.closest?.('.mk, .pop')) e.stopPropagation(); }, true);
const mapsUrl = (c, s) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.name + ', ' + s.city)}`;

const saveFold = () => localStorage.setItem('fold', JSON.stringify([...S.fold]));
function toggleF(key, v) {
  const cur = S.f[key];
  set({ f: { ...S.f, [key]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] }, pop: null });
}

function toggleCmp(id) {
  let c = S.cmp.slice();
  if (c.includes(id)) c = c.filter((x) => x !== id);
  else if (c.length < 2) c.push(id);
  else c[1] = id;
  set({ cmp: c });
}

function groupPick(g) {
  const z = map.getZoom();
  const xs = g.items.map((i) => i.x), ys = g.items.map((i) => i.y);
  const spread = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  // sites still touching at full zoom (same building, same campus) open a list instead
  if (spread * 2 ** (MAX_Z - z) < CR || z >= MAX_Z - 0.5) {
    const lon = g.items.reduce((n, i) => n + i.s.lon, 0) / g.items.length, lat = g.items.reduce((n, i) => n + i.s.lat, 0) / g.items.length;
    set({ pop: { at: [lon, lat], sites: g.items.map((i) => i.s) } });
    return;
  }
  set({ pop: null });
  map.fitBounds(boundsOf(g.items.map((i) => i.s)), { padding: Math.min(140, innerWidth / 5), maxZoom: MAX_Z });
}

function openPal() {
  set({ pal: true, q: '', act: 0 });
  const q = $('#q');
  q.value = '';
  q.focus();
}
function closePal() { set({ pal: false }); }

function palItems() {
  const q = S.q.trim().toLowerCase();
  if (!q) {
    return [
      ...CO.slice().sort((a, b) => b.founded - a.founded).slice(0, 5).map((c) => ({ type: 'co', c })),
      ...['Lunar surface', 'VLEO', 'Startup'].map((l) => FACETS.find((x) => x.label === l)).filter(Boolean).map((x) => ({ type: 'facet', x })),
    ];
  }
  const ws = words(q);
  const score = (c) => (c.name.toLowerCase().startsWith(q) ? 0 : c.name.toLowerCase().includes(q) ? 1 : 2);
  const hits = CO.filter((c) => matches(c, q)).sort((a, b) => score(a) - score(b));
  const exact = (x) => x.label.toLowerCase() === q || (x.key === 'states' && ABBR[x.label].toLowerCase() === q);
  const facets = FACETS.filter((x) => x.n && ws.every((w) => x.hay.some((h) => h.startsWith(w)))).sort((a, b) => exact(b) - exact(a)).slice(0, 4).map((x) => ({ type: 'facet', x }));
  const cos = hits.slice(0, 8).map((c) => ({ type: 'co', c }));
  const all = hits.length > 1 ? [{ type: 'all', q: S.q.trim(), n: hits.length }] : [];
  // A query that names a filter exactly (GEO, Texas, upstream) puts that filter first.
  return facets.length && exact(facets[0].x) ? [...facets, ...all, ...cos] : [...all, ...cos, ...facets];
}
function runItem(it) {
  if (it.type === 'co') selectCo(it.c.id, true);
  else if (it.type === 'all') { set({ text: it.q, pal: false, sel: null }); map.fitBounds(US, { padding: 40 }); }
  else { const cur = S.f[it.x.key]; set({ f: { ...S.f, [it.x.key]: cur.includes(it.x.label) ? cur : [...cur, it.x.label] }, pal: false }); }
}

// ---------- rendering ----------
function render() {
  const active = CO.filter(passes);
  const nF = FIELDS.reduce((n, g) => n + S.f[g.key].length, 0) + (S.text ? 1 : 0);
  const sites = active.reduce((n, c) => n + c.sites.filter(siteOk).length, 0);
  $('#count').textContent = (active.length === CO.length ? `${CO.length} organizations` : `${active.length} of ${CO.length} organizations`) + ` · ${sites} locations`;
  $('#nF').hidden = !nF;
  $('#nF').textContent = nF;
  $('#filtersBtn').setAttribute('aria-expanded', S.showF);

  const chips = FIELDS.flatMap((g) => S.f[g.key].map((v) => `<button class="chip on" data-act="f" data-k="${g.key}" data-v="${esc(v)}" aria-label="Remove filter ${esc(v)}">${esc(v)} ${ICON.x}</button>`));
  $('#chips').hidden = !nF || S.showF;
  if (S.text) chips.unshift(`<button class="chip on" data-act="clearText" aria-label="Remove search ${esc(S.text)}">“${esc(S.text)}” ${ICON.x}</button>`);
  $('#chips').innerHTML = chips.join('') + '<button class="link" data-act="clearF">Clear all</button>';

  $('#filters').hidden = !S.showF;
  if (S.showF) {
    $('#filters').innerHTML = `<div class="phead"><h2>Filters</h2><button class="link" data-act="foldAll">${S.fold.size === FIELDS.length ? 'Expand all' : 'Collapse all'}</button><button class="link" data-act="clearF">Clear</button><button class="x hv" data-act="filters" aria-label="Close filters">${ICON.x}</button></div>` +
      (S.text ? `<div class="group"><div class="opts"><button class="chip on" data-act="clearText">“${esc(S.text)}” ${ICON.x}</button></div></div>` : '') +
      FIELDS.map((g) => {
        const shut = S.fold.has(g.key), n = S.f[g.key].length;
        return `<div class="group${shut ? ' shut' : ''}"><button class="glabel" data-act="fold" data-k="${g.key}" aria-expanded="${!shut}"><span>${ICON.chev}${esc(g.label)}${n ? ` <i class="gn">${n}</i>` : ''}</span><span>${esc(g.hint || '')}</span></button>${shut ? '' : '<div class="opts">' +
        g.options.map((o) => {
          const on = S.f[g.key].includes(o), n = FACETS.find((x) => x.key === g.key && x.label === o).n;
          return `<button class="chip${on ? ' on' : ''}" data-act="f" data-k="${g.key}" data-v="${esc(o)}" aria-pressed="${on}">${esc(o)}<small>${n}</small></button>`;
        }).join('') + '</div>'}</div>`;
      }).join('');
  }

  const sel = S.sel && BY[S.sel];
  $('#card').hidden = !sel;
  if (sel) {
    const other = S.cmp.find((id) => id !== sel.id);
    const cmpLabel = S.cmp.includes(sel.id) ? 'Remove from compare' : other ? `Compare with ${BY[other].name}` : 'Add to compare';
    const facts = [...(sel.type === 'Company' ? [['Size', SIZE_TXT[sel.size]], ['Revenue (est.)', sel.revenue], ['Stage', sel.stage]] : [['Type', sel.type], ['Size', SIZE_TXT[sel.size]]]), ['Role', sel.roles.join(', ')], ['Where they fly', sel.orbits.join(', ') || 'Not orbit-specific'], ['Mission', sel.missions.join(', ')]];
    $('#card').setAttribute('aria-label', sel.name);
    $('#card').innerHTML = `<div class="card">
      <div class="chead">${tile(sel, 52)}<div><h2>${esc(sel.name)}</h2><div class="sub">${esc(sel.sites[0].city)} · ${yearsTxt(sel)}</div></div><button class="x hv" data-act="closeSel" aria-label="Close details" style="align-self:flex-start">${ICON.x}</button></div>
      <div class="desc">${esc(sel.description)}</div>
      <div class="quick"><button class="qbtn" data-act="goto">${ICON.zoom}Go to company</button>${sel.sites.length > 1 ? `<button class="qbtn" data-act="links">${ICON.links}All ${sel.sites.length} sites</button>` : ''}</div>
      <div class="tags">${sel.markets.map((m) => `<span>${esc(m)}</span>`).join('')}</div>
      <dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <div class="stitle">${sel.sites.length === 1 ? 'Location' : sel.sites.length + ' locations'}</div>
      ${sel.sites.map((s, i) => `<div class="siterow"><button class="site hv" data-act="site" data-i="${i}" aria-label="Zoom to ${esc(s.city)}">${ICON.pin}<span>${esc(s.city)}</span><b>${s.hq ? 'HQ' : ''}</b></button><a class="gmaps hv" href="${esc(mapsUrl(sel, s))}" target="_blank" rel="noopener" aria-label="Open ${esc(sel.name)}, ${esc(s.city)} in Google Maps">${ICON.map}Maps</a></div>`).join('')}
      <div class="actions"><a class="cta" href="${esc(sel.website)}" target="_blank" rel="noopener">Website ${ICON.ext}</a><a class="cta primary" href="${esc(sel.careers)}" target="_blank" rel="noopener">Careers ${ICON.ext}</a></div>
      <button class="cmpbtn" data-act="cmp" data-id="${esc(sel.id)}">${ICON.cmp}${esc(cmpLabel)}</button></div>`;
  }

  const [a, b] = S.cmp.map((id) => BY[id]);
  $('#tray').hidden = !a || S.cmpOpen;
  if (a) {
    $('#tray').innerHTML = `${tile(a, 30)}<strong>${esc(a.name)}</strong><span class="vs">vs</span>` +
      (b ? `${tile(b, 30)}<strong>${esc(b.name)}</strong>` : '<span class="wait">pick another company</span>') +
      `<button class="go" data-act="openCmp" ${b ? '' : 'disabled'}>Compare</button><button class="x hv" data-act="clearCmp" aria-label="Clear compare">${ICON.x}</button>`;
  }
  $('#compare').hidden = !(S.cmpOpen && b);
  if (S.cmpOpen && b) {
    const rows = [['Type', (c) => c.type], ['Founded', (c) => String(c.founded)], ['Years active', (c) => String(c.years)], ['Headquarters', (c) => c.sites[0].city], ['Locations', (c) => String(c.sites.length)], ['Size', (c) => SIZE_TXT[c.size]], ['Revenue (est.)', (c) => c.revenue], ['Stage', (c) => c.stage], ['Role', (c) => c.roles.join(', ')], ['Market', (c) => c.markets.join(', ')], ['Where they fly', (c) => c.orbits.join(', ') || 'Not orbit-specific'], ['Mission', (c) => c.missions.join(', ')], ['Industry', (c) => c.industry.join(', ')]];
    const who = (c) => `<div class="who">${tile(c, 56)}<div><strong>${esc(c.name)}</strong><div class="sub">${esc(c.sites[0].city)} · ${yearsTxt(c)}</div></div></div>`;
    const links = (c) => `<div class="links"><a class="cta" href="${esc(c.website)}" target="_blank" rel="noopener">Website</a><a class="cta primary" href="${esc(c.careers)}" target="_blank" rel="noopener">Careers</a></div>`;
    $('#compare').innerHTML = `<div class="dialog cmp" role="dialog" aria-modal="true" aria-label="Compare companies" data-act="noop">
      <button class="x hv" data-act="closeCmp" aria-label="Close compare">${ICON.x}</button>
      <div class="three">${who(a)}<div class="vsmid">vs</div>${who(b)}</div>
      <div style="margin-top:22px">${rows.map(([k, fn]) => { const va = fn(a), vb = fn(b), cls = va === vb ? ' class="same"' : ''; return `<div class="three crow"><div${cls}>${esc(va)}</div><div class="k">${k}</div><div${cls}>${esc(vb)}</div></div>`; }).join('')}</div>
      <div class="three" style="margin-top:16px">${links(a)}<div></div>${links(b)}</div></div>`;
  }

  $('#palette').hidden = !S.pal;
  if (S.pal) renderPal();
}

function renderPal() {
  const items = palItems(), q = S.q.trim();
  let last = null;
  $('#palList').innerHTML = items.length ? items.map((it, i) => {
    let head = '';
    if (it.type !== last && it.type !== 'all') { last = it.type; head = `<div class="phd">${it.type === 'co' ? (q ? 'Organizations' : 'Newest') : (q ? 'Filters' : 'Try a filter')}</div>`; }
    const act = i === S.act ? ' act' : '';
    if (it.type === 'all') return `<button class="row${act}" role="option" aria-selected="${!!act}" data-act="pi" data-i="${i}"><span class="ficon">${ICON.map}</span><span><strong>Show all ${it.n} matches on the map</strong><small>Filter by “${esc(it.q)}”</small></span></button>`;
    return head + (it.type === 'co'
      ? `<button class="row${act}" role="option" aria-selected="${!!act}" data-act="pi" data-i="${i}">${tile(it.c, 32)}<span><strong>${esc(it.c.name)}</strong><small>${esc(it.c.sites[0].city)} · ${esc(it.c.markets.slice(0, 2).join(', '))}</small></span></button>`
      : `<button class="row${act}" role="option" aria-selected="${!!act}" data-act="pi" data-i="${i}"><span class="ficon">${ICON.filter}</span><span><strong>${esc(it.x.label)}</strong><small>Filter · ${esc(it.x.group)}</small></span></button>`);
  }).join('') : '<div class="empty">No matches. Try a state, a city, or a word like lunar, GEO or robotics.</div>';
  $('#palList .act')?.scrollIntoView({ block: 'nearest' });
}

// ---------- input ----------
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const d = el.dataset;
  switch (d.act) {
    case 'pal': openPal(); break;
    case 'closePal': closePal(); break;
    case 'pi': runItem(palItems()[+d.i]); break;
    case 'filters': set({ showF: !S.showF }); break;
    case 'clearF': set({ f: emptyF(), text: '' }); break;
    case 'clearText': set({ text: '' }); break;
    case 'fold': S.fold.has(d.k) ? S.fold.delete(d.k) : S.fold.add(d.k); saveFold(); render(); break;
    case 'foldAll': S.fold = new Set(S.fold.size === FIELDS.length ? [] : FIELDS.map((g) => g.key)); saveFold(); render(); break;
    case 'f': toggleF(d.k, d.v); break;
    case 'sel': if (el.classList.contains('mk')) markerClick(d.id, +d.i || 0); else selectCo(d.id, false); break;
    case 'goto': goTo(BY[S.sel].sites[0]); break;
    case 'links': showLinks(S.sel); break;
    case 'theme': toggleTheme(); break;
    case 'grp': groupPick(el._g); break;
    case 'closeSel': set({ sel: null }); break;
    case 'site': goTo(BY[S.sel].sites[+d.i]); break;
    case 'cmp': toggleCmp(d.id); break;
    case 'openCmp': set({ cmpOpen: true }); break;
    case 'closeCmp': set({ cmpOpen: false }); break;
    case 'clearCmp': set({ cmp: [], cmpOpen: false }); break;
    case 'zin': map.zoomIn(); break;
    case 'zout': map.zoomOut(); break;
    case 'fit': map.fitBounds(US, { padding: 40 }); break;
  }
});
$('#q').addEventListener('input', (e) => { S.q = e.target.value; S.act = 0; renderPal(); });
$('#palList').addEventListener('mousemove', (e) => {
  const i = +(e.target.closest('[data-i]')?.dataset.i ?? -1);
  if (i >= 0 && i !== S.act) { S.act = i; renderPal(); }
});
document.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase(), mod = e.metaKey || e.ctrlKey;
  if (mod && (k === 'k' || k === 'f')) { e.preventDefault(); openPal(); return; }
  if (S.pal) {
    const items = palItems();
    if (k === 'escape') closePal();
    else if (k === 'arrowdown' || k === 'arrowup') { e.preventDefault(); S.act = Math.max(0, Math.min(items.length - 1, S.act + (k === 'arrowdown' ? 1 : -1))); renderPal(); }
    else if (k === 'enter' && items[S.act]) { e.preventDefault(); runItem(items[S.act]); }
    return;
  }
  if (k === 'escape') {
    if (S.cmpOpen) set({ cmpOpen: false });
    else if (S.pop) set({ pop: null });
    else if (S.showF) set({ showF: false });
    else if (S.sel) set({ sel: null });
    return;
  }
  if (e.target.matches('input, textarea')) return;
  if (k === '/') { e.preventDefault(); openPal(); }
});

$('#kbd').textContent = IS_MAC ? '⌘K' : 'Ctrl K';
$('#fix').href = REPO + '/blob/main/data/companies.json';
render();
drawMarkers();
