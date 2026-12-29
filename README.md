# Nissan Inventory (LWH / ArcBest) 4.2

Question-first inventory app for Nissan engines and transmissions, https://nissan.logisticswarehouse.net. ArcBest approved it Dec 29 2026.

| File | What it is |
|---|---|
| `app.js` | Sign-in, loading, Ask, every tab, filters, Excel, reports, 4x6 tags, people |
| `voice.js` | "Hey Logistics": speak and talk back (browser speech, no cost) |
| `picture.js` | Play 90 days: every load as a truck |
| `scan.js` | Scan tab: walk the floor and check any tag. Uses `assets/js/scanner.js` and ZXing, same as CFMOTO |
| `scrap.js` | Scrap tab |
| `config.js` | Addresses of the two backends |
| `supabase/functions/nissan-hub` | Live units, 90 days of movement, activity notes. Same PINs and sessions as `customer-app-v3`, Nissan only |
| `supabase/sql/04_nissan_app_v4.sql` | `nissan_app_live()`, `nissan_app_moves()`: read-only, service role only |
| `supabase/sql/05_nissan_scrap_and_scan.sql` | `nissan_app_scrap()`, `nissan_app_unit()`: scrap history and one Control # back to Aug 2023, read-only |
| `supabase/sql/06_nissan_moves_fill_scrap.sql` | Current `nissan_app_moves()`: adds scrap loads BirdsEye's transaction list left out |
| `classic/` | The 3.1.5 app, still working at `/classic/` with the same PINs |

- Ask is not AI: it matches words it knows and answers from the live data. Questions show in People > Recent activity.
- History is the last 90 days. No cycle counts. Wooden crates (SO47S) are engine crates, not transmissions.
- The 4x6 tag has a barcode for every line and no bay. Bars are whole dots at 203 dpi.
- Reports builds the Excel files in the browser. "Units missing information" shows for LWH and Admin sign-ins only.
- Scan never changes inventory. The list lives on the device; units that don't match are written to People > Recent activity.
- "Marked scrap" means the vendor or bay name contains SCRAP.
- Scrap months and the 12-month share come from `nissan_units` (nightly). Months inside the last 90 days use the app's own count.
- If a scrap load is in `nissan_units` but its freight bill is not in `transaction_history`, the app adds it (from the nightly data). It drops off by itself once BirdsEye sends the load, so nothing counts twice. First case: 1207109, 169 units, Nov 25 2026.
- Every release: raise `?v=` in `index.html`, and `CACHE` and `V` in `sw.js`, to the same number.
- To go back to 3.1.5: revert the 4.1.0 commit.

Everything below describes 3.1.5 (`classic/`). Its database parts are still in use.

# Nissan Inventory - customer app v3

PIN-protected inventory PWA for Nissan units at Logistics Warehouse (bill-to ArcBest), hosted on GitHub Pages.
Logistics Warehouse branding in ArcBest colors (Deep Blue `#0D2E4A`, Teal `#3CAF96`, Inter + Oswald), the same look as the
ArcBest dock appointment app. Time, temperature and today's forecast in the header.

This is the **first app on the v3 customer template**. CFMoto (WHSE30, 8501 State Hwy 45) and ArcBest get their own copies:
separate repos, separate addresses, separate users. A PIN only ever sees its own customer's data.

## Tabs
| Tab | What it does |
|---|---|
| Dashboard | Find-anything search, units on hand, latest day in / out, by category, by origin (vendor), last 14 days, top items |
| Inventory | Smart search (below), every Nissan field, click a row for all fields + print its tag, Excel export, request a count |
| Items | Every item number with category, units, bays, oldest |
| Transactions | Loads and units in / out, by shipper / consignee, up to 92 days |
| Cycle Counts | Same as the Trane / Franklin apps (request, scan, review, results, schedules). Default is a scan-only unit check |
| 4x6 Tags | Scan or paste Control #s / Return Auths / serials / VINs / a receipt, preview, print one 4x6 label per unit |
| Users | Admins only: add people, change role, change PIN, remove, recent activity |

## Nissan fields (from birdseye `WSE_INV_Transactions`, same as the old Nissan sheet query)
| App label | WMS field | Supabase `current_inventory` |
|---|---|---|
| Control # | ControlNumber (LWH ID) | `pallet_id` |
| Return Auth | Comments | `customer_id` (the large barcode on the tag) |
| FCFS | LotNum | `lot_number` |
| Dealer Code | LotAdditional | `lot_additional` (added in current_inventory.sql 2.3) |
| Serial | Unique2 | `unique2` |
| Mileage | Unique3 | `unique3` |
| Chassis | `tbl_Nissan_ToKeep.Chassis_Number`, matched on item number | `nissan_part_map` (Sync-NissanPartMap.ps1) |
| Category | Engines if item starts 100/101/1F9/211/112/140/A0102/A0103/1100, COCOON if vendor COCOON, else Transmissions | worked out in `cust3_inventory` from the v3 config |
| VIN / Serial 2 / Receipt Note / Packaging | Unique7 / Unique8 / Unique5 / Unique6 | detail view + export only |

