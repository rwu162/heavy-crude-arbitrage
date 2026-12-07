# Canada–U.S. WCS Arbitrage Dashboard

**▶ Open the dashboard: https://rwu162.github.io/heavy-crude-arbitrage/**

A tool for testing a crude trade from a Canadian supplier to a U.S. refinery: pick the supplier, the refinery and the pipeline route, enter the numbers for that trip, and calculate the margin.

## How to use it

1. **Map** or **Value chain**: click a **supplier**, then a **refinery**. They connect, and the pipeline options for that trip appear. Click a selection again to clear it.
2. Pick a pipeline route and press **Confirm route → enter numbers**.
3. **Economics** opens with that trip loaded and **empty inputs**. Enter the prices, each pipeline toll on the route, and the other costs.
4. Press **Calculate** to see the margin per barrel, per day and per month, the break-evens, and where the money goes.

The **USD / CAD** switch in the header shows all calculator figures in US$ or C$, at the planning rate next to it.

No figures are pre-filled: every number is entered by the user and nothing is a confirmed bid, offer or tariff.

## Tabs

| Tab | What it does |
|---|---|
| **Map** | Suppliers, pipelines and refineries. Supplier profiles open in the right panel. Build a trade by clicking a supplier then a refinery. |
| **Value chain** | Seller → purchase hub → export pipeline → U.S. delivery hub → refinery. Click a seller and a refinery to light up the route between them. |
| **Economics** | The trip calculator. |

## Editing

The dashboard is one HTML file **built** from two sources. Do not edit `PETRONAS_Dashboard_v7.html` directly: it is overwritten on every build.

| File | Contents |
|---|---|
| `src/v7.js` | The trade flow (map, value chain), the calculator and the USD/CAD switch. **Most edits go here.** |
| `src/base_v5.html` | The base dashboard: map, geography, suppliers, refineries, pipeline routes, value chain. |
| `build.py` | Combines the two into `PETRONAS_Dashboard_v7.html`. |

After any edit:

```
python build.py
```

Then commit **both** your source change and the rebuilt `PETRONAS_Dashboard_v7.html`. The live page updates about a minute after the push.

## Reference data

`DATA_AND_SOURCES.md` and `data/*.csv` hold public reference figures (WTI, WCS differentials, pipeline tolls, crack spreads) with sources. They are for looking up numbers to type into the calculator; the dashboard does not load them.

## Earlier version

The previous arbitrage-screen version is kept as the git tag `v6`.
