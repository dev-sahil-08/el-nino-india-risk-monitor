# El Niño India Risk Monitor

A Vite, vanilla JavaScript and Tailwind dashboard for comparing the seasonal Pacific climate signal with weather and historical precipitation at nine Indian city points. No accounts, keys, database, chatbot or separate backend.

## Run in Windows PowerShell
Use Node.js 24 LTS or newer. Stop the old Vite process with Ctrl+C in its original terminal if port 5173 is occupied. Do not start the old backend. No environment file is required.

```powershell
Set-Location 'C:\el neno learning'
npm.cmd ci
npm.cmd run dev
```
Open http://localhost:5173. For subsequent runs you only need `npm.cmd run dev`. Stop with Ctrl+C.

## Try the demo
1. Read the dated NOAA alert, then compare it with the latest three-month Oceanic Niño Index (ONI). The range of an index alone is not an official phase declaration.
2. Switch from Nagpur to Delhi. Compare the city's modelled current weather, three forecast days, and June–September precipitation totals. NOAA describes the same Pacific region regardless of city.
3. Read the city-point heat and rain ratings beside the inputs used to derive them. Use the Knowledge Centre for background and official warnings.

## Data and interpretation
- [NOAA seasonal ONI table](https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt): observation-based sea-surface temperature anomaly in the tropical Pacific. Three initials identify the months (ASO = August–October). The tracker shows recent seasons; historical analysis compares the same season over the last ten available years. Bars show magnitude and labels give signed degrees Celsius. The warm/cool bands start at +0.5/−0.5 °C respectively.
- [NOAA ENSO discussion](https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_advisory/ensodisc.shtml): official alert and issue date. If the bulletin format changes, the alert may be unavailable independently of the index.
- [Open-Meteo forecast](https://open-meteo.com/en/docs): current model estimates (not station observations) and daily forecasts. Dates and weather times are local to India. Retrieval times are shown separately. A city point is not a regional average.
- [Open-Meteo historical archive](https://open-meteo.com/en/docs/historical-weather-api): ERA5 reanalysis (a model reconstruction). The app adds daily precipitation for June 1–September 30 in each of two completed years, requiring all 122 consecutive dates and values in millimetres. It waits until October 10 before selecting the latest summer. The difference is not a departure from a climate normal or proof of an El Niño effect.

**City-point ratings:** apply each rule to the individual forecast city point, not a region, for the first forecast day. Heat thresholds are based on daily high; rainfall thresholds on daily total. These project screening heuristics are not official IMD warnings, rainfall ratings are not flood-risk predictions, and ENSO is not used to calculate these ratings. Missing inputs are not rated. For warnings consult [IMD](https://mausam.imd.gov.in/).

## How it works
`src/climate.js` fetches and validates data, caches simultaneous requests and calculates indicators. `src/monitor.js` binds them to the existing section layout and city selector. Weather and archive requests go directly from the browser to Open-Meteo. NOAA does not supply browser CORS headers: Vite forwards only `/feeds/oni` and `/feeds/advisory` to their fixed NOAA resources in dev and preview. If deploying the build to a static host, configure these same two rewrites to remote resources; uploading `dist` alone is insufficient for NOAA.

In-page cache: forecasts 10 minutes, NOAA 6 hours, archive 24 hours. Failed requests can retry after 15 seconds. Refresh reuses valid cached data. On failure no sample measurements replace the source. If all feeds fail, check internet access; if only NOAA fails, check the proxy or the official source links. Third-party quotas and outages can affect demos.

## Tests and build preview
```powershell
Set-Location 'C:\el neno learning'
npm.cmd test
npm.cmd run build
npm.cmd run preview
```
Open the preview URL printed by Vite. Tests cover risk boundaries, missing inputs, navigation anchors, partial outage, shared requests, and complete summer rainfall records. Test fixtures are never used in the running app.
