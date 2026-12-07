// Fills in lat/lon for any site that only has a "city", using OpenStreetMap Nominatim.
// Run: node scripts/geocode.mjs   (about one request per second, per Nominatim's usage policy)
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../data/companies.json', import.meta.url);
const companies = JSON.parse(readFileSync(file, 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const known = new Map();
const missing = [];

for (const c of companies) for (const s of c.sites) {
  if (s.lat == null || s.lon == null) missing.push(s);
}
console.log(`${missing.length} site(s) need coordinates`);

for (const s of missing) {
  if (!known.has(s.city)) {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&q=${encodeURIComponent(s.city)}`;
    const res = await fetch(url, { headers: { 'User-Agent': 'aerospace-atlas-geocoder/1.0' } });
    const [hit] = res.ok ? await res.json() : [];
    known.set(s.city, hit ? [+(+hit.lat).toFixed(4), +(+hit.lon).toFixed(4)] : null);
    console.log(hit ? `  ${s.city} -> ${known.get(s.city)}` : `  ${s.city} -> NOT FOUND, add lat/lon by hand`);
    await sleep(1100);
  }
  const p = known.get(s.city);
  if (p) [s.lat, s.lon] = p;
}

const ordered = companies.map((c) => ({ ...c, sites: c.sites.map(({ city, lat, lon, hq }) => ({ city, lat, lon, ...(hq ? { hq } : {}) })) }));
writeFileSync(file, '[\n' + ordered.map((o) => '  ' + JSON.stringify(o)).join(',\n') + '\n]\n');
