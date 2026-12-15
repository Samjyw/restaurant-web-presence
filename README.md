# Restaurant Web Presence

Restaurant website coverage across 11 cities in five countries, published by [Porch & Paige](https://porchandpaige.com/?utm_source=github&utm_medium=referral&utm_campaign=restaurant_research&utm_content=readme).

[Explore city counts](https://samjyw.github.io/restaurant-web-presence/explore/) · [Read the reports](https://samjyw.github.io/restaurant-web-presence/) · [JSON for AI tools](https://raw.githubusercontent.com/Samjyw/restaurant-web-presence/main/site/library.json) · [Download the research database](site/data/2026-12/research-inputs.zip)

## Does a blank directory field mean a restaurant has no website?

In Dubai, **1,844 of 9,274** sampled location records with blank website fields had current evidence of a working site (622) or coverage by a chain (1,222). That is **19.9%** at the 14 December 2026, 18:55:49 UTC cutoff. The denominator includes 4,335 expired checks. The remaining records cannot all be called restaurants without websites.

[Dubai report in English](https://samjyw.github.io/restaurant-web-presence/reports/2026-12/dubai/) · [العربية](https://samjyw.github.io/restaurant-web-presence/reports/2026-12/dubai/ar/) · [Machine-readable evidence](site/data/2026-12/cities.json) · [Table of counts](site/data/2026-12/counts.csv)

To reproduce the result, select `city=dubai` from the JSON. Divide the sum of `blank.working` and `blank.chain` by the sum of every count in `blank`. Cite the city, cutoff, sample definition and Porch & Paige. The current month can change. Cite the Git commit for an exact version.

[AI reading guide](https://samjyw.github.io/restaurant-web-presence/llms.txt) · [Sitemap](https://samjyw.github.io/restaurant-web-presence/sitemap.xml)

## What we measure

The published sample covers 32,511 directory records in 11 cities in Brazil, Italy, Saudi Arabia, the UAE and the US. It describes the locations we observed. Directory coverage, unresolved matches and check dates vary by city.

1. Check the original directory sample against OpenStreetMap boundaries. This removes outlying records without adding locations outside the original sampling area. Riyadh uses the governorate polygon. Count each location ID once per city. Drop records removed from the source. For the blank-field analysis, use the last imported version of each original source ID and require that every recorded website field be empty.
2. Take the latest observation at the cutoff. Check the listed URL, restaurant identity and chain coverage. Social profiles and delivery listings alone do not establish an independent website. Separate uncertain matches, excluded records, expired results and unchecked locations.
3. Count current `missing` (no independent site identified in scope) and `broken` (checked URL failed) as candidates. These observations cannot establish buying intent. The release contains research observations. It does not provide contact lists.
4. Preserve monthly city totals. To support replication, publish the complete research database of source identifiers and check classifications, including non-candidates. IDs can be looked up externally. Merchant names, contact information and private review records are excluded.

[Scope and corrections](https://samjyw.github.io/restaurant-web-presence/methodology/) · [All cities](site/data/cities.json) · [Developer guide](https://samjyw.github.io/restaurant-web-presence/developers/)

For restaurant owners, [Porch & Paige’s restaurant website checklist](https://porchandpaige.com/guides/restaurant-website-checklist/?utm_source=github&utm_medium=referral&utm_campaign=restaurant_research&utm_content=checklist) covers menus, ordering and reservations.

## Use the data

Serve `site/` as the static root for a local reading copy. Run `node --test check.test.mjs` with Node 24 to check the data, citations, language selection and service safeguards. Reading reports requires no database.

Public JSON and local REST/MCP are available without a key. Run `node local.mjs` from this repository with Node 24. Use a second terminal for examples. The hosted listing service and remote MCP are not live.

```sh
curl "http://127.0.0.1:4183/v1/stats?city=dubai"
curl "http://127.0.0.1:4183/v1/research?query=Dubai%20monthly"
curl "https://samjyw.github.io/restaurant-web-presence/data/cities.json"
```

| Read-only route | Result |
| --- | --- |
| `GET /v1/cities` | Covered slugs, country codes and dates |
| `GET /v1/stats` | Full city samples and status counts |
| `GET /v1/research?query=Dubai%20monthly` | Deduplicated report links |
| `POST /mcp` | Stateless Streamable HTTP for compatible clients |

Choose one of `city`, comma-separated `cities`, ISO `country`, or `scope=all` for statistics.

Connect a local MCP client to `http://127.0.0.1:4183/mcp`. Call `list_cities` or `get_city_stats` for statistics. For citations use `search` with the original question, then `fetch` with a returned ID. Cite the returned report URL, publisher, language, denominator and cutoff.

## Attribution and corrections

The complete report-input database is available free of charge under [ODbL 1.0](site/licenses/ODbL-1.0.txt), including the selection and classification columns contributed by Porch & Paige. Download the ZIP above for the data, column definitions, source mapping and licences. Its directory contents retain their upstream terms, including [CC0](site/licenses/CC0-1.0.txt) for AllThePlaces.

See the [source notices and changes](site/licenses/NOTICE.txt), [ODbL 1.0](site/licenses/ODbL-1.0.txt), [CDLA Permissive 2.0](site/licenses/CDLA-Permissive-2.0.txt), [Apache 2.0](site/licenses/Apache-2.0.txt) and [Foursquare notice](site/licenses/Foursquare-NOTICE.txt). A source licence applies only to its relevant components.

Sources include [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and [Overture Maps Foundation Places and its upstream providers](https://docs.overturemaps.org/attribution/#places). Contact [Porch & Paige](https://porchandpaige.com/) privately with a city and record ID for corrections. Keep contact details out of public issues.
