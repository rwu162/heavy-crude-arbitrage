# Canada–U.S. Heavy Crude Arbitrage Dashboard

**▶ Open the dashboard: https://rwu162.github.io/heavy-crude-arbitrage/**

A screening tool for Canadian heavy crude moving to U.S. refineries. It answers one question: **is the price gap between Hardisty and the refinery bigger than the cost to get there?**

Built entirely on public data. Figures are indicative: they are not bids, offers or netbacks.

## Open it

- **Live:** https://rwu162.github.io/heavy-crude-arbitrage/
- **Locally:** open `PETRONAS_Dashboard_v6.html` in a browser. No server is needed.

## Tabs

| Tab | What it does |
|---|---|
| **Arbitrage map** | Pick a supplier and a refinery, on the map or in the left list. The right panel shows the route, costs, margin or required buyer bid. Click a selection again to clear it. |
| **Economics** | Every route at once (price gap vs cost), plus a trade detail with a waterfall and sensitivity. Change price inputs here; every view updates. |
| **Suppliers** | Supplier profiles. |
| **Market data** | Gulf window history, crack spreads, and every price and toll with its source. |

## Editing

The dashboard is one HTML file **built** from two sources. Do not edit `PETRONAS_Dashboard_v6.html` directly: it is overwritten on every build.

| File | Contents |
|---|---|
| `src/arbitrage.js` | The arbitrage logic: prices (`SCEN`), routes and tolls (`R`), calculations (`calc`), Economics tab, trade panel, Market data tab. **Most edits go here.** |
| `src/base_v5.html` | The base dashboard (map, geography, supplier and refinery data). |
| `build.py` | Combines the two into `PETRONAS_Dashboard_v6.html`. |

After any edit:

```
python build.py
```

Then commit **both** your source change and the rebuilt `PETRONAS_Dashboard_v6.html`, so the live page updates.

## Changing the numbers

**All figures are unconfirmed planning estimates** from public sources. None are bids, offers or contract terms.

- **In the dashboard:** click **✎ Edit numbers** (top right). It lists every assumption: prices, costs, hurdle, financing, FX rate, each pipeline toll and transit time, receipt-point adjustments, and buyer bids. Changed values are highlighted, hovering a box shows its default, and **Reset all to defaults** undoes everything. Edits are saved **in your browser only**.
- **USD / CAD:** the switch in the header shows every arbitrage figure in US$ or C$, at the planning FX rate (editable in the same panel). The Market data source tables stay in US$, as published.
- **Changing the defaults for everyone:** edit `SCEN` (prices) and `R` (routes, tolls, transit days) at the top of `src/arbitrage.js`, then run `python build.py` and push.

## Data and sources

- `DATA_AND_SOURCES.md`: every formula, price, toll and assumption, with its source link and reliability.
- `data/*.csv`: the raw numbers.

Data is current to 3 Dec 2026. There is no live feed: update the numbers in `src/arbitrage.js` and the CSVs by hand.

Still placeholders: Minnesota Pipe Line current rate, refinery bids for Midwest / Cushing routes, hurdle rate, and financing rate.
