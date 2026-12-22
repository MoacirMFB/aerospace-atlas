// Fills in lat/lon for any site without them, from its "address" + "city" (or just "city"), using OpenStreetMap Nominatim.
// Run: node scripts/geocode.mjs   (about one request per second, per Nominatim's usage policy)
import { readFileSync, writeFileSync } from 'node:fs';
import { placeOf } from './place.mjs';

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
  const q = s.address ? `${s.address}, ${s.city}` : s.city;
  if (!known.has(q)) {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=${placeOf(s.city)?.code || ''}&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { headers: { 'User-Agent': 'aerospace-atlas-geocoder/1.0' } });
    const [hit] = res.ok ? await res.json() : [];
    known.set(q, hit ? [+(+hit.lat).toFixed(5), +(+hit.lon).toFixed(5)] : null);
    console.log(hit ? `  ${q} -> ${known.get(q)}` : `  ${q} -> NOT FOUND, add lat/lon by hand`);
    await sleep(1100);
  }
  const p = known.get(q);
  if (p) [s.lat, s.lon] = p;
}

const ordered = companies.map((c) => ({ ...c, sites: c.sites.map(({ city, address, lat, lon, hq }) => ({ city, ...(address ? { address } : {}), lat, lon, ...(hq ? { hq } : {}) })) }));
writeFileSync(file, '[\n' + ordered.map((o) => '  ' + JSON.stringify(o)).join(',\n') + '\n]\n');
