# PETRONAS Arbitrage Dashboard v6 — Data, Calculations & Sources

Compiled 6 Dec 2026. Every number in the v6 dashboard traces to a row below.
Raw tables live in `data/*.csv`; downloaded source documents live in `sources/`.

**Reliability labels**
- **PRIMARY**: the publisher's own filing, tariff or statistics (EIA, CER/FERC tariffs, company MD&A).
- **SECONDARY**: a news or broker report of a market print (BOE Report, EnergyNow, newsletters). Verify before external use.
- **PLACEHOLDER**: no public number found. The team must supply a quote, tariff or target.

---

## 1. What the dashboard calculates

All values are US$ per barrel. Crude prices are expressed as a differential to WTI.

| # | Calculation | Formula |
|---|---|---|
| 1 | Purchase price at Hardisty | `WTI + Hardisty diff` (diff is negative) |
| 2 | Sale price at destination | `WTI + destination diff` |
| 3 | **Location spread** (gross opportunity) | `destination diff − Hardisty diff` |
| 4 | Line loss | `loss % × sale price` |
| 5 | Financing | `purchase price × rate × transit days / 365` |
| 6 | **Total logistics cost** | `toll + terminal + other + line loss + financing` |
| 7 | **Net arbitrage margin** | `location spread − total logistics cost` |
| 8 | Verdict | green ≥ hurdle; amber 0 to hurdle; red < 0 |
| 9 | **Required sale diff** ("what the buyer must pay") | `Hardisty diff + total cost + hurdle`. Used where no destination price is public. |
| 10 | Break-even Hardisty diff | the Hardisty diff at which margin = hurdle |
| 11 | Monthly profit | `margin × b/d × 365 / 12` |
| 12 | 3-2-1 crack spread | `(2 × gasoline + 1 × diesel) × 42 / 3 − crude` ($/gal × 42 = $/bbl) |

Why both #7 and #9: in an efficient market, destination prices tend to equal the Hardisty price plus the cheapest toll, so a positive margin appears only when prices dislocate. Where we do not have a real destination price, inventing one would fake the answer. The dashboard instead shows the price a buyer must pay (#9), which is the number to take to Flint Hills, BP or Valero.

---

**Buyer bid (v6 input):** where a refinery quotes a price, enter it as $/bbl over Hardisty in the trade panel. It then replaces the market price (Gulf routes) or the 'bid required' placeholder (Midwest / Cushing routes) for that route everywhere: the chart, the map panel and the trade detail. The bid applies per pipeline route, so a bid entered for Whiting also applies to Lemont and Detroit (same Chicago-area route).

## 2. Market prices

### 2a. WTI (Cushing spot), monthly. PRIMARY
Source **EIA-RWTC**: EIA Cushing WTI spot, monthly, released 2 Dec 2026. https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=RWTC&f=M
Mirror: FRED MCOILWTICO, https://fred.stlouisfed.org/series/MCOILWTICO. The values are identical.
Full series Jan 2025 – Nov 2026 is in `data/wti_monthly.csv`. Latest: **Nov 2026 = $89.38**, Oct 2026 = $102.07.

Latest daily close: **$84.71 on 3 Dec 2026** (EIA-TIE-1204, below).

### 2b. Quarterly benchmarks: WCS Hardisty, WCS Nederland, crack spreads. PRIMARY
Source **CVE-Q3-26**: Cenovus Energy Q3 2026 MD&A (dated 3 Nov 2026), "Selected Benchmark Prices and Exchange Rates", p. 9.
https://www.sec.gov/Archives/edgar/data/0001475260/000147526026000041/q32026managementsdiscussio.htm

| Period | WTI | WCS Hardisty | WTI–WCS Hardisty | WCS Nederland | WTI–WCS Nederland | Chicago 3-2-1 | Group 3 3-2-1 |
|---|---|---|---|---|---|---|---|
| Q3 2025 | 64.93 | 54.54 | 10.39 | 62.58 | 2.35 | 24.24 | 23.72 |
| Q2 2026 | 92.79 | 78.12 | 14.67 | 87.36 | 5.43 | 46.54 | 41.45 |
| Q3 2026 | 85.79 | 71.90 | 13.89 | 80.25 | 5.54 | 59.43 | 62.08 |
| 9M 2026 | 83.50 | 69.26 | 14.24 | 77.61 | 5.89 | 41.17 | 40.23 |

Notes:
- **Gulf Coast location spread (Nederland − Hardisty):** Q3 25 = 8.04 · Q2 26 = 9.24 · Q3 26 = 8.35.
- Cenovus's WTI averages differ slightly from EIA monthly averages (Q3 26: 85.79 vs 87.22). Mix the two only with this noted.
- Corroborating Q3 2026 Hardisty differentials: Baytex US$13.88, CNRL US$13.86 (Q3 2026 MD&As on SEC EDGAR).

