// Turns an "Add an organization" issue into a new entry in data/companies.json.
// Run: ISSUE_BODY="$(cat body.md)" node scripts/from-issue.mjs
// The issue body is what GitHub's issue form produces: "### Label" headings, each followed by the answer.
// Prints the new entry's name on success. On a problem it prints one line per problem and exits with code 1.
import { readFileSync, writeFileSync } from 'node:fs';
import { placeOf } from './place.mjs';

const file = new URL('../data/companies.json', import.meta.url);
const companies = JSON.parse(readFileSync(file, 'utf8'));
const fields = JSON.parse(readFileSync(new URL('../data/fields.json', import.meta.url), 'utf8'));
const opts = Object.fromEntries(fields.map((f) => [f.key, f.options]));

// "### Label\n\nanswer" blocks -> { label: answer }
const answers = {};
for (const block of (process.env.ISSUE_BODY || '').replace(/\r/g, '').split(/^### /m).slice(1)) {
  const [label, ...rest] = block.split('\n');
  const v = rest.join('\n').trim();
  answers[label.trim()] = v === '_No response_' ? '' : v;
}
const label = (key) => fields.find((f) => f.key === key).label;
const text = (l) => (answers[l] || '').trim();
const checked = (l) => [...(answers[l] || '').matchAll(/^- \[[xX]\] (.+)$/gm)].map((m) => m[1].trim());

const problems = [];
const need = (ok, msg) => { if (!ok) problems.push(msg); };
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); // é -> e
const norm = (s) => plain(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

const name = text('Name').slice(0, 80);
const website = text('Website');
const description = text('What they do').replace(/\s+/g, ' ');
const type = text('Type');
const careers = text('Careers page') || (/^(Research lab|Ground station|Radar|Space analog)$/.test(type) ? undefined : website);
const city = text('Headquarters city');
const address = text('Headquarters street address');
const founded = text('Year founded');
const stage = text('Stage');
const other = text('Other locations').split('\n').map((s) => s.trim()).filter(Boolean);

need(name, 'Name is empty.');
need(/^https:\/\/[^\s]+\.[^\s]+$/.test(website), 'Website must be a full address that starts with https://');
need(careers === undefined || /^https:\/\/[^\s]+$/.test(careers), 'Careers page must start with https://');
need(description.length >= 10 && description.length <= 220, 'What they do must be one sentence of 10 to 220 characters.');
need(opts.type.includes(type), `Type must be one of: ${opts.type.join(', ')}.`);
for (const c of [city, ...other]) need(placeOf(c), `"${c || '(empty)'}" should look like Seattle, WA or Montreal, QC, Canada or Munich, Germany.`);
need(!founded || (/^\d{4}$/.test(founded) && +founded >= 1000 && +founded <= new Date().getFullYear()), 'Year founded must be a year such as 2019.');

const same = companies.find((c) => norm(c.name) === norm(name) || (host(website) && host(c.website) === host(website)));
need(!same, `"${same?.name}" is already on the map. To change it, open a "Fix an organization" issue instead.`);

let parent;
if (text('Part of')) {
  const p = text('Part of');
  parent = companies.find((c) => norm(c.name) === norm(p) || c.id === p);
  need(parent, `"Part of" names "${p}", which is not on the map. Use the name exactly as the map shows it.`);
}

const pick = (key, many) => {
  const v = many ? checked(label(key)) : text(label(key));
  const list = many ? v : [v];
  for (const x of list) need(opts[key].includes(x), `${label(key)} has an unknown value "${x}".`);
  if (many) need(v.length, `Pick at least one ${label(key)}.`);
  return v;
};
const entry = {
  name,
  website,
  careers,
  description: /[.!?]$/.test(description) ? description : description + '.',
  type,
  ...(parent ? { parent: parent.id } : {}),
  ...(founded ? { founded: +founded } : {}),
  markets: pick('markets', true),
  orbits: pick('orbits', true),
  missions: pick('missions', true),
  industry: pick('industry', true),
  roles: pick('roles', true),
  size: pick('size', false),
  ...(opts.stage.includes(stage) ? { stage } : {}),
  revenue: text(label('revenue')) ? pick('revenue', false) : 'Not public',
  sites: [{ city, ...(address ? { address } : {}), hq: true }, ...other.filter((c) => c !== city).map((c) => ({ city: c }))],
};

if (problems.length) {
  console.log(problems.map((p) => `- ${p}`).join('\n'));
  process.exit(1);
}

let id = plain(name).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'org';
while (companies.some((c) => c.id === id)) id += '-2';
const words = plain(name).split(/\s+/).filter((w) => /^[A-Za-z0-9]/.test(w));
const short = (words.length > 1 ? words.slice(0, 3).map((w) => w[0]).join('') : plain(name).replace(/[^A-Za-z0-9]/g, '').slice(0, 2)).toUpperCase();
// same key order as the rest of the file
const { name: n, website: w, careers: cr, description: d, ...rest } = entry;
companies.push({ id, name: n, short, ...(rest.founded ? { founded: rest.founded } : {}), website: w, careers: cr, description: d, ...rest });
writeFileSync(file, '[\n' + companies.map((o) => '  ' + JSON.stringify(o)).join(',\n') + '\n]\n');
console.log(name);
