// Aerospace Atlas: map, filters, search and compare. No build step; data lives in data/*.json.
const REPO = 'https://github.com/MoacirMFB/aerospace-atlas';
const SUBMIT = ''; // address of api/submit.mjs; while it is empty, the form opens a filled-in GitHub issue
const STYLE = 'https://tiles.openfreemap.org/styles/dark';
const HOME = innerWidth < 600 ? [[-125, 26], [36, 66]] : [[-125, -8], [146, 62]]; // California to Japan; a phone is too narrow, so California to Europe
const MAX_Z = 16, CR = 40, FAN_Z = 11; // CR: logos closer than this many pixels share one group
const TINT = ['#1D4ED8', '#B91C1C', '#047857', '#6D28D9', '#B45309', '#0E7490', '#BE185D', '#334155'];
const SIZE_TXT = { Small: 'Small, under 200 staff', Medium: 'Medium, 200 to 2,000', Large: 'Large, 2,000+ staff' };
const SIZE_RANK = { Small: 1, Medium: 2, Large: 3 };
// ponytail: companies found through federal awards may have no founding year; they skip the age filter
const yearsTxt = (c) => (c.founded ? `Founded ${c.founded} · ${c.years} ${c.years === 1 ? 'year' : 'years'}` : 'Founding year unknown');
const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const rank = (c) => SIZE_RANK[c.size] || 0;
const hqOf = (c, s) => s.hq && !/^(Ground station|Radar|Space analog)$/.test(c.type); // these are sites, with no headquarters
const vals = (c, key) => (Array.isArray(c[key]) ? c[key] : [c[key]]);
const ICON = {
  x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  ext: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>',
  pin: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.2"/></svg>',
  cmp: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="7" height="14" rx="1.5"/><rect x="14" y="5" width="7" height="14" rx="1.5"/></svg>',
  map: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/></svg>',
  zoom: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/></svg>',
  links: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="5" cy="17" r="2.5"/><circle cx="19" cy="7" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M7 15.5C10 9 13 7.5 16.6 7.4M7.4 17.6l8.1 1.2"/></svg>',
  back: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
  chev: '<svg class="chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  filter: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
};

const STATES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', PR: 'Puerto Rico', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };
const PROVINCES = { AB: 'Alberta', BC: 'British Columbia', MB: 'Manitoba', NB: 'New Brunswick', NL: 'Newfoundland and Labrador', NS: 'Nova Scotia', NT: 'Northwest Territories', NU: 'Nunavut', ON: 'Ontario', PE: 'Prince Edward Island', QC: 'Quebec', SK: 'Saskatchewan', YT: 'Yukon' };
const ABBR = Object.fromEntries(Object.entries({ ...STATES, ...PROVINCES }).map(([k, v]) => [v, k]));
// Extra words so a search finds a category by its everyday name (searching "robotics" finds in-space servicing).
const SYN = {
  Launch: 'rocket rockets launcher launch vehicle', Spacecraft: 'satellite satellites smallsat cubesat bus spacecraft', 'Earth observation': 'imagery remote sensing eo sar radar hyperspectral weather climate',
  Telecom: 'communications connectivity broadband satcom internet iot', 'Human spaceflight': 'astronaut crew space station habitat', 'In-space services': 'servicing refueling debris docking robotics robotic in-orbit manufacturing',
  'Propulsion & parts': 'engine engines thruster components supplier parts propulsion', 'Ground & software': 'software ground station data analytics ai cyber', Aviation: 'aircraft airplane plane drone drones uav uas evtol helicopter jet',
  Defense: 'military missile missiles weapons hypersonic national security', Advisory: 'consulting consultant research policy analysis',
  Airspace: 'atmosphere stratosphere', VLEO: 'very low earth orbit', LEO: 'low earth orbit', MEO: 'medium earth orbit gps navigation', GEO: 'geostationary geosynchronous',
  Cislunar: 'moon lunar orbit', 'Lunar surface': 'moon lunar lander rover', 'Deep space': 'mars asteroid planetary interplanetary', Suborbital: 'sounding rocket',
  Government: 'agency federal gov government military', Academia: 'university college school academic', 'Research lab': 'university lab laboratory research group academic', 'Ground station': 'ground stations earth station teleport antenna dish tracking downlink gateway ttc', Radar: 'radars space surveillance tracking debris ssa sda missile warning ionosphere', 'Space analog': 'space analogs analogue mars moon habitat simulation simulated analog astronaut mission isolation', 'Student & young professional': 'students youth young professionals yp club team society chapter rocketry fellowship', Nonprofit: 'non-profit association society foundation',
  'Prime contractor': 'prime contractor', 'Advisor / research': 'advisor consultant research lab',
};
const words = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9&+]+/).filter(Boolean);
// Every word of the query must start a word somewhere in the organization's text.
// ponytail: names and cities match as you type; other words of 3 letters or fewer must match whole, so GEO is not Georgia
const matches = (c, q) => { const ws = words(q); return ws.length > 0 && ws.every((w) => c.pre.some((h) => h.startsWith(w)) || c.hay.some((h) => (w.length > 3 ? h.startsWith(w) : h === w))); };

// ---------- data ----------
const [FIELDS, CO, PLACES] = await Promise.all(['data/fields.json', 'data/companies.json', 'data/places.json'].map((u) => fetch(u).then((r) => r.json())));
// A site's country, region and state or province all come from its city text: "Austin, TX", "Montreal, QC, Canada", "Munich, Germany".
// PARENT climbs one step: Ontario -> Canada -> North America, Germany -> Western Europe -> Europe, Japan -> East Asia -> Asia.
const PLACE_KEYS = ['regions', 'countries', 'states'];
const PARENT = Object.fromEntries([...Object.values(STATES).map((n) => [n, 'United States']), ...Object.values(PROVINCES).map((n) => [n, 'Canada']), ...Object.entries(PLACES).flatMap(([n, p]) => [[n, p.region === n ? '' : p.region], ...(/ Europe$/.test(p.region) ? [[p.region, 'Europe']] : / Asia$|^Caucasus$|^Middle East$/.test(p.region) ? [[p.region, 'Asia']] : /^(South America|Caribbean|Mexico & Central America)$/.test(p.region) ? [[p.region, 'Latin America']] : [])])]);
const climb = (n) => { const up = []; for (let x = n; x; x = PARENT[x]) up.push(x); return up; };
function locate(s) {
  const parts = s.city.split(', '), last = parts.at(-1);
  s.country = PLACES[last] ? last : 'United States';
  s.state = (PLACES[last] ? s.country === 'Canada' && PROVINCES[parts.at(-2)] : STATES[last]) || '';
  s.in = climb(s.state || s.country);
}
CO.forEach((c, i) => {
  c.color = TINT[i % TINT.length];
  c.years = c.founded ? new Date().getFullYear() - c.founded : null;
  c.age = c.years == null ? null : c.years < 5 ? 'Under 5' : c.years < 10 ? '5 to 10' : c.years < 25 ? '10 to 25' : c.years < 50 ? '25 to 50' : 'Over 50';
  c.host = new URL(c.website).hostname.replace(/^www\./, '');
  c.wiki = c.host.endsWith('wikipedia.org'); // no site of its own that opens: no Careers button, and initials, not Wikipedia's icon
  if (c.wiki) delete c.careers;
  c.sites.sort((a, b) => (b.hq ? 1 : 0) - (a.hq ? 1 : 0));
  c.sites.forEach((s, j) => { s.c = c; s.i = j; locate(s); });
  c.states = [...new Set(c.sites.map((s) => s.state).filter(Boolean))];
  c.countries = [...new Set(c.sites.map((s) => s.country))];
  c.regions = [...new Set(c.sites.flatMap((s) => s.in.filter((x) => x !== s.state && x !== s.country)))];
});
// Places are worked out from each site's city, so they need no field in the data.
const used = (key) => [...new Set(CO.flatMap((c) => c[key]))].sort((a, b) => a.localeCompare(b));
const REGIONS = ['North America', 'Europe', 'Western Europe', 'Northern Europe', 'Southern Europe', 'Central & Eastern Europe', 'Asia', 'East Asia', 'Southeast Asia', 'South Asia', 'Central Asia', 'Caucasus', 'Middle East', 'Africa', 'Latin America', 'Mexico & Central America', 'Caribbean', 'South America', 'Oceania'];
FIELDS.splice(1, 0,
  { key: 'regions', label: 'Region', hint: 'any location', options: [...REGIONS, ...used('regions').filter((r) => !REGIONS.includes(r))] },
  { key: 'countries', label: 'Country', hint: 'any location', options: used('countries') },
  { key: 'states', label: 'State or province', hint: 'US and Canada', options: used('states') });