### 2c. Recent WCS differential prints. Mixed reliability
| Date | Location | Delivery | Diff to WTI | Source | Reliability |
|---|---|---|---|---|---|
| 21 Sep 2026 | Hardisty | prompt | −21.35 | **SP-0921** S&P Global Platts, https://www.spglobal.com/energy/en/news-research/latest-news/crude-oil/092126-wcs-crude-discounts-widen-on-major-refinery-works-reduced-pipeline-capacity | PRIMARY |
| 2 Oct 2026 | Hardisty | Nov | −24.65 | **BOE-1002** CalRock via https://boereport.com/2026/10/02/discount-on-western-canada-select-widens-58/ | SECONDARY |
| 15 Oct 2026 | Hardisty | Nov | −26.40 | **BOE-1015** CalRock via https://boereport.com/2026/10/15/discount-on-western-canada-select-widens-again-4/ | SECONDARY |
| late Oct 2026 | **Houston** | prompt | −23.00 ("all-time wide") | **INV-WCS** https://uk.investing.com/news/stock-market-news/western-canada-select-discount-to-wti-widens-to-2660-a-barrel-93CH-4979054 | SECONDARY, verify |
| early Nov 2026 | Hardisty | Dec | as wide as −31.00 | **EN-1111** https://energynow.ca/2026/11/discount-on-western-canada-select-widens-59/ | SECONDARY |
| 12 Nov 2026 | Hardisty | Dec | **−26.60** | **EN-1111** (CalRock) | SECONDARY |

**The dashboard's "Latest" scenario uses −26.60 (Dec delivery).** That is ~$12.70 wider than the Q3 average and ~$5 wider than the −21.35 used in v5.

No free monthly WCS series was found. The Alberta Economic Dashboard URL returned 404. **Action:** get monthly or daily WCS Hardisty, WCS Houston and WCS Cushing from Marex/LSEG (the client-proposed source) or Argus/Platts, then load them via the dashboard's CSV import.

### 2d. Refined products & Gulf Coast crack spread (daily). PRIMARY
Source **EIA-TIE-xxxx**: EIA "Today in Energy" daily prices. Close date = the prior business day of each page.
- 1102: https://www.eia.gov/todayinenergy/prices.php?date=20261102 (close 30 Oct)
- 1110: https://www.eia.gov/todayinenergy/prices.php?date=20261110 (close 9 Nov)
- 1127: https://www.eia.gov/todayinenergy/prices.php?date=20261127 (close 25 Nov)
- 1204: https://www.eia.gov/TODAYinENERGY/prices.php (close 3 Dec)

| Close | WTI | Brent | LLS | RBOB Gulf $/gal | ULSD Gulf $/gal | Gulf 3-2-1 (vs LLS) $/bbl |
|---|---|---|---|---|---|---|
| 30 Oct | 107.56 | 120.15 | 110.56 | 3.17 | 4.78 | 45.11 |
| 9 Nov | 90.40 | 91.03 | 92.40 | 2.50 | 4.15 | 35.77 |
| 25 Nov | 84.02 | 98.14 | 86.62 | 2.36 | 3.62 | 30.10 |
| 3 Dec | 84.71 | 99.52 | 88.34 | 2.40 | 3.42 | 26.84 |

Chicago product prices are **not** in the EIA daily table. The Chicago crack figure comes from Cenovus quarterly data only.

**Reading:** crack spreads were very wide in Q3 2026 (Chicago 59, Group 3 62), so refiners could afford crude. They have fallen sharply since, from Gulf 45 to 27 between 30 Oct and 3 Dec, which weakens refiners' willingness to pay up for heavy barrels.

---

## 3. Pipeline tolls (heavy crude, US$/bbl)

Source **CAPP-1126**: CAPP, *Canadian Oil and Gas Export Infrastructure*, November 2026, slide 15 "WCSB Oil Export Pipeline Tolls". Copy in `sources/CAPP_Export_Infrastructure_Nov2026.pdf` with text in `sources/..._text.txt`.
https://www.capp.ca/wp-content/uploads/2026/12/canadian-oil-and-gas-export-infrastructure.pdf
CAPP assumes 0.73 US$/C$ and rounds to the nearest 5¢. Its footnotes: i = 10–14 yr committed, ii = 20-yr committed, iv = International Joint Tariff; otherwise uncommitted.

| From → To | Pipeline | Toll | Basis | Used for route |
|---|---|---|---|---|
| Hardisty → Chicago | Enbridge Mainline/Lakehead | **4.22** | IJT | C1 Chicago area |
| Hardisty → Cushing | Enbridge (Mainline + Flanagan South) | **8.07** | IJT | C3 Cushing |
| Hardisty → Cushing | Keystone | 13.90 | uncommitted | (alt. C3) |
| Hardisty → Wood River | Enbridge/Mustang/Capwood | **6.38** | IJT | C6 first leg (proxy to Patoka) |
| Hardisty → Wood River | Keystone | 12.60 | uncommitted | — |
| Hardisty → Wood River | Express/Platte | 7.15 | committed 10–14 yr | — |
| Hardisty → USGC | Enbridge/Flanagan South/Seaway | **10.38** | IJT | C4 Houston/Freeport |
| Hardisty → USGC | Keystone | **15.80** | 20-yr committed | C5 Nederland |
| Edmonton → Westridge | Trans Mountain | 10.25 | uncommitted, excl. port fees | (export, out of scope) |

