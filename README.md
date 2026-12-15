# Restaurant Web Presence

An open research project by [Porch & Paige](https://porchandpaige.com/) about how diners find restaurant websites. This working title may change. **Private staging build.** Public endpoints and individual listings are pending release checks.

## Does a blank directory field mean a restaurant has no website?

In Dubai, **1,844 of 9,274** sampled location records with blank website fields had current evidence of a working site (622) or coverage by a chain (1,222). That is **19.9%** at the 14 December 2026, 18:55:49 UTC cutoff. The denominator includes 4,335 expired checks. The remaining records cannot all be called restaurants without websites.

[Dubai report in English](site/reports/2026-12/dubai/index.html) · [العربية](site/reports/2026-12/dubai/ar/index.html) · [Machine-readable evidence](site/data/2026-12/cities.json) · [Table of counts](site/data/2026-12/counts.csv)

To reproduce the result, select `city=dubai` from the JSON. Divide the sum of `blank.working` and `blank.chain` by the sum of every count in `blank`. Cite the city, cutoff, sample definition and Porch & Paige. The current month can change. Cite the Git commit for an exact version.

## What we measure

The initial sample covers 32,691 directory records in 11 cities in Brazil, Italy, Saudi Arabia, the UAE and the US. It describes the locations we observed. Directory coverage, unresolved matches and check dates vary by city.

1. Restrict directory records to the city boundary. Count each location ID once per city. Drop records removed from the source. For the blank-field analysis, use the last imported version of each original source ID and require that every recorded website field be empty.
2. Take the latest observation at the cutoff. Check the listed URL, restaurant identity and chain coverage. Social profiles and delivery listings alone do not establish an independent website. Separate uncertain matches, excluded records, expired results and unchecked locations.
3. Count current `missing` (no independent site identified in scope) and `broken` (checked URL failed) as candidates. These observations cannot establish buying intent. The downloadable subset also requires source clearance and respects withdrawals.
4. Preserve monthly city totals and publish only current approved listings through the service. Never place a directory dump or a list of businesses in this repository.

[Scope and corrections](site/methodology/index.html) · [All cities](site/data/cities.json) · [Developer guide](site/developers/index.html)

## Use the data

Serve `site/` as the static root for a local reading copy. Run `node --test check.test.mjs` with Node 24 to check the data, citations, language selection and service safeguards. Reading reports requires no database.

The examples below assume the local service is running. The planned research host is `research.porchandpaige.com`. The planned API host is `api.porchandpaige.com`. Both hosts must be verified before release.

```sh
curl "http://127.0.0.1:4182/v1/stats?city=dubai"
curl "http://127.0.0.1:4182/v1/leads?country=US&website=broken&limit_per_city=5&limit=10"
curl "http://127.0.0.1:4182/v1/download?city=albuquerque&range=city&format=csv"
```

| Read-only route | Result |
| --- | --- |
| `GET /v1/cities` | Covered slugs, country codes and dates |
| `GET /v1/stats` | Full city samples and status counts |
| `GET /v1/leads` | Current candidates ordered by latest check, then ID |
| `GET /v1/leads/{id}` | Current details or 404 |
| `GET /v1/download` | CSV or JSON for `page`, `results`, `all` matches without the city cap, or a whole `city` |
| `GET /v1/research?query=Dubai%20monthly` | Deduplicated report links |
| `POST /mcp` | Stateless Streamable HTTP for compatible clients |

Choose one of `city`, comma-separated `cities`, ISO `country`, or `scope=all`. Use `website=missing|broken`, exact cuisine terms, `has_instagram`, `has_facebook` or `has_phone` to filter. Request columns separately with `include=address,phone,instagram,facebook,ordering_urls,sources`. Missing fields stay nullable.

`limit` defaults to 20 and allows up to 100. Optional `limit_per_city` selects up to 500 per city before pagination. Pass the same filters with `cursor=<next_cursor>` for up to 30 minutes. Eligibility and fields are checked again while order is held. Counts reflect the original selection. Restart after HTTP 410. Respect Retry-After on 429. Dates accept UTC dates or a lookback like `7d`. `new_since` excludes the launch batch and locations known before launch. `relisted_since` filters by re-entry. `checked_since` filters by verification time.

Connect a local MCP client to `http://127.0.0.1:4182/mcp` without a key. Call `list_cities`, `get_city_stats`, `search_leads`, `get_lead` or `get_download` for data. For citations, use `search` with the original question, then `fetch` with the returned ID. Quote the returned URL, language and cutoff. For example, ask “How many Dubai records with a blank website field had evidence of a working or chain site in December 2026?” Only cite what that report supports.

## Attribution and corrections

For release-mode listing responses, retain the `source.licence_texts` object with the data. CSV exports carry file-level notices in additional columns on the first record. Use a CSV parser that supports quoted multiline fields. Keep those notices when splitting or sorting an export. Local development fixtures do not carry release clearance.

See the [source notices and changes](site/licenses/NOTICE.txt), [ODbL 1.0](site/licenses/ODbL-1.0.txt), [CDLA Permissive 2.0](site/licenses/CDLA-Permissive-2.0.txt), [Apache 2.0](site/licenses/Apache-2.0.txt) and [Foursquare notice](site/licenses/Foursquare-NOTICE.txt). A source licence applies only to its relevant components. The staging repository contains aggregates only.

Sources include [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and [Overture Maps Foundation Places and its upstream providers](https://docs.overturemaps.org/attribution/#places). Upstream terms apply independently. This preview grants no blanket redistribution licence. Contact [Porch & Paige](https://porchandpaige.com/) privately with a city and record ID for corrections. Keep contact details out of public issues.
