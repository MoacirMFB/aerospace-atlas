// Aerospace Atlas: map, filters, search and compare. No build step; data lives in data/*.json.
const REPO = 'https://github.com/MoacirMFB/aerospace-atlas';
const STYLE = 'https://tiles.openfreemap.org/styles/dark';
const US = [[-125, 24], [-66.5, 49.5]];
const MAX_Z = 16, CR = 40; // CR: logos closer than this many pixels share one group
const TINT = ['#1D4ED8', '#B91C1C', '#047857', '#6D28D9', '#B45309', '#0E7490', '#BE185D', '#334155'];
const SIZE_TXT = { Small: 'Small, under 200 staff', Medium: 'Medium, 200 to 2,000', Large: 'Large, 2,000+ staff' };
const SIZE_RANK = { Small: 1, Medium: 2, Large: 3 };
const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const vals = (c, key) => (Array.isArray(c[key]) ? c[key] : [c[key]]);
const ICON = {
  x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  ext: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>',
  pin: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8C9AB8" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.2"/></svg>',
  cmp: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="7" height="14" rx="1.5"/><rect x="14" y="5" width="7" height="14" rx="1.5"/></svg>',
  filter: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
};

// ---------- data ----------
const [FIELDS, CO] = await Promise.all(['data/fields.json', 'data/companies.json'].map((u) => fetch(u).then((r) => r.json())));
CO.forEach((c, i) => {
  c.color = TINT[i % TINT.length];
  c.host = new URL(c.website).hostname.replace(/^www\./, '');
  c.sites.sort((a, b) => (b.hq ? 1 : 0) - (a.hq ? 1 : 0));
  c.sites.forEach((s, j) => { s.c = c; s.i = j; });
  c.hay = [c.name, c.description, c.host, ...FIELDS.flatMap((g) => vals(c, g.key)), ...c.sites.map((s) => s.city)].join(' ').toLowerCase();
});
const BY = Object.fromEntries(CO.map((c) => [c.id, c]));
const FACETS = FIELDS.flatMap((g) => g.options.map((o) => ({ key: g.key, group: g.label, label: o, n: CO.filter((c) => vals(c, g.key).includes(o)).length })));
const emptyF = () => Object.fromEntries(FIELDS.map((g) => [g.key, []]));

const S = { f: emptyF(), sel: null, cmp: [], cmpOpen: false, pal: false, q: '', act: 0, showF: false, pop: null };
const passes = (c) => FIELDS.every((g) => !S.f[g.key].length || S.f[g.key].some((v) => vals(c, g.key).includes(v)));

// ---------- logos: the company's own icon, falling back to its initials ----------
// ponytail: favicon service at view time; drop files in logos/ and set "logo" for crisp ones
const badLogo = new Set();
const logoSrc = (c) => c.logo || `https://www.google.com/s2/favicons?domain=${encodeURIComponent(c.host)}&sz=128`;
function tile(c, px) {
  const fs = Math.round(px * (c.short.length > 2 ? 0.3 : 0.38));
  const img = badLogo.has(c.id) ? '' : `<img src="${esc(logoSrc(c))}" alt="" data-co="${esc(c.id)}" referrerpolicy="no-referrer">`;
  return `<span class="tile" style="width:${px}px;height:${px}px;color:${c.color};font-size:${fs}px">${esc(c.short)}${img}</span>`;
}
const dropLogo = (img) => { badLogo.add(img.dataset.co); img.remove(); };
document.addEventListener('error', (e) => { if (e.target.dataset?.co) dropLogo(e.target); }, true);
// ponytail: under 32px means no real icon (generic globe); a size check beats a logo database for now
document.addEventListener('load', (e) => { if (e.target.dataset?.co && e.target.naturalWidth < 32) dropLogo(e.target); }, true);

// ---------- map ----------
const map = new maplibregl.Map({
  container: 'map', style: STYLE, bounds: US, fitBoundsOptions: { padding: 40 },
  maxZoom: MAX_Z, dragRotate: false, pitchWithRotate: false, attributionControl: { compact: true },
});
map.touchZoomRotate.disableRotation();
const layer = document.createElement('div');
layer.className = 'markers';
map.getCanvasContainer().appendChild(layer);
const pool = new Map();

