# Aerospace Atlas

An open, interactive map of aerospace and space organizations in North America, Latin America, Europe, Africa, Asia and Oceania, plus satellite ground stations, radars and space analog sites worldwide: companies, government agencies, universities, nonprofits, and student and young professional groups. Zoom in to find where companies are, click a logo for the website and careers page, filter by type, region, country, state or province, market, orbit, mission, years active, size, stage, role and revenue, and compare two companies side by side.

**Open the map: https://moacirmfb.github.io/aerospace-atlas/**

- Scroll to zoom, drag to move. Grouped logos split apart as you zoom in.
- Click a logo once to see all of the company's sites, connected by lines. Double-click it to zoom in to that site.
- Each site in the company card has a Maps link that opens it in Google Maps.
- Light and dark mode: the sun/moon button. It starts from your system setting.
- Ctrl K, Ctrl F or `/` (⌘K on Mac) to search. Search reads names, descriptions, cities, countries (`Germany`, `UK`), states and provinces (`Texas` or `TX`), and every filter value with its synonyms (`VLEO`, `GEO`, `geostationary`, `upstream`, `robotics`, `lunar`). Pick "Show all matches on the map" to keep the search as a filter.
- Filter groups fold open and closed; the map remembers which ones you closed.
- Click a US state or another country on the map, away from a logo, to filter to it. Click it again to clear it. Cmd-click (Ctrl-click on Windows and Linux) adds or removes more. Picked places get an outline and a light tint.
- Pick a region, country, state or province in Filters and the map moves there. Picks add up (Canada and Texas), and a pick inside another narrows it (Europe and Germany shows Germany).
- When a filter or search is on, a list of the matching organizations opens on the right, A to Z with logos. Sort it by name, founding year, number of locations, size, or state or country, narrow it by name or city, click a row to fly to that organization, or use the arrow beside it to open its website. Fold the list away to a small tab and bring it back from there.
- Color map colors each US state and each other country by how many organizations or locations it has, organizations per area, or the most common market, orbit, mission or type. The colors follow your filters, so you can filter to Launch and see launch companies by place. Hover a place for its numbers. Shapes come from the [us-atlas](https://github.com/topojson/us-atlas) (US Census Bureau) and [world-atlas](https://github.com/topojson/world-atlas) (Natural Earth) packages.
- Share a company with a link: `…/#c=spacex`.

## Run it locally

No build step. Serve the folder and open it:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Add or fix a company

Click **Add or fix an organization** on the map, or **Fix this entry** on a card. Only the name, website, one line about what they do, type and city are required. No GitHub account is needed.

The form goes to [`api/submit.mjs`](api/submit.mjs), which files it as an issue in this repository. For a new organization, a bot then checks the answers, places it on the map and opens a pull request for a maintainer to review. The same forms are also on GitHub: [**Add an organization**](../../issues/new?template=add-organization.yml) and [**Fix an organization**](../../issues/new?template=fix-organization.yml). There, if something is missing, the bot comments on your issue, and you can edit the issue to try again.

<details><summary>Setting up the form's server</summary>

1. Import this repository as a project on Vercel, with no build settings.
2. Add the environment variable `GITHUB_TOKEN`: a fine-grained GitHub token for this repository only, with the permission **Issues: read and write**.
3. Put the address, `https://<project>.vercel.app/api/submit`, in `SUBMIT` at the top of `app.js`.

While `SUBMIT` is empty, the form opens a filled-in GitHub issue instead.

</details>

To edit the data directly instead:

All data is in [`data/companies.json`](data/companies.json), one company per line. Allowed filter values are in [`data/fields.json`](data/fields.json).

```json
{"id":"acme-space","name":"Acme Space","short":"AS","founded":2021,
 "website":"https://acme.space","careers":"https://acme.space/careers",
 "description":"One short line about what they do.",
 "markets":["Spacecraft"],"orbits":["LEO"],"missions":["Commercial"],
 "industry":["Upstream"],"roles":["Supplier"],
 "size":"Small","stage":"Startup","revenue":"Not public",
 "sites":[{"city":"Denver, CO","hq":true}]}
```

- `short`: 1 to 3 letters, shown when no logo loads.
- `sites`: every office, factory or launch site; exactly one has `"hq": true`. Write `city` as `"Denver, CO"`, `"Montreal, QC, Canada"` or `"Munich, Germany"`. The country, region and state filters read it. Countries and their regions are in [`data/places.json`](data/places.json).
- `size` (optional): Small (under 200 staff), Medium (200 to 2,000), Large (2,000+).
- `revenue` (optional): an estimate band, or `Not public`.
- Years active is computed from `founded`; do not add it. Leave `founded` and `stage` out when you don't know them, as for many companies found through federal research awards; they then skip the age and stage filters.
- `address` (optional): the street line of a site, such as `"1002 Explorer Blvd NW"`. It shows under the city and makes the Google Maps link point at the building. Add one whenever you know it: sites without one sit on their city's point and fan out in a ring when you zoom in.
- `lat`/`lon`: leave them out and run `node scripts/geocode.mjs` to fill them in from OpenStreetMap, using the address when there is one. Check the result: a city name can match the wrong place.
- `parent`: the id of the main organization, for a subsidiary that has its own entry. The two cards then link to each other.
- `type`: `Research lab` is for a university lab, group or center, or a research institute. Give it `"parent"`, the id of its university, and the lab's card links back to the university while the university's card lists its labs. It needs no `careers`. `Ground station` is for an antenna site or a network of them. `Radar` is for a radar that watches space or the upper atmosphere. `Space analog` is for a habitat or field site that simulates Moon or Mars missions. For these three, `"parent"` is the operator, and they need no `careers`. `Student & young professional` is for student teams, societies and fellowships; a team's `"parent"` is its university, and it needs no `careers`.
- `logo` (optional): a file in `logos/`, such as `"logos/acme-space.svg"`. Without it, the map uses the company's website icon, then its initials. An organization whose `website` is a Wikipedia article shows its initials and no Careers button.

Check your change before opening a pull request (the same check runs on every pull request):

```bash
node scripts/validate.mjs
```

## Publish on GitHub Pages

The live site is served by GitHub Pages from branch `main`, folder `/ (root)`. Every push to `main` updates it within a minute or two. To host your own copy, fork the repository, then go to Settings, Pages, and choose "Deploy from a branch", branch `main`, folder `/ (root)`.

## Credits and notes

- Map: [MapLibre GL JS](https://maplibre.org), tiles from [OpenFreeMap](https://openfreemap.org), data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- Some European research labs and Russian, UK and German organizations were found through [Space Atlas](https://spaceatlas.space). Data: Space Atlas (https://spaceatlas.space), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Each one was then checked on its own website or in Wikipedia.
- Website icons load from Google's favicon service in the visitor's browser. Add files to `logos/` to avoid that.
- Company names and logos are trademarks of their owners. They are used only to identify each company and do not imply endorsement. To have a logo removed or corrected, open an issue.
- Company data is approximate and community-maintained. Corrections are welcome.