const alias = (n) => [ABBR[n], PLACES[n]?.code, PLACES[n]?.alias].filter(Boolean).join(' ');
CO.forEach((c) => {
  const v = FIELDS.flatMap((g) => vals(c, g.key));
  c.pre = words([c.name, ...c.sites.map((s) => s.city)].join(' '));
  // The copy without apostrophes lets "damico" find D'Amico.
  c.hay = [...new Set(words([c.name, c.description, c.description.replace(/['’]/g, ''), c.host, ...v, ...v.map((x) => SYN[x] || ''), ...c.sites.map((s) => s.city), ...c.regions, ...c.countries.flatMap((x) => [x, PLACES[x].alias || '']), ...c.states.map((x) => ABBR[x])].join(' ')))];
});
const BY = Object.fromEntries(CO.map((c) => [c.id, c]));
// A lab, ground station, radar, space analog or foreign branch can name its university, operator or main company as "parent"; that card lists them.
const LABS = {};
for (const c of CO) if (c.parent) (LABS[c.parent] ??= []).push(c);
for (const l of Object.values(LABS)) l.sort((a, b) => a.name.localeCompare(b.name));
const FACETS = FIELDS.flatMap((g) => g.options.map((o) => ({ key: g.key, group: g.label, label: o, n: CO.filter((c) => vals(c, g.key).includes(o)).length, hay: words([o, SYN[o] || '', PLACE_KEYS.includes(g.key) ? alias(o) : ''].join(' ')) })));
const emptyF = () => Object.fromEntries(FIELDS.map((g) => [g.key, []]));

const S = { f: emptyF(), text: '', listShut: localStorage.getItem('listShut') === '1', lsort: localStorage.getItem('lsort') || 'az', lq: '', fold: new Set(JSON.parse(localStorage.getItem('fold') || '["states"]')), shade: localStorage.getItem('shade') || '', menu: false, sel: null, cmp: [], cmpOpen: false, pal: false, q: '', act: 0, showF: false, pop: null };
// Picked places add up (Canada + Texas), but a pick inside another narrows it (Europe + Germany shows Germany).
let picksOf = null, picks = new Set();
function placePicks() {
  if (picksOf !== S.f) {
    picksOf = S.f;
    const all = PLACE_KEYS.flatMap((k) => S.f[k]), outer = new Set(all.flatMap((n) => climb(n).slice(1)));
    picks = new Set(all.filter((n) => !outer.has(n)));
  }
  return picks;
}
// With a place picked, only the sites in it are drawn.
const siteOk = (s) => { const p = placePicks(); return !p.size || s.in.some((n) => p.has(n)); };
const passes = (c) => (!S.text || matches(c, S.text)) && c.sites.some(siteOk) && FIELDS.every((g) => PLACE_KEYS.includes(g.key) || !S.f[g.key].length || S.f[g.key].some((v) => vals(c, g.key).includes(v)));

// ---------- logos: the company's own icon, falling back to its initials ----------
// ponytail: favicon service at view time; drop files in logos/ and set "logo" for crisp ones
const badLogo = new Set(['advanced-instrumentation-and-technology-centre', 'aerodynamics-research-laboratory', 'aeroman', 'aeronautical-trades-institute-ima', 'aerospace-computational-engineering-group', 'aerospace-mechanics-research-center', 'aerospace-systems-research-institute-asri', 'aerospace-technology-center-cta-la-plata', 'aerothermodynamics-research-and-technology-laboratory', 'air-university', 'alexeenko-research-group', 'andover-earth-station', 'anu-institute-for-space', 'apecs-aerospace-propulsion-and-energy-conversion-systems', 'aquarius-reef-base', 'argentine-air-force', 'ascension-tracking-radar', 'astrogate-labs', 'atacama-large-millimeter-array-alma', 'atlas-space-radar', 'autonomous-vehicles-laboratory', 'ballistic-aero-optics-and-materials-bam-range', 'beale-early-warning-radar', 'bears', 'beehive-drones', 'birales', 'boeing-flight-autonomy-laboratory', 'brazilian-space-agency', 'broglio-space-center', 'buckeye-space-launch-initiative', 'burum-ground-station', 'calidus', 'cape-cod-early-warning-radar', 'cavalier-parcs-radar', 'center-for-space-techniques-cts', 'cereal-rotorcraft-engineering-and-aerodynamics-lab', 'cheia-space-radar', 'chill-ice', 'china-compound-eye', 'cidesi', 'citedef', 'clear-space-force-station-radars', 'clemens-research-group', 'cobra-dane', 'combustion-flow-and-plasma-interaction-laboratory', 'composites-manufacturing-laboratories', 'computational-aeroacoustics-laboratory', 'computational-energy-and-propulsion-laboratory', 'computational-laboratory-for-aerodynamics-and-aeroacoustics-research', 'computational-solid-mechanics-laboratory', 'computational-wave-mechanics-laboratory', 'concordia-station', 'corpac', 'creation-space', 'cuava', 'd-mars', 'deep-blue-aerospace', 'deep-space-advanced-radar-capability', 'delta-digital-engineering-laboratory-for-transformative-aerospace', 'desert-rats', 'eglin-an-fps-85-radar', 'electronic-systems-laboratory', 'ensenada-center-for-scientific-research-cicese', 'esa-optical-ground-station', 'espacio-lejano-station', 'etherealx', 'experimental-aerodynamics-laboratory', 'experimental-robotics-laboratory', 'extreme-environments-and-impact-laboratory', 'federal-civil-aviation-agency-of-mexico-afac', 'flight-dynamics-control-hybrid-systems-lab', 'flow-physics-and-aeroacoustics-laboratory', 'french-south-african-institute-of-technology-f-sati', 'gas-dynamics-laboratory-illinois', 'ge-aerospace-celma', 'geespace', 'geophysical-institute-of-peru', 'ghalam', 'ghana-satellite-earth-station', 'globus-radars', 'gmf-aeroasia', 'goldstone-deep-space-communications-complex', 'goldstone-solar-system-radar', 'graves', 'guidance-control-and-decision-systems-laboratory', 'gulich-institute', 'habitat-marte', 'hadees-c', 'hi-seas', 'high-contrast-imaging-laboratory', 'high-energy-laser-and-advanced-development-laboratory', 'high-strain-rate-mechanics-laboratory', 'hkust-aerial-robotics-group', 'holt-c-band-space-surveillance-radar', 'human-centered-robotics-group', 'hypersonic-and-rarefied-flow-laboratory', 'hypersonics-advanced-manufacturing-technology-center', 'hypervelocity-impact-testing-laboratory', 'ilaunch-trailblazer', 'imems-group', 'impact-science-laboratory', 'indian-deep-space-network', 'indian-space-association', 'indonesian-aerospace', 'infraero', 'institute-for-advanced-studies-ieav', 'institute-for-radio-astronomy-inras', 'intelligent-cyber-physical-systems-laboratory', 'intelligent-robotics-laboratory', 'international-centre-for-neuromorphic-systems', 'international-centre-for-radio-astronomy-research-icrar', 'inuvik-satellite-station-facility', 'ipn-aerospace-development-center', 'issus-aussaguel-station', 'itoh-laboratory-utokyo', 'jet-propulsion-laboratory-konkuk', 'jiamusi-deep-space-station', 'jicamarca-radio-observatory', 'john-j-harper-wind-tunnel', 'kairospace', 'klebanoff-saric-wind-tunnel', 'laboratory-for-information-and-control-systems', 'laser-and-optical-diagnostics-laboratory', 'laser-diagnostics-and-high-speed-combustion-laboratory', 'latin-american-and-caribbean-space-agency-alce', 'leo-synergistic-environment-simulation-facility', 'leshan-radar-station', 'longonot-earth-station', 'low-speed-experimental-aerodynamics-laboratory', 'lunar-lab-georgia-tech', 'lunar-palace-1', 'macdonald-research-group', 'mach-6-quiet-tunnel', 'madrid-deep-space-communications-complex', 'mars-base-1', 'matis-aerospace', 'measurement-robotics-and-diagnostic-ai-laboratory', 'mexican-air-force', 'mexican-space-agency-aem', 'mexicana-de-aviacion', 'millstone-hill-geospace-radar', 'model-based-embedded-and-robotics-systems-group', 'monsaraz-mars-analog-habitat', 'multi-object-tracking-radar', 'nakuja-project', 'national-civil-aviation-administration-of-argentina-anac', 'national-civil-aviation-agency-of-brazil-anac', 'national-commission-for-aerospace-research-and-development-conida', 'national-institute-for-space-research-inpe', 'national-institute-of-astrophysics-optics-and-electronics-inaoe', 'national-space-activities-commission-conae', 'neo-space-group', 'new-zealand-space-agency', 'nonlinear-computational-aeroelasticity-lab', 'nonlinear-estimation-and-autonomy-research-group', 'nonlinear-systems-laboratory-illinois', 'peruvian-air-force', 'pituffik-early-warning-radar', 'polytechnic-faculty-national-university-of-asuncion', 'pratt-whitney-canada-morocco', 'projeto-jupiter', 'propulsion-and-combustion-engineering-laboratory-pace', 'purdue-uas-research-and-test-facility', 'qujing-incoherent-scatter-radar', 'qut-centre-for-robotics', 'raaf-woomera-range-complex', 'raf-fylingdales', 'raisting-earth-station', 'raja-research-group', 'reacting-flow-diagnostic-group', 'reagan-test-site-radars', 'roaring-creek-station', 'robinson-research-institute', 's3tsr', 'safe-and-intelligent-autonomy-lab', 'safran-mexico', 'safran-morocco', 'santa-paula-teleport', 'sanya-incoherent-scatter-radar', 'sanyo-onoda-space-surveillance-radar', 'satellite-control-network', 'satellite-development-center-cds', 'scd-semiconductor-devices', 'seds-india', 'seds-italy', 'seds-philippines', 'seneam', 'setec-lab', 'sigma-gamma-tau', 'sintra-satellite-center', 'south-african-air-force', 'south-african-radio-astronomy-observatory-sarao', 'southbury-teleport', 'space-and-planetary-exploration-laboratory-spel', 'space-at-auckland', 'space-fence', 'space-instrumentation-laboratory-linx', 'space-mobility-and-robotics-laboratory', 'space-science-and-technology-centre', 'space-systems-laboratory-michigan', 'space-technology-and-industry-institute', 'spacelab-ufsc', 'spacesail', 'stanford-flight-simulator-laboratory', 'stanford-propulsion-space-exploration-laboratory-spase', 'structural-dynamics-and-aeroelasticity-research-laboratory', 'structure-mechanics-research-group', 'subic-bay-space-center', 'superdarn', 'svalbard-satellite-station', 'talibabad-satellite-ground-station', 'tanum-teleport', 'techops-mexico', 'teramoto-okamoto-laboratory', 'tnt-labs', 'troll-satellite-station', 'tromso-satellite-station', 'uct-spacelab', 'umw-aerospace', 'unisq-institute-for-space-defence-and-advanced-engineering', 'unmanned-aerial-vehicle-research-laboratory', 'unsw-canberra-space', 'usingen-ground-station', 'ut-aeroelasticity-lab', 'vrss-lab-value-through-reliability-safety-and-sustainability', 'warkworth-satellite-earth-station', 'wespace-technologies', 'xovian-aerospace', 'xtend', 'yu-research-group', 'zenith-aerospace', 'zimbabwe-national-geospatial-and-space-agency']), goodLogo = new Set(); // icons that are the web host's, or white on white
const logoSrc = (c) => c.logo || `https://www.google.com/s2/favicons?domain=${encodeURIComponent(c.host)}&sz=128`;
function tile(c, px) {
  const fs = Math.round(px * (c.short.length > 2 ? 0.3 : 0.38));
  const img = badLogo.has(c.id) || (c.wiki && !c.logo) ? '' : `<img src="${esc(logoSrc(c))}" alt="" data-co="${esc(c.id)}"${goodLogo.has(c.id) ? ' class="ok"' : ''} referrerpolicy="no-referrer">`;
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
  container: 'map', style: STYLE, bounds: HOME, fitBoundsOptions: { padding: 40 },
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
  dark: { land: '#17243F', water: '#03060D', waterway: '#0A1428', green: '#1A2A49', building: '#1E2D4E', buildingLine: '#2A3C63', state: '#5A74AA', country: '#8EA8DE', road: '#283C66', text: '#C6D1E6', halo: 'rgba(3,6,13,.92)', arc: '#9CC6FF', veil: '#03060D' },
  light: { land: '#F4F2ED', water: '#B3D0EC', waterway: '#B3D0EC', green: '#E2EADB', building: '#E5E1D9', buildingLine: '#D3CEC4', state: '#9AA6BC', country: '#5D6C88', road: '#FFFFFF', text: '#344058', halo: 'rgba(255,255,255,.95)', arc: '#1D5FD6', veil: '#F6F8FC' },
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
    else if (l.id.startsWith('arcs')) set('line-color', C.arc);
    else if (l.id === 'veil') set('background-color', C.veil);
    else if (l.id === 'states-line') set('line-color', C.text);
    else if (l.type === 'symbol' && l.paint && 'text-color' in l.paint) { set('text-color', C.text); set('text-halo-color', C.halo); set('text-halo-width', 1.2); }
  }
}
function toggleTheme() {
  const next = theme() === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem('theme', next);
  if (map.getLayer('arcs')) recolor();
  paintStates();
}

map.on('load', () => {
  map.addSource('arcs', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  // the veil fades the whole map behind the lines while an organization's connections show
  map.addLayer({ id: 'veil', type: 'background', paint: { 'background-opacity': 0 } });
  map.addLayer({ id: 'arcs-glow', type: 'line', source: 'arcs', paint: { 'line-width': 12, 'line-blur': 8, 'line-opacity': 0.55 } });
  map.addLayer({ id: 'arcs', type: 'line', source: 'arcs', layout: { 'line-cap': 'round' }, paint: { 'line-width': 3 } });
  recolor();
  const id = decodeURIComponent((location.hash.match(/^#c=(.+)$/) || [])[1] || '');
  if (BY[id]) selectCo(id, true);
});
map.on('move', drawMarkers);
map.on('resize', drawMarkers);
// A click on the map away from a logo closes what is open and filters by the state or country under it.
// A plain click picks just that place (again clears it); Cmd-click on a Mac, Ctrl-click elsewhere, adds or removes one.
let stateTimer;
map.on('click', (e) => {
  if (e.originalEvent.target.closest('.mk, .pop')) return;
  const add = e.originalEvent.metaKey || e.originalEvent.ctrlKey;
  const f = map.getLayer('states-fill') && map.queryRenderedFeatures(e.point, { layers: ['states-fill'] })[0];
  if (S.sel || S.pop) set({ sel: null, pop: null });
  clearTimeout(stateTimer);
  // wait out a double-click, which zooms instead
  if (f) stateTimer = setTimeout(() => pickPlace(f.properties.kind, f.properties.name, add), 260);
});
map.on('dblclick', () => clearTimeout(stateTimer));
const noPlaces = () => Object.fromEntries(PLACE_KEYS.map((k) => [k, []]));
function pickPlace(key, name, add) {
  const cur = S.f[key], only = cur.includes(name) && PLACE_KEYS.reduce((n, k) => n + S.f[k].length, 0) === 1;
  if (add) set({ f: { ...S.f, [key]: cur.includes(name) ? cur.filter((x) => x !== name) : [...cur, name] }, pop: null });
  else set({ f: { ...S.f, ...noPlaces(), ...(only ? {} : { [key]: [name] }) }, pop: null });
}
// Far-off states and islands (Alaska, Hawaii, Puerto Rico, Svalbard, the Azores, the Canaries) would shrink the view of their country, so they count only when picked.
const FAR = new Set(['Alaska', 'Hawaii', 'Puerto Rico']);
const isFar = (s) => FAR.has(s.state) || (s.in.includes('Europe') && (s.lat > 72 || (s.lon < -12 && s.lat < 45)));
function fitPlaces(maxZoom = 8) {
  const p = placePicks(), all = CO.filter(passes).flatMap((c) => c.sites.filter(siteOk));
  const near = all.filter((s) => !isFar(s) || p.has(s.state)), sites = near.length ? near : all;
  if (sites.length && (p.size || S.text)) map.fitBounds(boundsOf(sites), { padding: sidePad(), maxZoom });
  else map.fitBounds(HOME, { padding: 40 });
}

function single(s, x, y, on, labels) {
  const c = s.c;
  return {
    key: (on ? 'on:' : 's:') + c.id + ':' + s.i, x, y, z: on ? 8 : s.hq ? 4 : 2, op: on ? 1 : backOp(),
    cls: 'mk' + (s.hq ? '' : ' st') + (on ? ' on' : '') + (labels ? ' lb' : ''), act: 'sel', id: c.id, i: s.i,
    aria: `${c.name}, ${s.city}${hqOf(c, s) ? ', headquarters' : ''}`,
    html: tile(c, s.hq ? 34 : 26) + `<span class="lbl">${esc(s.hq ? c.name : c.name + ' · ' + s.city.split(',')[0])}</span>`,
  };
}

// how strongly the other logos show: faint behind connections, half behind a single site
const backOp = () => (!S.sel ? 1 : BY[S.sel].sites.length > 1 ? 0.13 : 0.4);

// the copy of a place nearest to the middle of the view, so markers stay when the map crosses the date line
const project = (lon, lat) => map.project([lon - 360 * Math.round((lon - map.getCenter().lng) / 360), lat]);
function drawMarkers() {
  const { clientWidth: w, clientHeight: h } = map.getContainer();
  const sel = S.sel && BY[S.sel];
  const pts = [];
  for (const c of CO) {
    if (c === sel || !passes(c)) continue;
    for (const s of c.sites) {
      if (!siteOk(s)) continue;
      const p = project(s.lon, s.lat);
      if (p.x > -60 && p.x < w + 60 && p.y > -60 && p.y < h + 60) pts.push({ s, c, x: p.x, y: p.y });
    }
  }
  pts.sort((a, b) => (!!b.s.hq - !!a.s.hq) || (rank(b.c) - rank(a.c)));
  // sites with no street address yet share their city's point; zoomed in, fan them out in a ring so each logo shows
  if (map.getZoom() >= FAN_Z) {
    const same = {};
    for (const p of pts) (same[p.s.lat + ',' + p.s.lon] ??= []).push(p);
    for (const ring of Object.values(same)) {
      if (ring.length < 2) continue;
      const r = Math.max(CR * 0.8, (ring.length * CR * 1.2) / (2 * Math.PI));
      ring.forEach((p, i) => { const a = (2 * Math.PI * i) / ring.length - Math.PI / 2; p.x += r * Math.cos(a); p.y += r * Math.sin(a); });
    }
  }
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
      key: 'g:' + p.c.id + ':' + p.s.i + ':' + g.items.length, x: g.x, y: g.y, z: 3, op: backOp(), cls: 'mk', act: 'grp', g,
      aria: `${g.items.length} locations: ${names.join(', ')}. Zoom in`,
      html: `<span class="stack">${tile(p.c, 34)}<span class="badge">${g.items.length}</span></span><span class="lbl">${esc(names.slice(0, 2).join(', ') + (names.length > 2 ? ` +${names.length - 2} more` : ''))}</span>`,
    };
  });
  if (sel) for (const s of sel.sites) { const p = project(s.lon, s.lat); want.push(single(s, p.x, p.y, true, true)); }
  if (S.pop) {
    const p = project(...S.pop.at);
    want.push({
      key: 'pop:' + S.pop.sites.map((s) => s.c.id + s.i).join(), x: p.x, y: p.y, z: 40, op: 1, cls: 'pop', tag: 'div', shift: ' translate(-50%, 30px)',
      html: `<p>${S.pop.sites.length} locations here</p>` + S.pop.sites.map((s) => `<button class="row hv" data-act="sel" data-id="${esc(s.c.id)}">${tile(s.c, 28)}<span><strong>${esc(s.c.name)}</strong><small>${esc(s.city)}${hqOf(s.c, s) ? ' · HQ' : ''}</small></span></button>`).join(''),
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
  map.setPaintProperty('veil', 'background-opacity', sel && sel.sites.length > 1 ? 0.72 : 0);
}

// ---------- state and country colors ----------
// US states: Census Bureau boundaries (us-atlas). Other countries: Natural Earth (world-atlas). Fetched once the map loads; clicks and colors both use them.
const SHAPES_URL = 'https://unpkg.com/us-atlas@3.0.1/states-10m.json';
const SHAPES_SRI = 'sha384-s0hsN5kwP4LMWbFcTPSZT8Ev6nktHrbEYdPQngLCYA33Qhjk2wtqH5yIEu06AXMY';
const WORLD_URL = 'https://unpkg.com/world-atlas@2.0.2/countries-50m.json';
const WORLD_SRI = 'sha384-Aw4s9pX1PTPntIYkZ/qV9IYiF5Gv8eTl6Dd/TT56zfO1Wwd+owFwYUuuXNUMrWkc';
const SHADES = [
  { k: 'orgs', label: 'Organizations', note: 'with a site there', title: 'Organizations' },
  { k: 'sites', label: 'Locations', note: 'every site counts', title: 'Locations' },
  { k: 'dense', label: 'Organizations per area', note: 'per 10,000 square miles', title: 'Organizations per 10,000 sq mi' },
  { k: 'markets', label: 'Market', title: 'Most common market' },
  { k: 'orbits', label: 'Where they fly', title: 'Where most of them fly' },
  { k: 'missions', label: 'Mission', title: 'Most common mission' },
  { k: 'type', label: 'Type', title: 'Most common type' },
];
const COUNTS = ['orgs', 'sites', 'dense'];
const RAMP = { dark: ['#3B2F6B', '#6E3E9E', '#B4518F', '#EE7D5B', '#FBD38D'], light: ['#F7CF8E', '#F1A262', '#E06C4E', '#B33F74', '#5B2A86'] };
const PICKED = { dark: 'rgba(125, 178, 255, .35)', light: 'rgba(29, 95, 214, .22)' };
const CAT = ['#4E79A7', '#F28E2B', '#E15759', '#76B7B2', '#59A14F', '#EDC948', '#B07AA1', '#FF9DA7', '#9C755F', '#BAB0AC', '#86BCB6'];
const mapReady = new Promise((r) => (map.loaded() ? r() : map.once('load', r)));
mapReady.then(() => loadShapes());
let shapes = null; // state or country name -> area in square miles, once loaded
const shadeMode = () => SHADES.find((m) => m.k === S.shade);

// TopoJSON stores shared borders once as delta-coded arcs; this rebuilds plain GeoJSON polygons.
const decode = (t, object, keep, west) => {
  const [sx, sy] = t.transform.scale, [tx, ty] = t.transform.translate;
  // the Aleutians cross 180°; shift them west so Alaska stays in one piece
  const arcs = t.arcs.map((a) => { let x = 0, y = 0; return a.map(([dx, dy]) => { const lon = (x += dx) * sx + tx; return [west && lon > 0 ? lon - 360 : lon, (y += dy) * sy + ty]; }); });
  // Fiji crosses 180° too: each point takes the copy nearest to the point before it
  const unroll = (r) => { let x = r[0][0]; return r.map(([lon, lat]) => [x = lon - 360 * Math.round((lon - x) / 360), lat]); };
  const ring = (r) => unroll(r.flatMap((i, j) => { const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; return j ? a.slice(1) : a; }));
  return t.objects[object].geometries.map((g) => ({ g, name: keep(g.properties.name) })).filter((x) => x.name).map(({ g, name }) => ({
    type: 'Feature', properties: { name, kind: object },
    geometry: { type: 'MultiPolygon', coordinates: (g.type === 'Polygon' ? [g.arcs] : g.arcs).map((p) => p.map(ring)) },
  }));
};
const WORLD_NAME = { 'Antigua and Barb.': 'Antigua and Barbuda', 'Cabo Verde': 'Cape Verde', 'Cayman Is.': 'Cayman Islands', 'Dem. Rep. Congo': 'DR Congo', 'Dominican Rep.': 'Dominican Republic', eSwatini: 'Eswatini', Congo: 'Republic of the Congo', 'S. Sudan': 'South Sudan', 'Turks and Caicos Is.': 'Turks and Caicos Islands', 'Marshall Is.': 'Marshall Islands', 'Fr. Polynesia': 'French Polynesia', 'Solomon Is.': 'Solomon Islands', 'Cook Is.': 'Cook Islands', 'Falkland Is.': 'Falkland Islands', 'Fr. S. Antarctic Lands': 'French Southern Territories', Turkey: 'Türkiye', 'Hong Kong': 'China', Macao: 'China', 'Br. Indian Ocean Ter.': 'British Indian Ocean Territory' };
const USED = new Set(CO.flatMap((c) => c.countries));
async function fetchShapes() {
  const [us, world] = await Promise.all([[SHAPES_URL, SHAPES_SRI], [WORLD_URL, WORLD_SRI]].map(async ([u, integrity]) => (await fetch(u, { integrity })).json()));
  const lands = decode(world, 'countries', (n) => { const x = WORLD_NAME[n] || n; return x !== 'United States' && USED.has(x) && x; });
  // France's shape carries its overseas departments; keep the part in Europe
  for (const f of lands) if (f.properties.name === 'France') f.geometry.coordinates = f.geometry.coordinates.filter((p) => p[0][0][0] > -10 && p[0][0][1] > 40 && p[0][0][0] < 15);
  return [...decode(us, 'states', (n) => ABBR[n] && n, true), ...lands];
}
const shapeOf = (s) => (shapes[s.state] ? s.state : s.country);
// Area on a sphere, in square miles (outer rings minus holes).
const RAD = Math.PI / 180, R_MI = 3958.76;
const ringArea = (r) => { let s = 0; for (let i = 1; i < r.length; i++) s += (r[i][0] - r[i - 1][0]) * RAD * (2 + Math.sin(r[i - 1][1] * RAD) + Math.sin(r[i][1] * RAD)); return Math.abs(s * R_MI * R_MI / 2); };
const polyArea = (p) => p.reduce((n, r, i) => n + (i ? -1 : 1) * ringArea(r), 0);

let loading = false;
async function loadShapes() {
  if (loading) return;
  loading = true;
  try {
    const feats = await fetchShapes();
    await mapReady;
    shapes = {}; // China comes as three shapes (Hong Kong and Macau are their own), so areas add up
    for (const f of feats) shapes[f.properties.name] = (shapes[f.properties.name] || 0) + f.geometry.coordinates.reduce((n, p) => n + polyArea(p), 0);
    map.addSource('states', { type: 'geojson', data: { type: 'FeatureCollection', features: feats }, promoteId: 'name' });
    const before = map.getStyle().layers.find((l) => l.type === 'symbol')?.id;
    const hover = ['boolean', ['feature-state', 'hover'], false], on = ['boolean', ['feature-state', 'on'], false];
    map.addLayer({ id: 'states-fill', type: 'fill', source: 'states', paint: { 'fill-color': ['coalesce', ['feature-state', 'c'], 'rgba(0,0,0,0)'], 'fill-opacity': ['case', hover, 0.85, 0.6] } }, before);
    map.addLayer({ id: 'states-line', type: 'line', source: 'states', paint: { 'line-width': 2, 'line-opacity': ['case', hover, 0.9, on, 0.7, 0] } }, before);
    recolor();
    paintStates();
  } catch (err) {
    console.warn('Map shapes did not load', err);
    $('#shade').innerHTML = '<p class="sh-note">Map shapes did not load. Check your connection and pick the mode again.</p>';
    loading = false;
  }
}

// Counts follow the filters: only organizations that pass them, and only their sites in the picked places.
function stateStats(key) {
  const st = Object.fromEntries(Object.keys(shapes).map((n) => [n, { orgs: 0, sites: 0, tally: {} }]));
  for (const c of CO) {
    if (!passes(c)) continue;
    const here = new Set();
    for (const s of c.sites) { const n = shapeOf(s); if (st[n] && siteOk(s)) { st[n].sites++; here.add(n); } }
    for (const n of here) { st[n].orgs++; if (!COUNTS.includes(key)) for (const v of vals(c, key)) st[n].tally[v] = (st[n].tally[v] || 0) + 1; }
  }
  for (const [n, t] of Object.entries(st)) { t.dense = (t.orgs / shapes[n]) * 1e4; t.top = Object.entries(t.tally).sort((a, b) => b[1] - a[1])[0]; }
  return st;
}
const fmtN = (x) => (x >= 10 ? Math.round(x).toLocaleString() : String(+x.toPrecision(2)));
let stats = {};

function paintStates() {
  const m = shadeMode();
  $('#shadeBtn').classList.toggle('on', !!m);
  $('#shade').hidden = !m;
  if (!shapes) { if (m) { $('#shade').innerHTML = `<p class="sh-note">Loading map shapes…</p>`; loadShapes(); } return; }
  const p = placePicks(), picked = new Set(Object.keys(shapes).filter((n) => climb(n).some((x) => p.has(x))));
  if (!m) {
    // no coloring: only the picked places get a light tint and an outline
    $('#tip').hidden = true;
    for (const name of Object.keys(shapes)) map.setFeatureState({ source: 'states', id: name }, { c: picked.has(name) ? PICKED[theme()] : null, on: picked.has(name) });
    return;
  }
  stats = stateStats(m.k);
  const color = {}, head = `<div class="sh-head"><strong>${esc(m.title)}</strong><button class="x hv" data-act="shade" data-k="" aria-label="Stop coloring the map">${ICON.x}</button></div>`;
  let body;
  if (COUNTS.includes(m.k)) {
    // ponytail: quantile classes so a few big states don't wash out the rest; fixed bins if people want to compare across filters
    const xs = Object.values(stats).map((t) => t[m.k]).filter((x) => x > 0).sort((a, b) => a - b);
    const br = [...new Set([0, 1, 2, 3, 4].map((i) => xs[Math.floor((i * xs.length) / 5)]))].filter((x) => x != null);
    const int = m.k !== 'dense', hi = (i) => (int ? br[i + 1] - 1 : br[i + 1]);
    const range = (i) => (!int ? (i ? fmtN(br[i]) + '+' : br.length > 1 ? 'under ' + fmtN(br[1]) : fmtN(br[0]) + '+') : i === br.length - 1 ? fmtN(br[i]) + '+' : hi(i) === br[i] ? fmtN(br[i]) : `${fmtN(br[i])}–${fmtN(hi(i))}`);
    const ramp = RAMP[theme()], pick = (i) => ramp[br.length === 1 ? 4 : Math.round((i * 4) / (br.length - 1))];
    for (const [n, t] of Object.entries(stats)) if (t[m.k] > 0) color[n] = pick(br.filter((b) => t[m.k] >= b).length - 1);
    body = br.length ? `<div class="sh-ramp">${br.map((b, i) => `<span><i style="background:${pick(i)}"></i>${range(i)}</span>`).join('')}</div>` : '<p class="sh-note">No matches.</p>';
  } else {
    const opts = FIELDS.find((g) => g.key === m.k).options, n = {};
    for (const [name, t] of Object.entries(stats)) if (t.top) { color[name] = CAT[opts.indexOf(t.top[0]) % CAT.length]; n[t.top[0]] = (n[t.top[0]] || 0) + 1; }
    body = `<div class="sh-cats">${opts.filter((o) => n[o]).map((o) => `<span><i style="background:${CAT[opts.indexOf(o) % CAT.length]}"></i>${esc(o)}<small>${n[o]}</small></span>`).join('') || '<p class="sh-note">No matches.</p>'}</div>`;
  }
  for (const name of Object.keys(stats)) map.setFeatureState({ source: 'states', id: name }, { c: color[name] || null, on: picked.has(name) });
  $('#shade').innerHTML = head + body;
}

let hovered = null;
function hoverState(name) {
  if (hovered === name) return;
  if (hovered) map.setFeatureState({ source: 'states', id: hovered }, { hover: false });
  hovered = name;
  if (name) map.setFeatureState({ source: 'states', id: name }, { hover: true });
}
map.on('mousemove', (e) => {
  const m = shadeMode(), tip = $('#tip');
  const f = shapes && !e.originalEvent.target.closest('.mk, .pop') && map.queryRenderedFeatures(e.point, { layers: ['states-fill'] })[0];
  hoverState(f ? f.properties.name : null);
  tip.hidden = !f || !m;
  if (!f || !m) return;
  const t = stats[f.properties.name];
  const line = m.k === 'dense' ? `${fmtN(t.dense)} per 10,000 sq mi · ${t.orgs} organizations`
    : COUNTS.includes(m.k) ? `${t.orgs} organizations · ${t.sites} locations`
    : t.top ? `${esc(t.top[0])}: ${t.top[1]} of ${t.orgs} organizations` : 'No matches';
  tip.innerHTML = `<strong>${esc(f.properties.name)}</strong><span>${line}</span>`;
  tip.style.transform = `translate(${e.point.x + 14}px, ${e.point.y + 14}px)`;
});
map.getContainer().addEventListener('mouseleave', () => { $('#tip').hidden = true; if (shapes) hoverState(null); });

function setShade(k) {
  localStorage.setItem('shade', k);
  set({ shade: k, menu: false });
}

const sidePad = () => (innerWidth > 760 ? { top: 90, bottom: 90, left: S.showF ? 380 : 60, right: 420 }
  : S.sel || Object.values(S.f).some((v) => v.length) || S.text ? { top: innerHeight * .25, bottom: innerHeight * .57, left: 30, right: 30 } : 40); // on a phone the list or card covers the lower half
function boundsOf(sites) {
  const box = (lon) => sites.reduce((b, s) => b.extend([lon(s), s.lat]), new maplibregl.LngLatBounds());
  const a = box((s) => s.lon), b = box((s) => (s.lon + 360) % 360); // b crosses the date line, for the Pacific islands
  return b.getEast() - b.getWest() < a.getEast() - a.getWest() ? b : a;
}

// ---------- actions ----------
function set(patch) {
  const selChanged = 'sel' in patch && patch.sel !== S.sel;
  Object.assign(S, patch);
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
const mapsUrl = (c, s) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.name + ', ' + (s.address ? s.address + ', ' : '') + s.city)}`;

const saveFold = () => localStorage.setItem('fold', JSON.stringify([...S.fold]));
function toggleF(key, v) {
  const cur = S.f[key];
  set({ f: { ...S.f, [key]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] }, pop: null });
  if (PLACE_KEYS.includes(key)) fitPlaces();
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
  const at = g.items[0].s;
  // all at one city point: zoom in far enough for the ring to open
  if (z < FAN_Z && g.items.every((i) => i.s.lat === at.lat && i.s.lon === at.lon)) {
    set({ pop: null });
    map.flyTo({ center: [at.lon, at.lat], zoom: FAN_Z + 1 });
    return;
  }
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
      ...CO.slice().sort((a, b) => (b.founded || 0) - (a.founded || 0)).slice(0, 5).map((c) => ({ type: 'co', c })),
      ...['Lunar surface', 'VLEO', 'Startup'].map((l) => FACETS.find((x) => x.label === l)).filter(Boolean).map((x) => ({ type: 'facet', x })),
    ];
  }
  const ws = words(q);
  const score = (c) => (c.name.toLowerCase().startsWith(q) ? 0 : c.name.toLowerCase().includes(q) ? 1 : 2);
  const hits = CO.filter((c) => matches(c, q)).sort((a, b) => score(a) - score(b));
  const exact = (x) => x.label.toLowerCase() === q || (PLACE_KEYS.includes(x.key) && alias(x.label).toLowerCase().split(' ').includes(q));
  const facets = FACETS.filter((x) => x.n && ws.every((w) => x.hay.some((h) => h.startsWith(w)))).sort((a, b) => exact(b) - exact(a)).slice(0, 4).map((x) => ({ type: 'facet', x }));
  const cos = hits.slice(0, 8).map((c) => ({ type: 'co', c }));
  const all = hits.length > 1 ? [{ type: 'all', q: S.q.trim(), n: hits.length }] : [];
  // A query that names a filter exactly (GEO, Texas, upstream) puts that filter first.
  return facets.length && exact(facets[0].x) ? [...facets, ...all, ...cos] : [...all, ...cos, ...facets];
}
function runItem(it) {
  if (it.type === 'co') selectCo(it.c.id, true);
  else if (it.type === 'all') { set({ text: it.q, pal: false, sel: null }); fitPlaces(); }
  else { const cur = S.f[it.x.key]; set({ f: { ...S.f, [it.x.key]: cur.includes(it.x.label) ? cur : [...cur, it.x.label] }, pal: false }); if (PLACE_KEYS.includes(it.x.key)) fitPlaces(); }
}

// ---------- rendering ----------
// ---------- results list: shown on the right whenever a filter or search is on ----------
const SORTS = {
  az: (a, b) => a.name.localeCompare(b.name), za: (a, b) => b.name.localeCompare(a.name),
  new: (a, b) => (b.founded || 0) - (a.founded || 0) || a.name.localeCompare(b.name), old: (a, b) => (a.founded || 9999) - (b.founded || 9999) || a.name.localeCompare(b.name),
  sites: (a, b) => b.sites.filter(siteOk).length - a.sites.filter(siteOk).length || a.name.localeCompare(b.name),
  big: (a, b) => rank(b) - rank(a) || a.name.localeCompare(b.name),
  state: (a, b) => stateOf(a).localeCompare(stateOf(b)) || a.name.localeCompare(b.name),
};
const stateOf = (c) => { const s = c.sites.find(siteOk) || c.sites[0]; return s.state || s.country; };
// the list's own box narrows by name or city as you type
const inList = (c, q) => words(q).every((w) => c.pre.some((h) => h.startsWith(w)));
let listKey = '';
function renderList(active) {
  const rows = (S.lq.trim() ? active.filter((c) => inList(c, S.lq)) : active).slice().sort(SORTS[S.lsort] || SORTS.az);
  const sts = [...placePicks()], where = sts.length === 1 ? ` in ${sts[0]}` : sts.length === 2 ? ` in ${sts[0]} and ${sts[1]}` : sts.length ? ` in ${sts.length} places` : '';
  $('#listN').textContent = `${active.length} ${active.length === 1 ? 'organization' : 'organizations'}${where}`;
  const key = S.lsort + '|' + rows.map((c) => c.id).join();
  if (key === listKey) return;
  listKey = key;
  let last = '';
  $('#lrows').innerHTML = rows.length ? rows.map((c) => {
    const s = c.sites.find(siteOk) || c.sites[0], st = stateOf(c);
    const head = S.lsort === 'state' && st !== last ? `<div class="lhd">${esc(st)}</div>` : '';
    last = st;
    const n = c.sites.filter(siteOk).length;
    return head + `<div class="lrow" role="listitem"><button class="lgo hv" data-act="lgo" data-id="${esc(c.id)}" aria-label="Show ${esc(c.name)} on the map">${tile(c, 32).replace('<img ', '<img loading="lazy" ')}<span><strong>${esc(c.name)}</strong><small>${esc(s.city)}${n > 1 ? ` · ${n} locations` : ''} · ${esc(c.markets[0])}</small></span></button>` +
      `<a class="lweb hv" href="${esc(c.website)}" target="_blank" rel="noopener" title="Open ${esc(c.host)}" aria-label="Open the ${esc(c.name)} website">${ICON.ext}</a></div>`;
  }).join('') : '<div class="empty">Nothing in this list matches.</div>';
  $('#lrows').scrollTop = 0;
}

function render() {
  const active = CO.filter(passes);
  const nF = FIELDS.reduce((n, g) => n + S.f[g.key].length, 0) + (S.text ? 1 : 0);
  const sites = active.reduce((n, c) => n + c.sites.filter(siteOk).length, 0);
  $('#count').textContent = (active.length === CO.length ? `${CO.length} organizations` : `${active.length} of ${CO.length} organizations`) + ` · ${sites} location${sites === 1 ? '' : 's'}`;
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
  const listOn = nF > 0 && !S.pal;
  if (!listOn && S.lq) { S.lq = ''; $('#lq').value = ''; }
  $('#list').hidden = !listOn || S.listShut || !!sel;
  $('#listTab').hidden = !listOn || !S.listShut || !!sel;
  $('#listTabN').textContent = `${active.length} ${active.length === 1 ? 'result' : 'results'}`;
  if (listOn && !S.listShut && !sel) renderList(active);
  $('#card').hidden = !sel;
  if (sel) {
    const other = S.cmp.find((id) => id !== sel.id);
    const cmpLabel = S.cmp.includes(sel.id) ? 'Remove from compare' : other ? `Compare with ${BY[other].name}` : 'Add to compare';
    const facts = [...(sel.type === 'Company' ? [['Size', SIZE_TXT[sel.size]], ['Revenue (est.)', sel.revenue], ...(sel.stage ? [['Stage', sel.stage]] : [])] : [['Type', sel.type], ...(sel.size ? [['Size', SIZE_TXT[sel.size]]] : [])]), ['Role', sel.roles.join(', ')], ['Where they fly', sel.orbits.join(', ') || 'Not orbit-specific'], ['Mission', sel.missions.join(', ')]].filter(([, v]) => v);
    $('#card').setAttribute('aria-label', sel.name);
    $('#card').innerHTML = `<div class="card">
      ${listOn && !S.listShut ? `<button class="link back" data-act="closeSel">${ICON.back}Back to ${active.length} results</button>` : ''}
      <div class="chead">${tile(sel, 52)}<div><h2>${esc(sel.name)}</h2><div class="sub">${esc(sel.sites[0].city)} · ${yearsTxt(sel)}</div></div><button class="x hv" data-act="closeSel" aria-label="Close details" style="align-self:flex-start">${ICON.x}</button></div>
      ${sel.parent ? `<div class="partof">Part of <button class="link" data-act="lgo" data-id="${esc(sel.parent)}">${esc(BY[sel.parent].name)}</button></div>` : ''}
      <div class="desc">${esc(sel.description)}</div>
      <div class="quick"><button class="qbtn" data-act="goto">${ICON.zoom}Go to ${{ 'Ground station': 'station', Radar: 'radar', 'Space analog': 'site', 'Student & young professional': 'group' }[sel.type] || 'company'}</button>${sel.sites.length > 1 ? `<button class="qbtn" data-act="links">${ICON.links}All ${sel.sites.length} sites</button>` : ''}</div>
      <div class="tags">${sel.markets.map((m) => `<span>${esc(m)}</span>`).join('')}</div>
      <dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <div class="stitle">${sel.sites.length === 1 ? 'Location' : sel.sites.length + ' locations'}</div>
      ${sel.sites.map((s, i) => `<div class="siterow"><button class="site hv" data-act="site" data-i="${i}" aria-label="Zoom to ${esc(s.city)}">${ICON.pin}<span>${esc(s.city)}${s.address ? `<small>${esc(s.address)}</small>` : ''}</span><b>${hqOf(sel, s) ? 'HQ' : ''}</b></button><a class="gmaps hv" href="${esc(mapsUrl(sel, s))}" target="_blank" rel="noopener" aria-label="Open ${esc(sel.name)}, ${esc(s.city)} in Google Maps">${ICON.map}Maps</a></div>`).join('')}
      ${[['Company', 'branch'], ['Ground station', 'ground station'], ['Radar', 'radar'], ['Space analog', 'space analog'], ['Research lab', 'research lab'], ['Student & young professional', 'student group']].map(([type, label]) => { const kids = (LABS[sel.id] || []).filter((l) => l.type === type); return kids.length ? `<div class="stitle">${kids.length} ${label}${kids.length === 1 ? '' : label === 'branch' ? 'es' : 's'}</div>${kids.map((l) => `<button class="lgo hv" data-act="lgo" data-id="${esc(l.id)}" aria-label="Show ${esc(l.name)}">${tile(l, 28)}<span><strong>${esc(l.name)}</strong><small>${esc(label === 'branch' ? l.sites[0].city : l.markets.join(', '))}</small></span></button>`).join('')}` : ''; }).join('')}
      <div class="actions"><a class="cta" href="${esc(sel.website)}" target="_blank" rel="noopener">Website ${ICON.ext}</a>${sel.careers ? `<a class="cta primary" href="${esc(sel.careers)}" target="_blank" rel="noopener">Careers ${ICON.ext}</a>` : ''}</div>
      <button class="cmpbtn" data-act="cmp" data-id="${esc(sel.id)}">${ICON.cmp}${esc(cmpLabel)}</button>
      <button class="link fixlink" data-act="form" data-k="fix">Fix this entry</button></div>`;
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
    const rows = [['Type', (c) => c.type], ['Founded', (c) => String(c.founded || 'Unknown')], ['Years active', (c) => (c.years == null ? 'Unknown' : String(c.years))], ['Headquarters', (c) => c.sites[0].city], ['Locations', (c) => String(c.sites.length)], ['Size', (c) => SIZE_TXT[c.size] || 'Not listed'], ['Revenue (est.)', (c) => c.revenue || 'Not listed'], ['Stage', (c) => c.stage || 'Unknown'], ['Role', (c) => c.roles.join(', ')], ['Market', (c) => c.markets.join(', ')], ['Where they fly', (c) => c.orbits.join(', ') || 'Not orbit-specific'], ['Mission', (c) => c.missions.join(', ')], ['Industry', (c) => c.industry.join(', ')]];
    const who = (c) => `<div class="who">${tile(c, 56)}<div><strong>${esc(c.name)}</strong><div class="sub">${esc(c.sites[0].city)} · ${yearsTxt(c)}</div></div></div>`;
    const links = (c) => `<div class="links"><a class="cta" href="${esc(c.website)}" target="_blank" rel="noopener">Website</a>${c.careers ? `<a class="cta primary" href="${esc(c.careers)}" target="_blank" rel="noopener">Careers</a>` : ''}</div>`;
    $('#compare').innerHTML = `<div class="dialog cmp" role="dialog" aria-modal="true" aria-label="Compare companies" data-act="noop">
      <button class="x hv" data-act="closeCmp" aria-label="Close compare">${ICON.x}</button>
      <div class="three">${who(a)}<div class="vsmid">vs</div>${who(b)}</div>
      <div style="margin-top:22px">${rows.map(([k, fn]) => { const va = fn(a), vb = fn(b), cls = va === vb ? ' class="same"' : ''; return `<div class="three crow"><div${cls}>${esc(va)}</div><div class="k">${k}</div><div${cls}>${esc(vb)}</div></div>`; }).join('')}</div>
      <div class="three" style="margin-top:16px">${links(a)}<div></div>${links(b)}</div></div>`;
  }

  $('#palette').hidden = !S.pal;
  if (S.pal) renderPal();

  $('#shadeBtn').setAttribute('aria-expanded', S.menu);
  $('#shadeMenu').hidden = !S.menu;
  if (S.menu) {
    const row = (m) => `<button class="mrow hv" role="menuitemradio" aria-checked="${S.shade === m.k}" data-act="shade" data-k="${m.k}"><i class="rad"></i><span>${esc(m.label)}${m.note ? `<small>${esc(m.note)}</small>` : ''}</span></button>`;
    $('#shadeMenu').innerHTML = `<div class="mh">How many</div>${SHADES.filter((m) => COUNTS.includes(m.k)).map(row).join('')}<div class="mh">Most common</div>${SHADES.filter((m) => !COUNTS.includes(m.k)).map(row).join('')}` +
      `<button class="mrow hv" role="menuitemradio" aria-checked="${!S.shade}" data-act="shade" data-k=""><i class="rad"></i><span>No color</span></button>`;
  }
  paintStates();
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
  }).join('') : '<div class="empty">No matches. Try a country, a city, or a word like lunar, GEO or robotics.</div>';
  $('#palList .act')?.scrollIntoView({ block: 'nearest' });
}

// ---------- input ----------
document.addEventListener('click', (e) => {
  if (S.menu && !e.target.closest('.shadewrap')) set({ menu: false });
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
    case 'shadeMenu': set({ menu: !S.menu }); break;
    case 'shade': setShade(d.k); break;
    case 'grp': groupPick(el._g); break;
    case 'closeSel': set({ sel: null }); break;
    case 'lgo': selectCo(d.id, true); break;
    case 'listShut': S.listShut = !S.listShut; localStorage.setItem('listShut', S.listShut ? '1' : ''); listKey = ''; render(); break;
    case 'site': goTo(BY[S.sel].sites[+d.i]); break;
    case 'cmp': toggleCmp(d.id); break;
    case 'openCmp': set({ cmpOpen: true }); break;
    case 'closeCmp': set({ cmpOpen: false }); break;
    case 'clearCmp': set({ cmp: [], cmpOpen: false }); break;
    case 'zin': map.zoomIn(); break;
    case 'zout': map.zoomOut(); break;
    case 'fit': fitPlaces(); break;
    case 'form': openForm(d.k || (S.sel ? 'fix' : 'add')); break;
    case 'formKind': formKind(d.k); break;
    case 'formClose': $('#form').close(); break;
    case 'fmk': el.setAttribute('aria-pressed', el.classList.toggle('on')); break;
  }
});
$('#lq').addEventListener('input', (e) => { S.lq = e.target.value; render(); });
$('#lsort').value = S.lsort;
$('#lsort').addEventListener('change', (e) => { S.lsort = e.target.value; localStorage.setItem('lsort', S.lsort); render(); });
$('#q').addEventListener('input', (e) => { S.q = e.target.value; S.act = 0; renderPal(); });
$('#palList').addEventListener('mousemove', (e) => {
  const i = +(e.target.closest('[data-i]')?.dataset.i ?? -1);
  if (i >= 0 && i !== S.act) { S.act = i; renderPal(); }
});
document.addEventListener('keydown', (e) => {
  if ($('#form').open) return; // the dialog handles its own keys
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
    if (S.menu) set({ menu: false });
    else if (S.cmpOpen) set({ cmpOpen: false });
    else if (S.pop) set({ pop: null });
    else if (S.showF) set({ showF: false });
    else if (S.sel) set({ sel: null });
    // then deselect, one layer per press: picked places, other filters and search, compare picks
    else if (PLACE_KEYS.some((k2) => S.f[k2].length)) set({ f: { ...S.f, ...noPlaces() } });
    else if (S.text || FIELDS.some((g) => S.f[g.key].length)) set({ f: emptyF(), text: '' });
    else if (S.cmp.length) set({ cmp: [] });
    return;
  }
  if (e.target.matches('input, textarea')) return;
  if (k === '/') { e.preventDefault(); openPal(); }
});

// ---------- add or fix form ----------
const F = $('#orgForm').elements;
const plainKey = (t) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const pageOf = (u) => { try { const x = new URL(/^https?:/i.test(u) ? u : 'https://' + u); return x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/$/, ''); } catch { return ''; } };
const okCity = (c) => { const p = c.split(', '), l = p.at(-1); return p.every((x) => x.trim()) && (l === 'Canada' ? p.length === 3 && !!PROVINCES[p[1]] : p.length === 2 && l !== 'United States' && !!(PLACES[l] || STATES[l])); };
const orgOf = (v) => CO.find((c) => plainKey(c.name) === plainKey(v));
function formKind(k) {
  $('#form').dataset.kind = k;
  for (const b of document.querySelectorAll('.tabs button')) b.setAttribute('aria-pressed', b.dataset.k === k);
  for (const [id, on] of [['#fAdd', k === 'add'], ['#fFix', k === 'fix']]) { $(id).hidden = !on; $(id).disabled = !on; }
  $('#fMsg').hidden = true;
}
function openForm(k) {
  if (!$('#fCities').childElementCount) { // filled once, on first use
    const options = (l) => [...new Set(l)].sort().map((v) => `<option value="${esc(v)}">`).join('');
    $('#fCities').innerHTML = options(CO.flatMap((c) => c.sites.map((s) => s.city)));
    $('#fOrgs').innerHTML = options(CO.map((c) => c.name));
    F.Type.insertAdjacentHTML('beforeend', FIELDS.find((g) => g.key === 'type').options.map((o) => `<option>${esc(o)}</option>`).join(''));
    $('#fMarkets').innerHTML = FIELDS.find((g) => g.key === 'markets').options.map((o) => `<button type="button" class="chip" data-act="fmk" aria-pressed="false">${esc(o)}</button>`).join('');
  }
  if (!$('#fDone').hidden) { $('#fDone').hidden = true; $('#orgForm').hidden = false; }
  if (k === 'fix' && S.sel) F.Organization.value = BY[S.sel].name;
  formKind(k);
  $('#form').showModal();
  (k === 'add' ? F.Name : F.Organization.value ? F['What should change'] : F.Organization).focus();
}
$('#form').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }); // a click on the backdrop
$('#orgForm').addEventListener('input', (e) => { e.target.setCustomValidity?.(''); $('#fMsg').hidden = true; });
$('#fSend').addEventListener('click', () => { // before the browser checks the fields
  const check = (el, ok, msg) => el.setCustomValidity(!el.value.trim() || ok ? '' : msg), cityMsg = 'Write it like Seattle, WA or Montréal, QC, Canada or Munich, Germany.';
  check(F.City, okCity(F.City.value.trim()), cityMsg);
  check(F['Other cities'], F['Other cities'].value.split('\n').map((c) => c.trim()).filter(Boolean).every(okCity), cityMsg);
  check(F['Part of'], orgOf(F['Part of'].value), 'Pick an organization that is on the map.');
  check(F.Organization, orgOf(F.Organization.value), 'Pick an organization that is on the map.');
  const same = CO.find((c) => plainKey(c.name) === plainKey(F.Name.value) || (F.Website.value && pageOf(c.website) === pageOf(F.Website.value)));
  check(F.Name, !same, `${same?.name} is already on the map. Use Fix to change it.`);
  if ($('#fAdd details :invalid')) $('#fAdd details').open = true; // the browser cannot point at a field that is folded away
});
$('#orgForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const kind = $('#form').dataset.kind, answers = {};
  for (const el of $(kind === 'add' ? '#fAdd' : '#fFix').querySelectorAll('[name]')) answers[el.name] = el.value.trim();
  const picked = [...document.querySelectorAll('#fMarkets .on')].map((b) => b.textContent);
  if (kind === 'add') answers.Market = picked.join(', ');
  const name = answers.Name || answers.Organization;
  // the same request as a GitHub issue form with the text fields filled in
  const ids = { Name: 'name', Website: 'website', 'What they do': 'description', Type: 'type', City: 'city', 'Street address': 'address', 'Other cities': 'sites', 'Careers page': 'careers', 'Part of': 'parent', 'Year founded': 'founded', Organization: 'name', 'What should change': 'change', 'Where this comes from': 'source' };
  const issue = `${REPO}/issues/new?${new URLSearchParams([['template', kind === 'add' ? 'add-organization.yml' : 'fix-organization.yml'], ['title', `${kind === 'add' ? 'Add' : 'Fix'}: ${name}`], ...Object.entries(answers).filter(([k, v]) => v && ids[k]).map(([k, v]) => [ids[k], v])])}`;
  if (!SUBMIT) { open(issue, '_blank', 'noopener'); $('#form').close(); return; }
  $('#fSend').disabled = true;
  try {
    const r = await fetch(SUBMIT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, answers, trap: F.trap.value }) });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Could not send it.');
    $('#orgForm').reset();
    for (const b of document.querySelectorAll('#fMarkets .on')) { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); }
    $('#fDoneMsg').textContent = kind === 'add' ? `${name} goes on the map after a review.` : `The change to ${name} goes on the map after a review.`;
    $('#orgForm').hidden = true; $('#fDone').hidden = false;
  } catch (err) {
    $('#fMsg').innerHTML = `${esc(err instanceof TypeError ? 'Could not send it.' : err.message)} <a href="${esc(issue)}" target="_blank" rel="noopener">Send it through GitHub</a>`;
    $('#fMsg').hidden = false;
  }
  $('#fSend').disabled = false;
});

$('#kbd').textContent = IS_MAC ? '⌘K' : 'Ctrl K';
render();
drawMarkers();
