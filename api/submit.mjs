// Receives the map's "Add or fix" form and files it as a GitHub issue, so a visitor needs no GitHub account.
// The issue has the same text as the GitHub issue forms, so .github/workflows/issue-to-pr.yml turns an "add" into a pull request.
// Runs on Vercel. It needs GITHUB_TOKEN: a fine-grained token for this repository only, with "Issues: read and write".
import { readFileSync } from 'node:fs';
import { placeOf } from '../scripts/place.mjs';

const REPO = 'https://api.github.com/repos/MoacirMFB/aerospace-atlas/issues';
const SITES = ['https://moacirmfb.github.io', 'http://localhost:8000'];
const MAX_PER_HOUR = 30; // for everyone together, so a script cannot flood the repository
const TYPES = JSON.parse(readFileSync(new URL('../data/fields.json', import.meta.url), 'utf8')).find((f) => f.key === 'type').options;
const KINDS = {
  add: { label: 'new-organization', title: 'Add', name: 'Name', need: ['Name', 'Website', 'What they do', 'Type', 'City'], more: ['Street address', 'Other cities', 'Careers page', 'Part of', 'Year founded', 'Market'] },
  fix: { label: 'fix', title: 'Fix', name: 'Organization', need: ['Organization', 'What should change'], more: ['Where this comes from'] },
};

const cors = (req) => ({ 'Access-Control-Allow-Origin': SITES.includes(req.headers.get('origin')) ? req.headers.get('origin') : SITES[0], 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' });
// Visitor text must not make a new "### Label" block, mention a GitHub user or run past its limit.
const clean = (v, max) => String(v ?? '').replace(/\r/g, '').replace(/^\s*#+/gm, '').replace(/@/g, ' at ').trim().slice(0, max);

export const OPTIONS = (req) => new Response(null, { status: 204, headers: cors(req) });

export async function POST(req) {
  const say = (status, error) => Response.json(error ? { error } : { ok: true }, { status, headers: cors(req) });
  if (!SITES.includes(req.headers.get('origin'))) return say(403, 'Not allowed.');
  const raw = await req.text();
  if (raw.length > 8000) return say(413, 'That is too long.');
  let data;
  try { data = JSON.parse(raw); } catch { return say(400, 'Could not read the form.'); }
  const kind = Object.hasOwn(KINDS, data?.kind) && KINDS[data.kind];
  if (!kind || typeof data.answers !== 'object' || !data.answers) return say(400, 'Could not read the form.');
  if (data.trap) return say(200); // only a bot fills the hidden field

  const a = Object.fromEntries([...kind.need, ...kind.more].map((k) => [k, clean(data.answers[k], /change|comes from|cities/.test(k) ? 1500 : 220)]));
  for (const k of Object.keys(a)) if (!/change|comes from|cities/.test(k)) a[k] = a[k].replace(/\s+/g, ' ');
  const empty = kind.need.find((k) => !a[k]);
  if (empty) return say(400, `${empty} is empty.`);
  if (data.kind === 'add' && !TYPES.includes(a.Type)) return say(400, 'Pick a type.');
  if (data.kind === 'add' && !placeOf(a.City)) return say(400, 'Write the city like Seattle, WA or Munich, Germany.');

  const gh = (url, init) => fetch(url, { ...init, headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json', 'User-Agent': 'aerospace-atlas' } });
  try {
    const recent = await gh(`${REPO}?state=all&sort=created&per_page=${MAX_PER_HOUR}`);
    if (!recent.ok) throw new Error(`list ${recent.status}`);
    const list = await recent.json();
    if (list.length === MAX_PER_HOUR && Date.now() - Date.parse(list.at(-1).created_at) < 3600e3) return say(429, 'Too many requests right now. Try again in an hour.');
    const body = Object.entries(a).map(([k, v]) => `### ${k}\n\n${v || '_No response_'}`).join('\n\n');
    const made = await gh(REPO, { method: 'POST', body: JSON.stringify({ title: `${kind.title}: ${a[kind.name]}`, body, labels: [kind.label] }) });
    if (!made.ok) throw new Error(`create ${made.status}`);
    return say(201);
  } catch (e) {
    console.error(e.message);
    return say(502, 'Could not send it.');
  }
}
