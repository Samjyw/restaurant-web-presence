# Restaurant Web Presence

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-samjyw-restaurant-web-presence-ef78db1c/badge.svg)](https://www.tensorblock.co/mcp/servers/github-samjyw-restaurant-web-presence-ef78db1c)

Restaurant website coverage across 11 cities in five countries, published by [Porch & Paige](https://porchandpaige.com/?utm_source=github&utm_medium=referral&utm_campaign=restaurant_research&utm_content=readme).

[Explore city counts](https://research.porchandpaige.com/explore/) · [Read the reports](https://research.porchandpaige.com/) · [JSON for AI tools](https://raw.githubusercontent.com/Samjyw/restaurant-web-presence/main/site/library.json) · [Download the research database](site/data/2026-12/research-inputs.zip)

[Try the live API](https://api.porchandpaige.com/v1/stats?city=albuquerque) · [AI client setup](https://research.porchandpaige.com/developers/) · [Candidate sample](https://api.porchandpaige.com/v1/candidates?city=albuquerque&limit=5)

## Does a blank directory field mean a restaurant has no website?

In Dubai, Porch & Paige found a working independent website or chain coverage for **1,844 of 9,274** sampled restaurant records with blank website fields (**19.9%**) as of 14 December 2026 at 18:55:49 UTC. Independent sites accounted for 622 records and chain websites for 1,222. The denominator includes 4,335 expired checks.

Across 11 cities, Porch & Paige found website evidence for **5,702 of 19,324** blank-field records (**29.5%**) at the same cutoff. This pooled sample includes 4,488 expired and 403 unchecked records. The remaining records cannot all be classified as restaurants without websites.

[Dubai report in English](https://research.porchandpaige.com/reports/2026-12/dubai/) · [العربية](https://research.porchandpaige.com/reports/2026-12/dubai/ar/) · [Machine-readable evidence](site/data/2026-12/cities.json) · [Table of counts](site/data/2026-12/counts.csv)

To reproduce the result, select `city=dubai` from the JSON. Divide the sum of `blank.working` and `blank.chain` by the sum of every count in `blank`. Cite the city, cutoff, sample definition and Porch & Paige. The current month can change. Cite the Git commit for an exact version.

[AI reading guide](https://research.porchandpaige.com/llms.txt) · [Sitemap](https://research.porchandpaige.com/sitemap.xml)

## What we measure

The published sample covers 32,511 directory records in 11 cities in Brazil, Italy, Saudi Arabia, the UAE and the US. It describes the locations we observed. Directory coverage, unresolved matches and check dates vary by city.

1. Check the original directory sample against OpenStreetMap boundaries. This removes outlying records without adding locations outside the original sampling area. Riyadh uses the governorate polygon. Count each location ID once per city. Drop records removed from the source. For the blank-field analysis, use the last imported version of each original source ID and require that every recorded website field be empty.
2. Take the latest observation at the cutoff. Check the listed URL, restaurant identity and chain coverage. Social profiles and delivery listings alone do not establish an independent website. Separate uncertain matches, excluded records, expired results and unchecked locations.
3. Count current `missing` (no independent site identified in scope) and `broken` (checked URL failed) as candidates. These observations cannot establish buying intent. The release contains research observations. It does not provide contact lists.
4. Preserve monthly city totals. To support replication, publish the complete research database of source identifiers and check classifications, including non-candidates. IDs can be looked up externally. Merchant names, contact information and private review records are excluded.

[Scope and corrections](https://research.porchandpaige.com/methodology/) · [All cities](site/data/cities.json) · [Developer guide](https://research.porchandpaige.com/developers/)

For restaurant owners, [Porch & Paige’s restaurant website checklist](https://porchandpaige.com/guides/restaurant-website-checklist/?utm_source=github&utm_medium=referral&utm_campaign=restaurant_research&utm_content=checklist) covers menus, ordering and reservations.

## Use the data

[Official MCP Registry record](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.Samjyw%2Frestaurant-web-presence/versions/latest) · [Setup and query examples](https://research.porchandpaige.com/developers/)

Glama lists the [local MCP server](https://glama.ai/mcp/servers/Samjyw/restaurant-web-presence) and tracks [remote connector health](https://glama.ai/mcp/connectors/io.github.Samjyw/restaurant-web-presence).

Serve `site/` as the static root for a local reading copy. Run `node --test check.test.mjs` with Node 24 to check the data, citations, language selection and service safeguards. Reading reports requires no database.

Use **https://api.porchandpaige.com/mcp** with Streamable HTTP, no account and no API key. In a browser use the [service index](https://api.porchandpaige.com/). The MCP endpoint accepts POST.

```sh
codex mcp add restaurant-web --url https://api.porchandpaige.com/mcp
curl "https://api.porchandpaige.com/v1/stats?city=dubai"
curl "https://api.porchandpaige.com/v1/research?query=Dubai%20monthly"
curl "https://api.porchandpaige.com/v1/candidates?cities=dubai,riyadh&limit_per_city=2&include=all"
curl "https://research.porchandpaige.com/data/cities.json"
```

| Read-only route | Result |
| --- | --- |
| `GET /v1/cities` | Covered slugs, country codes and dates |
| `GET /v1/stats` | Full city samples and status counts |
| `GET /v1/research?query=Dubai%20monthly` | Deduplicated report links |
| `GET /v1/document?id=2026-12-dubai-en` | Full text with canonical URL |
| `GET /v1/candidates` | Paginated source IDs and website observations |
| `POST /mcp` | Stateless Streamable HTTP for compatible clients |

Choose one of `city`, comma-separated `cities`, ISO `country`, or `scope=all` for statistics.

Use `search_candidates` with the same geography options. Filter by `website=broken` or `website=missing`. Add optional fields with `include=blank,channel`. Each page contains 20 results by default, up to 100. Set `limit_per_city` to cap each city. Snapshot order is city then ID. Per-record check times and contact information are unavailable. Send `next_cursor` as `cursor` with the same filters within 30 minutes. Restart on HTTP 410. The service allows 60 requests per minute per IP at each Cloudflare location. Use the static downloads for bulk analysis.

Run `node local.mjs` with Node 24 for local access. Reproduce the candidate index with `python prepare.py` using Python 3 and the published ZIP. Connect a local MCP client to `http://127.0.0.1:4183/mcp`. Call `list_cities` or `get_city_stats` for statistics. For citations use `search` with the original question, then `fetch` with a returned ID. Cite the returned report URL, publisher, language, denominator and cutoff.

## Code licence and security

The [MIT licence](LICENSE-MCP) covers the public server implementation in `service.mjs` and `local.mjs` only. Data, third-party materials, research text, site assets, names, logos and other files remain outside that grant. See the data terms below. Report security concerns privately to [Porch & Paige](mailto:hello@porchandpaige.com) without posting credentials or personal data in a public issue.

## Attribution and corrections

The complete report-input database is available free of charge under [ODbL 1.0](site/licenses/ODbL-1.0.txt), including the selection and classification columns contributed by Porch & Paige. Download the ZIP above for the data, column definitions, source mapping and licences. Its directory contents retain their upstream terms, including [CC0](site/licenses/CC0-1.0.txt) for AllThePlaces.

See the [source notices and changes](site/licenses/NOTICE.txt), [ODbL 1.0](site/licenses/ODbL-1.0.txt), [CDLA Permissive 2.0](site/licenses/CDLA-Permissive-2.0.txt), [Apache 2.0](site/licenses/Apache-2.0.txt) and [Foursquare notice](site/licenses/Foursquare-NOTICE.txt). A source licence applies only to its relevant components.

Sources include [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and [Overture Maps Foundation Places and its upstream providers](https://docs.overturemaps.org/attribution/#places). Contact [Porch & Paige](https://porchandpaige.com/) privately with a city and record ID for corrections. Keep contact details out of public issues.
