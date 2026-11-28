# El Niño India Risk Monitor

A standalone climate-information dashboard for people in India. It brings together modelled weather for selected city points, a short-range daily forecast, and wider Pacific climate context. Forecast summaries are deterministic interpretations of the supplied weather data—not seasonal monsoon predictions.

## Live Demo

[https://el-nino-india-risk-monitor.vercel.app/](https://el-nino-india-risk-monitor.vercel.app/)

## Features

- **Local forecast:** Select any of nine supported cities—Nagpur, Mumbai, Pune, Delhi, Chennai, Bengaluru, Kolkata, Guwahati, or Jaipur—to view modelled current conditions and daily forecast highs and rainfall.
- **Forecast charts:** Responsive SVG charts show daily rainfall totals and maximum temperatures. Unavailable readings remain gaps/unknown rather than being plotted as zero.
- **Interactive India map:** City markers use the configured city coordinates and show modelled current temperatures. The accompanying city list shows current-condition precipitation for the provider-reported interval, distinct from daily forecast rainfall. Selecting a city updates the dashboard.
- **Monsoon Window:** Explore available forecast dates after today, select a day for its values and signals, and review rain windows, dry stretches, heat signals, and rain/dry transitions.
- **Climate insights:** Plain-language, rule-based summaries describe supported forecast patterns. Incomplete data produces a limited-data state rather than a confident pattern claim.
- **City-point screening:** A first-day heat and rainfall screen applies the project’s thresholds to the selected city forecast. These are heuristics, not official warnings or flood-risk predictions.
- **ENSO context:** View the latest parsed NOAA Oceanic Niño Index (ONI) reading, its project-defined temperature-anomaly band, and the dated NOAA ENSO advisory.
- **Historical context:** Compare same-season ONI readings and view two completed June–September ERA5 precipitation totals for the selected city.
- **Knowledge Centre:** The page links to the data sources and distinguishes forecasts, current model estimates, climate readings, and historical reanalysis.

## Technology Stack

- JavaScript ES modules and browser APIs; no frontend framework.
- Vite 8 for local development and production builds.
- Tailwind CSS 4 through the Vite plugin, with the site’s styles in `src/styles/main.css`.
- Native SVG for the forecast charts and interactive map; no charting or mapping library.
- Node.js built-in test runner (`node:test`).
- Vercel serverless function for the two NOAA feed routes.
- Plus Jakarta Sans and JetBrains Mono are loaded from Google Fonts.

The package manifest contains development/build tooling; the application does not use a client-side database, LLM, or paid API.

## Data Sources

| Source | Product and use | Data type |
|---|---|---|
| [NOAA CPC ONI data](https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt) | Published seasonal three-month sea-surface temperature anomalies used for the ONI reading, band, and same-season history. | A climate index for the tropical Pacific; not a local weather observation or forecast. |
| [NOAA ENSO advisory](https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_advisory/ensodisc.shtml) | The latest parseable official advisory status and issue date. | Official NOAA bulletin; parsing fails closed if the expected format is absent. |
| [Open-Meteo Forecast API](https://api.open-meteo.com/v1/forecast) ([documentation](https://open-meteo.com/en/docs)) | Current temperature, relative humidity, wind, precipitation and provider interval; daily maximum temperature and precipitation total for up to seven calendar days. Requests use the selected city’s coordinates and `Asia/Kolkata` timezone. | Modelled current conditions and forecasts, not station observations. |
| [Open-Meteo Historical Weather API](https://archive-api.open-meteo.com/v1/archive) ([documentation](https://open-meteo.com/en/docs/historical-weather-api)) | Daily precipitation totals for June 1–September 30 using `models=era5`. The app compares the latest two completed seasons. | ERA5 historical reanalysis: a model reconstruction, not station observations. |
| [Natural Earth 1:110m countries](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson) | Generalized outline used as the India map backdrop. | Geographic boundary asset; city markers are positioned from the project’s configured coordinates. |

For official weather warnings, the page links to the [India Meteorological Department](https://mausam.imd.gov.in/); the app does not fetch IMD warnings.

## Scientific Methodology & Limitations

### Climate context

The ONI display bands are project-defined: **Warm range** at or above +0.5 °C, **Cool range** at or below −0.5 °C, and **Neutral range** between those values. A band is not an official ENSO phase declaration. The history view selects up to ten available readings matching the latest ONI season.

The rainfall comparison sums daily ERA5 precipitation in millimetres for June 1 through September 30 in each of the latest two completed years. Each total is used only when all 122 consecutive daily dates and values are present. A season is treated as complete after October 10, allowing for archive publication delay. The displayed difference is a comparison of two seasons—not a climate normal, seasonal forecast, or evidence that El Niño caused local weather.

### City weather and forecast interpretations

City-point ratings use the first daily forecast entry:

| Indicator | Moderate | High |
|---|---:|---:|
| Daily maximum temperature | ≥ 35 °C | ≥ 40 °C |
| Daily rainfall total | ≥ 25 mm | ≥ 65 mm |

These are screening heuristics, not official IMD warning thresholds. A rainfall rating is not a flood-risk prediction. ENSO is not an input to the city-point rating, and a city reading is not a regional or state-wide assessment.

The Monsoon Window interprets available future daily entries using project heuristics: a rain day is at least 2 mm, a dry day is at most 1 mm, a dry stretch requires at least two consecutive dry days, and a heat signal is a daily maximum of at least 35 °C. It also identifies transitions between consecutive known rain and dry days. The intelligence layer reuses this analysis to describe supported multi-day rain periods, dry spells, heat with dryness, transitions, or scattered rainfall. It does not generate conclusions from incomplete forecast values.

Open-Meteo’s seven calendar entries can include today, so the Monsoon Window may have fewer than seven future days after excluding today. It displays only dates supplied by the feed.

### Data quality

The Open-Meteo parser checks current-temperature and daily-precipitation units, the current timestamp format and future bound, daily date formats, array lengths, and numeric ranges; the chart and analysis modules also validate dated forecast entries. Missing or invalid values remain unavailable; they are not replaced with sample values or zeroes. If the current-condition timestamp is more than 24 hours old, the app marks it stale and withholds the city-point screening; forecast-derived summaries are labelled as potentially stale. Provider outages, revisions, and forecast uncertainty can affect results.

Successful responses are cached in browser memory for 10 minutes (forecast), 6 hours (NOAA feeds), or 24 hours (historical archive); concurrent requests for the same URL share a request. Failed requests are cached for 15 seconds before another attempt. The Vercel NOAA proxy sets a one-hour shared-cache lifetime with 30 minutes of stale-while-revalidate. Provider failures produce unavailable states rather than sample-data fallbacks, and individual city-map failures are handled separately.

## Getting Started

### Prerequisites

- Node.js **20.19+** or **22.12+**, as required by the Vite 8 dependency.
- npm (included with Node.js).
- Internet access for the live NOAA and Open-Meteo data.

### Windows PowerShell

```powershell
Set-Location 'C:\el neno learning'
npm.cmd ci
npm.cmd run dev
```

Open the local URL printed by Vite (by default, `http://localhost:5173`). The Vite development server uses port 5173 with `strictPort` enabled. No application-specific environment variables are required by the checked-in source or deployment configuration.

Run the test suite and create a production build:

```powershell
npm.cmd test
npm.cmd run build
```

To serve the production build locally:

```powershell
npm.cmd run preview
```

## Project Structure

```text
.
├── api/
│   └── feeds.js                  # Validated NOAA feed proxy for Vercel
├── index.html                    # HTML shell, fonts, stylesheet and app entry
├── package.json                  # Scripts and development dependencies
├── package-lock.json             # Reproducible npm dependency versions
├── vercel.json                   # NOAA route rewrites
├── vite.config.js                # Vite, Tailwind and local NOAA proxies
├── src/
│   ├── main.js                   # App bootstrap
│   ├── climate.js                # City data, NOAA/Open-Meteo fetching and validation
│   ├── monitor.js                # Dashboard rendering and data flow
│   ├── forecastCharts.js         # SVG daily rainfall and temperature charts
│   ├── indiaWeatherMap.js        # City-coordinate map and current-weather markers
│   ├── monsoonWindow.js          # Forecast day classifications and pattern analysis
│   ├── monsoonIntelligence.js    # Deterministic plain-language interpretations
│   ├── components/
│   │   ├── dashboard.js          # Dashboard sections and content
│   │   └── navbar.js             # Desktop/mobile navigation
│   └── styles/
│       └── main.css              # Application styles
└── tests/
    ├── climate.test.js
    ├── forecastCharts.test.js
    ├── indiaWeatherMap.test.js
    ├── monsoonIntelligence.test.js
    ├── monsoonWindow.test.js
    └── monsoonWindowUi.test.js
```

## Testing

Run all tests with:

```powershell
npm.cmd test
```

Tests use Node’s built-in test runner and cover:

- City risk thresholds, missing/stale inputs, and forecast validation.
- NOAA parsing, independent feed failures, request coalescing, and the Vercel proxy’s validation/error paths.
- Complete ERA5 seasonal totals and rejection of missing or malformed daily data.
- SVG chart data gaps, map coordinate projection, city/data matching, and stale labels.
- Monsoon Window thresholds, date handling, rain/dry periods, heat signals, and transitions.
- Intelligence evidence, incomplete-data handling, and unavailable forecast states.
- Dashboard anchor targets and the Monsoon Window UI’s accessible structure.

## Deployment

The repository includes Vercel configuration. `vercel.json` rewrites `/feeds/oni` and `/feeds/advisory` to the `api/feeds.js` serverless function. That function fetches only the fixed NOAA CPC ONI and ENSO advisory resources, validates their responses, applies a timeout, and sets cache headers.

In local development and Vite preview, `vite.config.js` proxies those same two paths to the fixed NOAA sources. Open-Meteo forecast and archive requests are made directly by the browser; they do not use the NOAA proxy.

The frontend production build is written to `dist/`. A static host without serverless-function support needs an equivalent same-origin NOAA proxy for the two `/feeds/` routes; serving the static files alone does not provide `api/feeds.js`. No deployment environment variables are defined in the checked-in configuration.

## Disclaimer

This project is for informational and educational use. It does not provide official warnings, authoritative seasonal monsoon predictions, flood-risk forecasts, or crop-specific and irrigation advice. Check the [India Meteorological Department](https://mausam.imd.gov.in/) for official weather alerts and consult appropriate local expertise for agricultural decisions.
