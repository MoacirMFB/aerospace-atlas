// Checks data/companies.json against data/fields.json. Run: node scripts/validate.mjs
import { readFileSync } from 'node:fs';
import { placeOf } from './place.mjs';

const read = (p) => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
const fields = read('data/fields.json');
const companies = read('data/companies.json');
const errors = [];
const ids = new Set();

for (const [i, c] of companies.entries()) {
  const at = `#${i} ${c.name || '(no name)'}`;
  const err = (msg) => errors.push(`${at}: ${msg}`);
  const station = /^(Ground station|Radar|Space analog)$/.test(c.type); // a place, not an employer: careers, size and revenue are optional; labs need no careers either
  for (const k of ['id', 'name', 'short', 'website', ...(station || c.type === 'Research lab' ? [] : ['careers']), 'description']) {
    if (typeof c[k] !== 'string' || !c[k].trim()) err(`"${k}" is required`);
  }
  if (!/^[a-z0-9-]+$/.test(c.id || '')) err('"id" must be lowercase letters, digits and dashes');
  if (ids.has(c.id)) err(`duplicate id "${c.id}"`);
  ids.add(c.id);
  if ((c.short || '').length > 3) err('"short" is at most 3 characters');
  if (c.founded != null && (!Number.isInteger(c.founded) || c.founded < 1000 || c.founded > new Date().getFullYear())) err('"founded" must be a year');
  for (const k of ['website', 'careers', 'logo']) {
    // website and careers may be http:// - some state-run sites have no working https
    if (c[k] != null && !(k === 'logo' ? /^(https:\/\/|logos\/)/ : /^https?:\/\//).test(c[k])) err(`"${k}" must start with ${k === 'logo' ? 'https:// or logos/' : 'http:// or https://'}`);
  }
  for (const f of fields) {
    if (f.derived || (c[f.key] == null && (f.key === 'stage' || (station && /^(size|revenue)$/.test(f.key))))) continue;
    const v = c[f.key];
    const list = Array.isArray(v) ? v : [v];
    if (!Array.isArray(v) && typeof v !== 'string') { err(`"${f.key}" is required`); continue; }
    for (const x of list) if (!f.options.includes(x)) err(`"${f.key}" has unknown value "${x}" (allowed: ${f.options.join(', ')})`);
  }
  if (c.parent != null && !companies.some((p) => p.id === c.parent)) err(`"parent" names no organization "${c.parent}"`);
  if (!Array.isArray(c.sites) || !c.sites.length) { err('needs at least one site'); continue; }
  if (c.sites.filter((s) => s.hq).length !== 1) err('exactly one site needs "hq": true');
  for (const s of c.sites) {
    if (!s.city) err('a site is missing "city"');
    if (s.address != null && (typeof s.address !== 'string' || !/^\S/.test(s.address))) err(`site "${s.city}" has an empty "address"`);
    const place = placeOf(s.city);
    if (!place) { err(`site "${s.city}" must read "City, ST", "City, ON, Canada" or "City, Country" with a country from data/places.json`); continue; }
    const [w, so, e, n] = place.box; // ponytail: a box around the country; catches a wrong country or swapped lat/lon, not a wrong town
    if (!(s.lat > so && s.lat < n && s.lon > w && s.lon < e)) err(`site "${s.city}" has lat/lon outside its country`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\n${errors.length} problem(s) in data/companies.json`);
  process.exit(1);
}
console.log(`OK: ${companies.length} companies, ${companies.reduce((n, c) => n + c.sites.length, 0)} sites`);
