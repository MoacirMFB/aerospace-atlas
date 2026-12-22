// Reads the country out of a site's city text: "Austin, TX" is US, "Montreal, QC, Canada" and "Munich, Germany" name theirs.
import { readFileSync } from 'node:fs';

const PLACES = JSON.parse(readFileSync(new URL('../data/places.json', import.meta.url), 'utf8'));
const US = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA PR RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
const CANADA = 'AB BC MB NB NL NS NT NU ON PE QC SK YT'.split(' ');

// Returns { code, box: [west, south, east, north] }, or null when the city text is not in one of the three forms.
export function placeOf(city) {
  const parts = String(city || '').split(', '), last = parts.at(-1);
  if (parts.length < 2 || parts.some((p) => !p.trim())) return null;
  if (last === 'Canada') return parts.length === 3 && CANADA.includes(parts[1]) ? PLACES.Canada : null;
  if (last === 'United States') return null;
  if (PLACES[last]) return parts.length === 2 ? PLACES[last] : null;
  return parts.length === 2 && US.includes(last) ? PLACES['United States'] : null;
}