Other legs:
| Leg | Toll | Source | Reliability |
|---|---|---|---|
| Hardisty → Clearbrook (Enbridge Mainline) | **1.87** | **ENB-MAINLINE**: Oct 1 2026 heavy rates C$8.5360/m³ + US$5.6607/m³ (carried from v5), converted at 1.40 CAD/USD and 6.28981 bbl/m³. Tariff index: https://www.enbridge.com/Projects-and-Infrastructure/For-Shippers/Tariffs | PRIMARY (verify the v5 rate against the current tariff) |
| Kerrobert → Clearbrook | 1.64 | same | same |
| Edmonton → Clearbrook | 2.06 | same | same |
| Clearbrook → Pine Bend (Minnesota Pipe Line) | **0.85** | **MPL-2019**: FERC No. 14.11.0, effective 1 Aug 2019, https://www.fhr.com/getmedia/9dee9d56-3517-4b9d-917f-0f473f69a0ff/FERC-No-14-11-0-Rates-%28Effective-August-1-2019%29.pdf | **PLACEHOLDER**: a 2019 rate; no current rate found |
| Patoka → St. James (Capline) | **4.98** | **CAPLINE-2170**: Marathon Pipeline shipper page, FERC 2.17.0 eff. 1 Jul 2026, https://www.marathonpipeline.com/Shippers/ | PRIMARY (rate class not specified) |
| Patoka → St. James (Capline, proposed 2027 committed) | 1.50 | **CAPLINE-2027**: $1.25 + $0.25 viscosity fee, 10-yr ≥75 kb/d heavy, eff. 1 Jan 2027, https://www.plainview-energy.com/p/capline-pipeline-slashes-committed | SECONDARY (newsletter) |

Context: the Enbridge Mainline Tolling Settlement (2021, runs through end-2028) set Hardisty→Chicago heavy at about US$4.63 including the Line 3 surcharge. https://www.enbridge.com/media-center/news/details?id=123768&lang=en

---

## 4. Route assumptions used in v6

| Route | Path | Toll used | Destination price | Days |
|---|---|---|---|---|
| C1 Chicago area | Hardisty → Mainline/Lakehead | 4.22 (CAPP) | **PLACEHOLDER**: no public WCS Chicago | 12 |
| C2 Pine Bend | Hardisty → Mainline → Clearbrook → MPL | 1.87 + 0.85 = 2.72 | **PLACEHOLDER**: Flint Hills bid needed | 10 |
| C3 Cushing | Hardisty → Mainline + Flanagan South | 8.07 (CAPP) | **PLACEHOLDER**: WCS Cushing (ICE/Argus) | 12 |
| C4 Houston / Freeport | Hardisty → Mainline/FS/Seaway | 10.38 (CAPP) | WCS Nederland proxy (Cenovus) | 22 |
| C5 Nederland / Port Arthur | Hardisty → Keystone (committed) | 15.80 (CAPP) | WCS Nederland (Cenovus) | 22 |
| C6 Garyville via Capline | Hardisty → Wood River (6.38) + Capline (4.98) | 11.36 (composite; Wood River→Patoka leg not included) | WCS Nederland proxy | 25 |

## 5. Still placeholders (owner)
- Terminal & gathering $0.50, other variable $0.50, line loss 0.2%: confirm per tariff and terminal (team).
- Financing 6%/yr and hurdle $1.00/bbl: **PETRONAS treasury / management**.
- Destination heavy prices for Chicago, Cushing, Patoka, Pine Bend: **Marex/LSEG, Argus or buyer bids**.
- Current Minnesota Pipe Line rate: request from Flint Hills / FERC eLibrary.
- Transit days: pipeline scheduling.

## 6. Headline findings from the sourced data
1. **The Gulf Coast arbitrage is closed on the averages.** Nederland − Hardisty was $8.04–9.24 in Q3 25–Q3 26. The cheapest Gulf toll is $10.38 before other costs, so the margin is about −$3/bbl.
2. **The latest Hardisty discount (−26.60) is much wider than Q3 (−13.89).** But the late-Oct Houston print (−23) suggests the Gulf weakened too, so a wider Hardisty discount alone does not open the trade.
3. **The short northern routes need the smallest buyer premium.** Pine Bend costs about $2.7 toll plus ~$1.5 other, so a buyer paying about Hardisty + $5 clears a $1 hurdle. That is the specific ask for Flint Hills.
4. **Crack spreads are falling fast** (Gulf 3-2-1 down 40% in five weeks), so refiners' appetite to pay a premium is fading.
