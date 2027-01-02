# Restaurant Web Presence

**Free restaurant website dataset, REST API and MCP server** by [Porch & Paige](https://porchandpaige.com/research/?utm_source=github&utm_medium=referral&utm_campaign=restaurant_research&utm_content=readme). Compare independent websites, chain coverage and failed URL checks in **74,616 directory records across 24 areas in five countries**. No signup or API key.

[Explore the data](https://research.porchandpaige.com/explore/) · [City reports](https://research.porchandpaige.com/) · [CSV counts](https://research.porchandpaige.com/data/2027-01/counts.csv) · [JSON](https://research.porchandpaige.com/data/cities.json) · [Full inputs (ZIP)](https://research.porchandpaige.com/data/2027-01/research-inputs.zip)

## Try a comparison

[Open Los Angeles and San Francisco in your browser](https://api.porchandpaige.com/v1/stats?cities=los-angeles,san-francisco) or run either command below.

```sh
curl "https://api.porchandpaige.com/v1/stats?cities=los-angeles,san-francisco"
codex mcp add restaurant-web --url https://api.porchandpaige.com/mcp
```

Ask your connected assistant *“Compare blank website fields in Los Angeles and San Francisco. Show each denominator and cite the December 2026 reports.”* [MCP setup](https://research.porchandpaige.com/developers/) · [AI reading guide](https://research.porchandpaige.com/llms.txt) · [Report text as JSON](https://research.porchandpaige.com/library.json)

**Star this repository** to find the data and examples again. Use **Watch → Custom → Releases** for release announcements.

## Research questions

- [New York City study · How often do blank directory fields hide working restaurant websites?](https://research.porchandpaige.com/studies/new-york-city-restaurant-websites/) · [Run a live example](https://research.porchandpaige.com/developers/#try)
- [How many restaurant records have a website in each city?](https://research.porchandpaige.com/studies/restaurant-website-statistics/) · [Los Angeles vs. San Francisco](https://research.porchandpaige.com/studies/los-angeles-vs-san-francisco/)
- [How can I find restaurants without websites?](https://research.porchandpaige.com/guides/find-restaurants-without-websites/) · [Failed website checks](https://research.porchandpaige.com/guides/find-restaurants-with-broken-websites/) · [Prompts for AI clients](https://research.porchandpaige.com/guides/find-businesses-without-websites-ai/)
- [Do empty website fields predict missing sites?](https://research.porchandpaige.com/studies/missing-website-fields/) · [Social, ordering and directory links](https://research.porchandpaige.com/studies/restaurant-social-media-presence/)

## January 2027 additions

| Area | Sample | Checked at least once | No independent site found | Failed | Candidates |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Chicago](https://research.porchandpaige.com/reports/2027-01/chicago/) | 5,322 | 1,888 | 350 | 5 | 355 |
| [Philadelphia](https://research.porchandpaige.com/reports/2027-01/philadelphia/) | 1,931 | 724 | 167 | 2 | 169 |
| [Boston](https://research.porchandpaige.com/reports/2027-01/boston/) | 1,642 | 634 | 79 | 3 | 82 |
| [Seattle](https://research.porchandpaige.com/reports/2027-01/seattle/) | 2,702 | 537 | 174 | 1 | 175 |
| [Atlanta](https://research.porchandpaige.com/reports/2027-01/atlanta/) | 1,249 | 415 | 46 | 2 | 48 |

The January edition carries forward December observations for the other areas. Ask MCP for `list_cities` or check [live coverage](https://api.porchandpaige.com/v1/cities) before quoting an area count. [Find restaurant POI data and reproduce the blank-field analysis](https://research.porchandpaige.com/studies/restaurant-poi-data/).

[Restaurant website services by Porch & Paige](https://porchandpaige.com/websites-for-restaurants/?utm_source=github&utm_medium=referral&utm_campaign=restaurant_research&utm_content=readme)

## December 2026 expansion

| New sample and report | Records | Checked at least once | Candidates |
| --- | ---: | ---: | ---: |
| [New York City, NY](https://research.porchandpaige.com/reports/2026-12/new-york-city/) | 16,276 | 8,901 | 2,099 |
| [Los Angeles, CA](https://research.porchandpaige.com/reports/2026-12/los-angeles/) | 5,780 | 3,659 | 545 |
| [San Francisco, CA](https://research.porchandpaige.com/reports/2026-12/san-francisco/) | 3,372 | 1,842 | 440 |
| [Greater Miami outside Miami city, FL](https://research.porchandpaige.com/reports/2026-12/greater-miami/) | 2,105 | 1,406 | 111 |
| [Miami, FL](https://research.porchandpaige.com/reports/2026-12/miami/) | 585 | 543 | 28 |
| [Asheville, NC](https://research.porchandpaige.com/reports/2026-12/asheville/) | 427 | 377 | 16 |

[Explore New York City](https://research.porchandpaige.com/explore/?city=new-york-city) or [query NYC via REST](https://api.porchandpaige.com/v1/stats?city=nyc). The city sample includes 2,078 records without an identified independent site and 21 failed URL checks. Another 7,375 records remain unchecked. The 2,099 candidates are the initial sample for this city.

The `greater-miami` sample excludes source IDs in `miami`. [Request both](https://api.porchandpaige.com/v1/stats?cities=miami,greater-miami) to cover all 2,690 records. Across the complete dataset, 53,353 records have at least one check and 7,999 qualify as candidates. [Inspect five observations](https://api.porchandpaige.com/v1/candidates?city=los-angeles&limit=5).

## Does a blank directory field mean a restaurant has no website?

Porch & Paige found an independent website or chain coverage for **15,354 of 38,678** records with a blank website field (**39.7%**). The denominator includes 4,754 expired checks and 2,432 unchecked records. The remainder cannot be counted as restaurants without websites. Sample cutoffs range from 14 December 2026 to 2 January 2027.

For Los Angeles, add 1,008 independent sites and 705 chain sites, then divide by 3,239 blank-field records to get **52.9%**. In San Francisco the same calculation gives **57.0%** (1,025 of 1,799).

To reproduce a percentage from [the data](site/data/2027-01/cities.json), divide `blank.working + blank.chain` by the sum of **all** counts in `blank`. For a pooled estimate sum the counts across areas before dividing. Cite Porch & Paige, the dated report, cutoff and denominator. The current month can change. Include the commit for an exact version.

## What we measure

The published sample covers 74,616 directory records in 24 areas in Brazil, Italy, Saudi Arabia, the UAE and the US. It describes the locations we observed. Directory coverage, unresolved matches and check dates vary by city.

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