// The free dark style is near-black; repaint it navy so land, water and borders read apart.
function recolor() {
  for (const l of map.getStyle().layers) {
    const set = (k, v) => map.setPaintProperty(l.id, k, v);
    if (l.id === 'background') set('background-color', '#101A31');
    else if (l.id === 'water') set('fill-color', '#060A14');
    else if (l.id === 'waterway') set('line-color', '#0A1226');
    else if (l.type === 'fill' && /^(landcover|landuse|park)/.test(l.id)) set('fill-color', '#122039');
    else if (l.id === 'building') { set('fill-color', '#16233F'); set('fill-outline-color', '#1D2C4D'); }
    else if (l.id === 'boundary_state') set('line-color', '#2F4372');
    else if (l.id.startsWith('boundary_country')) set('line-color', '#46609A');
    else if (l.type === 'line' && /^(highway|railway|road|aeroway)/.test(l.id)) set('line-color', '#1C2A4A');
    else if (l.type === 'symbol' && l.paint && 'text-color' in l.paint) { set('text-color', '#7A8AAE'); set('text-halo-color', 'rgba(6,10,20,.8)'); }
  }
}

map.on('load', () => {
  recolor();
  map.addSource('arcs', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'arcs', type: 'line', source: 'arcs', paint: { 'line-color': '#6EA8FF', 'line-width': 1.5, 'line-dasharray': [3, 3], 'line-opacity': 0.85 } });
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
    cls: 'mk' + (on ? ' on' : '') + (labels ? ' lb' : ''), act: 'sel', id: c.id,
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
    if (m.act) { el.dataset.act = m.act; el.dataset.id = m.id || ''; el.setAttribute('aria-label', m.aria); el._g = m.g; }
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
  const score = (c) => (c.name.toLowerCase().startsWith(q) ? 0 : c.name.toLowerCase().includes(q) ? 1 : 2);
  return [
    ...CO.filter((c) => c.hay.includes(q)).sort((a, b) => score(a) - score(b)).slice(0, 6).map((c) => ({ type: 'co', c })),
    ...FACETS.filter((x) => x.label.toLowerCase().includes(q)).slice(0, 3).map((x) => ({ type: 'facet', x })),
  ];
}
function runItem(it) {
  if (it.type === 'co') selectCo(it.c.id, true);
  else { const cur = S.f[it.x.key]; set({ f: { ...S.f, [it.x.key]: cur.includes(it.x.label) ? cur : [...cur, it.x.label] }, pal: false }); }
}

