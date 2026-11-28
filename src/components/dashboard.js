import {INDIA_OUTLINE_PATH} from '../indiaWeatherMap.js';

const ICON_PATHS = {
  calendar:'<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M8 3v4m8-4v4M3.5 10h17"/>',
  rain:'<path d="M12 3.25 6.1 10.4a7.3 7.3 0 1 0 11.8 0L12 3.25Z"/>',
  temperature:'<path d="M14 14.76V5a3 3 0 0 0-6 0v9.76a5 5 0 1 0 6 0Z"/><path d="M11 12V6"/>',
  wind:'<path d="M3 8h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M5 16h6"/>',
  leaf:'<path d="M20 4C10 4 5 8 5 14a6 6 0 0 0 6 6c6 0 9-6 9-16Z"/><path d="M4 21c3-5 7-8 12-11"/>',
  pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  wave:'<path d="M2 8c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 13c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 18c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/>',
  chart:'<path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 6-7"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
};

function icon(name) {
  return `<svg class="ui-icon ui-icon--${name}" viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS[name]}</svg>`;
}

export function renderDashboard() {
  return `
    <main id="dashboard" class="site-main">
      <section class="hero" aria-labelledby="hero-title">
        <div class="hero-copy">
          <p class="eyebrow"><span class="status-dot"></span> Local weather · wider climate context</p>
          <h1 id="hero-title">Understand the weather.<br><em>Prepare for what comes.</em></h1>
          <p class="hero-intro">Clear, local forecasts and climate context for people across India — grounded in real weather data, without the jargon.</p>
          <div class="location-control">
            <label for="city">Your location</label>
            <div class="location-select-wrap">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>
              <select id="city" aria-label="Choose a city"></select>
              <span class="select-chevron" aria-hidden="true">⌄</span>
            </div>
            <button type="button" class="refresh-button" id="refresh" aria-label="Refresh weather and climate data">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2"/></svg>
              Refresh
            </button>
          </div>
          <p id="feed-status" class="feed-status" role="status" aria-live="polite">Getting the latest local forecast…</p>
        </div>

        <div class="weather-scene" aria-label="Current selected city weather">
          <div class="scene-orbit scene-orbit-one"></div>
          <div class="scene-orbit scene-orbit-two"></div>
          <svg class="scene-landscape" viewBox="0 0 620 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
            <path d="M0 224 80 165l54 39 83-86 78 90 62-48 92 69 67-56 104 70v57H0Z" fill="#466f50"/>
            <path d="m0 251 98-71 68 43 90-63 85 72 76-43 75 55 74-31 54 48v39H0Z" fill="#315b45"/>
            <path d="M0 271c80-23 142 6 219-6s128-25 210-2 131 15 191-1v38H0Z" fill="#234a3b"/>
          </svg>
          <div class="weather-glass">
            <p class="glass-label"><span class="live-dot"></span> LOCAL CONDITIONS</p>
            <p id="hero-city" class="glass-city">Nagpur</p>
            <div class="temperature-line"><span id="hero-temp">—</span><span id="hero-temp-unit" class="temperature-unit">°C</span></div>
            <p id="hero-condition" class="glass-condition">Waiting for current conditions…</p>
            <div class="glass-rule"></div>
            <div class="glass-details">
              <p><span class="glass-detail-label">${icon('rain')}<span>Humidity</span></span><strong id="hero-humidity">—</strong></p>
              <p><span class="glass-detail-label">${icon('wind')}<span>Wind</span></span><strong id="hero-wind">—</strong></p>
              <p><span class="glass-detail-label">${icon('rain')}<span id="hero-rain-label">Rain in recent interval</span></span><strong id="hero-rain">—</strong></p>
            </div>
            <p id="asof" class="glass-updated">Local estimate · loading update time</p>
          </div>
          <p class="scene-caption">A forecast for this city point — not a regional average.</p>
        </div>
      </section>

      <section id="monsoon-monitor" class="content-section forecast-section" aria-labelledby="forecast-title">
        <div class="section-heading">
          <div><p class="eyebrow eyebrow-dark"><span class="eyebrow-icon">${icon('calendar')}</span>UPCOMING FORECAST</p><h2 id="forecast-title">Your upcoming weather</h2></div>
          <p>Daily high temperatures and total rainfall from the local forecast.</p>
        </div>
        <p id="forecast-status" class="section-status" aria-live="polite">Loading daily forecast…</p>
        <div id="forecast-days" class="forecast-list" aria-live="polite"></div>
        <p id="forecast-chart-status" class="forecast-chart-status" role="status" aria-live="polite">Loading daily forecast charts…</p>
        <div class="forecast-chart-grid" aria-label="Daily forecast charts">
          <figure class="forecast-chart">
            <figcaption><h3>${icon('rain')}Daily rainfall <span>(mm)</span></h3><p>Forecast total each day</p></figcaption>
            <div id="forecast-rain-chart" class="forecast-chart-plot"><p class="forecast-chart-empty">Loading rainfall chart…</p></div>
          </figure>
          <figure class="forecast-chart">
            <figcaption><h3>${icon('temperature')}Maximum temperature <span>(°C)</span></h3><p>Daily forecast high</p></figcaption>
            <div id="forecast-temperature-chart" class="forecast-chart-plot"><p class="forecast-chart-empty">Loading temperature chart…</p></div>
          </figure>
        </div>
        <p class="forecast-note">Rainfall bars compare the forecast days shown here. Forecasts can change; these amounts are not flood predictions.</p>
        <p id="risk-summary" class="risk-context" aria-live="polite">First-day screening will appear when forecast data is available.</p>
        <div id="monsoon-monitor-data" class="sr-only"></div>
        <details class="history-disclosure">
          <summary>See recent monsoon rainfall context</summary>
          <div id="archive" class="history-content" aria-live="polite">Loading historical rainfall…</div>
        </details>
      </section>

      <section id="india-weather-map" class="content-section weather-map-section" aria-labelledby="india-weather-map-title">
        <div class="section-heading">
          <div><p class="eyebrow eyebrow-dark"><span class="eyebrow-icon">${icon('pin')}</span>LIVE CITY CONDITIONS</p><h2 id="india-weather-map-title">Weather across India</h2></div>
          <p>Current modelled temperatures and recent precipitation for city points, not the daily forecast.</p>
        </div>
        <div class="weather-map-shell">
          <div class="weather-map-visual">
            <p id="weather-map-status" class="weather-map-status" role="status" aria-live="polite">Loading current weather for supported cities…</p>
            <div class="weather-map-legend" aria-label="Map temperature color key">
              <span>Cooler · 15 °C</span><span class="weather-map-legend-ramp" aria-hidden="true"></span><span>Warmer · 35 °C+</span>
              <span class="weather-map-unknown-key"><i aria-hidden="true"></i> Unavailable</span>
            </div>
            <p class="weather-map-help">Marker labels show temperature in °C; * marks readings over 24 hours old. Hover or focus for recent precipitation and its interval; select a city to update the dashboard.</p>
            <svg id="india-weather-map-svg" class="india-weather-map-svg" viewBox="0 0 420 420" role="group" aria-label="Interactive India city weather map">
              <path class="india-weather-map-outline" d="${INDIA_OUTLINE_PATH}" fill-rule="evenodd" aria-hidden="true"></path>
              <g id="india-weather-map-markers"></g>
            </svg>
            <p class="weather-map-source">Country outline: <a href="https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson" target="_blank" rel="noreferrer">Natural Earth 1:110m</a> · generalized national boundary.</p>
          </div>
          <aside class="weather-map-cities" aria-label="Supported city weather">
            <h3>City conditions</h3>
            <p class="weather-map-city-help">Open-Meteo’s modelled current precipitation is shown for its reported interval below—not as the daily forecast total.</p>
            <div id="weather-map-city-list" class="weather-map-city-list" role="group" aria-label="Select a city to view its dashboard"></div>
          </aside>
        </div>
        <p class="weather-map-method">Open-Meteo current-condition estimates for individual city points—not station observations, daily forecast totals, state averages, or official warnings.</p>
      </section>

      <section id="monsoon-window" class="content-section monsoon-window-section" aria-labelledby="monsoon-window-title">
        <div class="section-heading">
          <div><p class="eyebrow eyebrow-dark"><span class="eyebrow-icon">${icon('calendar')}</span>FORECAST · PROJECT INTERPRETATION</p><h2 id="monsoon-window-title">Monsoon Window</h2></div>
          <p>See how rain, dry spells and heat signals line up over the days ahead.</p>
        </div>
        <p id="monsoon-window-status" class="mw-status" role="status" aria-live="polite">Loading the selected city forecast…</p>
        <div class="mw-shell">
          <div class="mw-timeline-heading">
            <p id="monsoon-window-city" class="mw-city">Selected city · upcoming forecast</p>
            <div class="mw-legend" aria-label="Timeline key">
              <span class="mw-key mw-key-rain">Rain</span>
              <span class="mw-key mw-key-dry">Dry</span>
              <span class="mw-key mw-key-heat">Heat</span>
              <span class="mw-key mw-key-mixed">Mixed</span>
              <span class="mw-key mw-key-unknown">Unknown</span>
            </div>
          </div>
          <div id="monsoon-window-timeline" class="mw-timeline" role="group" aria-label="Upcoming forecast days">
            <p class="mw-empty">Waiting for the city forecast…</p>
          </div>
          <div id="monsoon-window-detail" class="mw-detail" aria-live="polite">
            <p>Select a forecast day to see its details.</p>
          </div>
          <div class="mw-overview">
            <h3>Weather patterns in this forecast</h3>
            <div id="monsoon-window-patterns" class="mw-patterns" aria-live="polite">
              <p>Pattern overview will appear when forecast data is available.</p>
            </div>
            <div class="mw-meaning">
              <span class="mw-meaning-mark" aria-hidden="true">↗</span>
              <div><h3>What this means</h3><div id="monsoon-window-meaning" aria-live="polite"><p>Reading the forecast pattern…</p></div></div>
            </div>
          </div>
        </div>
        <p class="mw-method">Daily forecast interpretation · Rain day ≥ 2 mm · Dry day ≤ 1 mm · Heat signal ≥ 35 °C. These are project heuristics, not official IMD warnings. Only forecast dates supplied by the existing weather feed are shown; fewer than seven days may be available.</p>
      </section>

      <section id="india-risk-map" class="content-section meaning-section" aria-labelledby="meaning-title">
        <div class="section-heading">
          <div><p class="eyebrow eyebrow-dark"><span class="eyebrow-icon">${icon('leaf')}</span>A PRACTICAL READ ON THE FORECAST</p><h2 id="meaning-title">What this means for you</h2></div>
          <p>Simple context from the forecast for your selected city.</p>
        </div>
        <div class="meaning-grid">
          <article class="meaning-panel farmer-panel">
            <div class="meaning-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 21V10m0 5c-5 0-8-3-8-8 5 0 8 3 8 8Zm0-3c0-5 3-8 8-8 0 5-3 8-8 8Z"/></svg></div>
            <p class="panel-kicker">FOR FARMERS</p><h3>Across the fields</h3>
            <div id="farmer-insights" class="insight-copy" aria-live="polite"><p>Reading the latest forecast…</p></div>
            <p class="guidance-note">Use this as a general heads-up, not crop-specific or irrigation advice.</p>
          </article>
          <article class="meaning-panel everyday-panel">
            <div class="meaning-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.64 5.64l1.42 1.42m9.88 9.88 1.42 1.42m0-12.72-1.42 1.42m-9.88 9.88-1.42 1.42"/><circle cx="12" cy="12" r="5"/></svg></div>
            <p class="panel-kicker">FOR EVERYDAY LIFE</p><h3>What to keep an eye on</h3>
            <div id="life-insights" class="insight-copy" aria-live="polite"><p>Reading the latest forecast…</p></div>
            <p class="guidance-note">This is modelled weather, not an official warning. Check local updates before making plans.</p>
          </article>
        </div>
        <div id="india-risk-map-data" class="sr-only"></div>
      </section>

      <section id="el-nino-tracker" class="content-section climate-section" aria-labelledby="climate-title">
        <div class="section-heading climate-heading">
          <div><p class="eyebrow eyebrow-light"><span class="eyebrow-icon">${icon('wave')}</span>THE BIGGER PICTURE</p><h2 id="climate-title">India’s monsoon & climate outlook</h2></div>
          <span class="climate-tag">${icon('wave')}PACIFIC → MONSOON</span>
        </div>
        <div class="climate-grid">
          <div class="climate-explainer">
            <div id="climate-outlook-data" class="climate-reading" aria-live="polite"><p>Loading the latest Pacific climate update…</p></div>
            <div id="climate-alert" class="climate-alert" aria-live="polite">Checking the latest official climate advisory…</div>
            <p class="climate-caveat">El Niño and La Niña can influence India’s summer monsoon, but they do not determine rainfall on their own. Regional rain can differ, and a Pacific reading is not a forecast for your city.</p>
          </div>
          <div class="climate-art" aria-hidden="true">
            <div class="climate-sun"></div><div class="climate-rain rain-one"></div><div class="climate-rain rain-two"></div>
            <svg viewBox="0 0 380 250"><path d="M0 165c63-18 83 11 133-2s62-20 112-2 87 18 135-3v92H0Z" fill="#7886a8"/><path d="M0 199c54-21 91-2 141-13s82 2 120 18 79 15 119-5v51H0Z" fill="#52698f"/><path d="M190 248c-6-44 12-82 40-114m-39 99c-29-39-55-53-88-59m96 40c28-31 55-38 83-40" fill="none" stroke="#d4b0ef" stroke-width="8" stroke-linecap="round"/><path d="M169 202c-8-31 6-50 26-61 20 15 26 37 12 63m14-4c-2-29 12-48 34-52 15 21 13 43-7 60m-56-1c-22-20-45-24-65-12 3 25 21 39 52 38" fill="#9d8ac2"/></svg>
          </div>
        </div>
        <div id="bulletin" class="sr-only">Checking official advisory…</div>
      </section>

      <details class="history-disclosure climate-disclosure">
        <summary>${icon('chart')}Explore NOAA seasonal readings and past rainfall</summary>
        <div class="history-grid">
          <section id="historical-analysis" class="history-block"><h3>${icon('chart')}How the Pacific reading has changed</h3><div id="historical-analysis-data" class="history-content" aria-live="polite">Loading seasonal history…</div></section>
          <section class="history-block"><h3>${icon('wave')}El Niño and La Niña tracker</h3><div id="el-nino-tracker-data" class="history-content" aria-live="polite">Loading seasonal readings…</div></section>
        </div>
      </details>

      <footer id="knowledge-centre" class="trust-section">
        <div class="trust-intro"><p class="eyebrow eyebrow-dark"><span class="eyebrow-icon">${icon('info')}</span>OPEN DATA · CLEAR SOURCES</p><h2>Know where the numbers come from.</h2><p>Forecasts, climate observations and historical reconstructions are different kinds of information. We keep them clearly labelled.</p></div>
        <div class="source-grid">
          <div class="source-item"><span class="source-mark source-noaa">N</span><div><h3><a href="https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt" target="_blank" rel="noreferrer">NOAA</a></h3><p>Pacific Ocean temperature records and official ENSO advisories.</p></div></div>
          <div class="source-item"><span class="source-mark source-weather">↗</span><div><h3><a href="https://open-meteo.com/en/docs" target="_blank" rel="noreferrer">Open-Meteo</a></h3><p>Modelled current conditions and forecasts for the selected city.</p></div></div>
          <div class="source-item"><span class="source-mark source-era">E</span><div><h3><a href="https://open-meteo.com/en/docs/historical-weather-api" target="_blank" rel="noreferrer">ERA5</a></h3><p>Historical reanalysis: a model reconstruction of past weather, not station observations.</p></div></div>
        </div>
        <p class="trust-footnote">Weather ratings and summaries are calculated from forecast inputs for a city point. They are screening context, not official warnings or flood-risk predictions. For official warnings, visit <a href="https://mausam.imd.gov.in/" target="_blank" rel="noreferrer">India Meteorological Department</a>.</p>
        <div class="footer-line"><a class="footer-brand" href="#dashboard">El Niño India <span>· Climate, made clearer.</span></a><span>Open climate information for India</span></div>
      </footer>
    </main>
  `.trim();
}