Labels, which columns show in the table (`detail: true` = detail view + export only), the tag layout and the word for one
tag ("unit") all live in **`cust_app_customers.v3`** for the customer, not in code. Change them there; no redeploy needed.

## Smart search
| Type this | You get |
|---|---|
| `jatco cocoon` | every unit where all the words match some field |
| a pasted list of Control #s, Return Auths, serials, VINs, receipts, items or bays | exact lookup of all of them, with the ones **not found** listed |
| `ctrl:` `ra:` `serial:` `vin:` `chassis:` `dealer:` `fcfs:` `miles:` `cat:` `vendor:` `area:` `item:` `bay:` `rcv:` `ref:` `desc:` | search one field |
| `bay:E0*` | wildcard |

## 4x6 tags
Each unit prints on its own 4 x 6 in page: Return Auth as a large Code 128 (falls back to the Control # and says so when there
is no Return Auth), the Control # as a second barcode, bay, then Item, Category, Chassis, Serial, Dealer Code, FCFS, Received.
Print dialog: the label printer, paper 4 x 6 in, margins None, scale 100%. Use **Print a test tag** first. Every print is logged.
JsBarcode is bundled in `assets/js/` so tags still print if the CDN is blocked.

## How it fits together
| Piece | Where |
|---|---|
| PWA (this repo) | GitHub Pages |
| `customer-app-v3` edge function | Supabase LWH Companion. PIN sign-in, sessions, roles, user management, all reads. Source: `supabase/functions/customer-app-v3` |
| `cust3_*` SQL functions, `nissan_part_map`, `admin` role | Supabase. Source: `supabase/sql/01_cust3_backend.sql` |
| Cycle counts | the shared `cc_*` functions (unchanged; admins act as LWH) |
| Inventory | hourly `RunInventoryPipeline.ps1` on the LWH Companion PC (`current_inventory.sql` 2.3 adds Dealer Code, 2.4 adds each unit's Bill-To Ref and inbound shipper) |
| Chassis | `powershell/Sync-NissanPartMap.ps1` -> `C:\LWHCompanion\NissanPartMap\`. Double-click `Run-NissanPartMap.cmd` after tbl_Nissan_ToKeep changes, or `Schedule-NissanPartMap-Daily.cmd` once for 5:15 AM daily |

Franklin and Trane stay on the v2 `customer-app` function; nothing here changes them.

## Unit history (optional for Nissan)
The History tab is on for CFMoto. To turn it on for Nissan: back-fill with
`Sync-UnitHistory.ps1 -Customers "CFMOTO,NISSAN" -Backfill` (large: about 400k units since 2023), then set
`features.unit_history` to true in Nissan's v3 config.

## Roles
- **Customer**: inventory, items, transactions, tags, count requests and results.
- **LWH**: also runs, reviews and closes cycle counts.
- **Admin**: LWH + the Users tab. PINs are exactly 6 digits, unique within the app, not all one digit or in a row.
  The app always keeps at least one admin. Changing someone's role or PIN signs them out.

## Making the CFMoto (or ArcBest) app
1. Copy this repo (new repo, e.g. `LWH_CFMoto_Inventory`). Change `config.js` (customer code, title, fileBase), `manifest.json` and the icons.
2. In Supabase add the customer row to `cust_app_customers` with its `v3` config: columns (Franklin-style for CFMoto),
   `terms` (`pallet`), `tag`, `features` (`cycle_counts`, `tags`, `user_admin`). Leave out `chassis_map` and `category`.
3. Add WHSE30 to `cust_app_locations` so it shows by name.
4. Add the new site's address to `ALLOWED_ORIGINS` in `customer-app-v3` and redeploy.
5. Add the first admin (SQL once, or an LWH admin adds them in the app).

## Version
3.1.5 (2026-12-25): Transactions could look empty when the browser filled a saved sign-in name into the search box. Search
boxes now refuse autofill, the PIN has its own sign-in form, and Transactions has a Clear search button.

3.1.0 (2026-11-28). Bump `CACHE` in `sw.js` on every release so phones pick up the new files.