// ---------- rendering ----------
function render() {
  const active = CO.filter(passes);
  const nF = FIELDS.reduce((n, g) => n + S.f[g.key].length, 0);
  const sites = active.reduce((n, c) => n + c.sites.length, 0);
  $('#count').textContent = (active.length === CO.length ? `${CO.length} companies` : `${active.length} of ${CO.length} companies`) + ` · ${sites} locations`;
  $('#nF').hidden = !nF;
  $('#nF').textContent = nF;
  $('#filtersBtn').setAttribute('aria-expanded', S.showF);

  const chips = FIELDS.flatMap((g) => S.f[g.key].map((v) => `<button class="chip on" data-act="f" data-k="${g.key}" data-v="${esc(v)}" aria-label="Remove filter ${esc(v)}">${esc(v)} ${ICON.x}</button>`));
  $('#chips').hidden = !nF || S.showF;
  $('#chips').innerHTML = chips.join('') + '<button class="link" data-act="clearF">Clear all</button>';

  $('#filters').hidden = !S.showF;
  if (S.showF) {
    $('#filters').innerHTML = `<div class="phead"><h2>Filters</h2><button class="link" data-act="clearF">Clear</button><button class="x hv" data-act="filters" aria-label="Close filters">${ICON.x}</button></div>` +
      FIELDS.map((g) => `<div class="group"><div class="glabel"><span>${esc(g.label)}</span><span>${esc(g.hint || '')}</span></div><div class="opts">` +
        g.options.map((o) => {
          const on = S.f[g.key].includes(o), n = FACETS.find((x) => x.key === g.key && x.label === o).n;
          return `<button class="chip${on ? ' on' : ''}" data-act="f" data-k="${g.key}" data-v="${esc(o)}" aria-pressed="${on}">${esc(o)}<small>${n}</small></button>`;
        }).join('') + '</div></div>').join('');
  }

  const sel = S.sel && BY[S.sel];
  $('#card').hidden = !sel;
  if (sel) {
    const other = S.cmp.find((id) => id !== sel.id);
    const cmpLabel = S.cmp.includes(sel.id) ? 'Remove from compare' : other ? `Compare with ${BY[other].name}` : 'Add to compare';
    const facts = [['Size', SIZE_TXT[sel.size]], ['Revenue (est.)', sel.revenue], ['Stage', sel.stage], ['Role', sel.roles.join(', ')], ['Where they fly', sel.orbits.join(', ') || 'Not orbit-specific'], ['Mission', sel.missions.join(', ')]];
    $('#card').setAttribute('aria-label', sel.name);
    $('#card').innerHTML = `<div class="card">
      <div class="chead">${tile(sel, 52)}<div><h2>${esc(sel.name)}</h2><div class="sub">${esc(sel.sites[0].city)} · Founded ${sel.founded}</div></div><button class="x hv" data-act="closeSel" aria-label="Close details" style="align-self:flex-start">${ICON.x}</button></div>
      <div class="desc">${esc(sel.description)}</div>
      <div class="tags">${sel.markets.map((m) => `<span>${esc(m)}</span>`).join('')}</div>
      <dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <div class="stitle">${sel.sites.length === 1 ? 'Location' : sel.sites.length + ' locations'}</div>
      ${sel.sites.map((s, i) => `<button class="site hv" data-act="site" data-i="${i}">${ICON.pin}<span>${esc(s.city)}</span><b>${s.hq ? 'HQ' : ''}</b></button>`).join('')}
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
    const rows = [['Founded', (c) => String(c.founded)], ['Headquarters', (c) => c.sites[0].city], ['Locations', (c) => String(c.sites.length)], ['Size', (c) => SIZE_TXT[c.size]], ['Revenue (est.)', (c) => c.revenue], ['Stage', (c) => c.stage], ['Role', (c) => c.roles.join(', ')], ['Market', (c) => c.markets.join(', ')], ['Where they fly', (c) => c.orbits.join(', ') || 'Not orbit-specific'], ['Mission', (c) => c.missions.join(', ')], ['Industry', (c) => c.industry.join(', ')]];
    const who = (c) => `<div class="who">${tile(c, 56)}<div><strong>${esc(c.name)}</strong><div class="sub">${esc(c.sites[0].city)} · Founded ${c.founded}</div></div></div>`;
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
    if (it.type !== last) { last = it.type; head = `<div class="phd">${it.type === 'co' ? (q ? 'Companies' : 'Newest companies') : (q ? 'Filters' : 'Try a filter')}</div>`; }
    const act = i === S.act ? ' act' : '';
    return head + (it.type === 'co'
      ? `<button class="row${act}" role="option" aria-selected="${!!act}" data-act="pi" data-i="${i}">${tile(it.c, 32)}<span><strong>${esc(it.c.name)}</strong><small>${esc(it.c.sites[0].city)} · ${esc(it.c.markets.slice(0, 2).join(', '))}</small></span></button>`
      : `<button class="row${act}" role="option" aria-selected="${!!act}" data-act="pi" data-i="${i}"><span class="ficon">${ICON.filter}</span><span><strong>${esc(it.x.label)}</strong><small>Filter · ${esc(it.x.group)}</small></span></button>`);
  }).join('') : '<div class="empty">No matches. Try a city like Houston, or a word like lunar.</div>';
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
    case 'clearF': set({ f: emptyF() }); break;
    case 'f': toggleF(d.k, d.v); break;
    case 'sel': selectCo(d.id, false); break;
    case 'grp': groupPick(el._g); break;
    case 'closeSel': set({ sel: null }); break;
    case 'site': { const s = BY[S.sel].sites[+d.i]; map.flyTo({ center: [s.lon, s.lat], zoom: Math.max(map.getZoom(), 12) }); break; }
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
