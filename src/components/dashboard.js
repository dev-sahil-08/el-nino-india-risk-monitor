function cards(){return ['Latest ONI band','Seasonal ONI','City temperature','First-day forecast precipitation'].map((label,i)=>`<div class="bg-white border border-slate-200 p-4 rounded-lg shadow-2xs"><h3 class="text-xs text-slate-600">${label}</h3><strong class="text-xl" id="metric-${i}">—</strong></div>`).join('');}

/**
 * El Niño India Risk Monitor — Dashboard Layout
 *
 * User-Friendly Scientific Climate Intelligence Platform:
 * - Natural Plus Jakarta Sans typography throughout
 * - Plain English headings and explanations for students, farmers, and general users
 * - Preserved polished layout, clean cards, and subtle scientific palette
 * - Clear distinction between Observed data, Forecasts, and Estimates
 *
 * @returns {string} Sanitized semantic HTML string
 */
export function renderDashboard() {
  return `
    <main id="dashboard" class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">

      <!-- 1. Platform Overview Banner -->
      <section class="border border-slate-200/90 bg-white rounded-xl shadow-2xs overflow-hidden">
        <!-- Top Status Ribbon -->
        <div class="bg-slate-900 text-slate-300 px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
          <div class="flex items-center gap-3">
            <span class="inline-flex items-center gap-1.5 text-sky-400 font-semibold">
              <span class="w-2 h-2 rounded-full bg-sky-400 animate-pulse"></span>
              CLIMATE MONITOR
            </span>
            <span class="text-slate-400">Monitoring: <strong class="text-slate-200">Pacific Ocean & India Monsoon</strong></span>
            <span class="hidden md:inline text-slate-500">|</span>
            <span class="hidden md:inline text-slate-400">Key Region: <strong class="text-slate-200">Central Pacific (Niño 3.4)</strong></span>
          </div>
          <div class="flex items-center gap-3 text-slate-400">
            <span>Period: <strong class="text-slate-200">See each source</strong></span>
          </div>
        </div>

        <!-- Banner Content -->
        <div class="p-6 bg-gradient-to-r from-white via-slate-50/50 to-sky-50/30 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div class="space-y-2 max-w-3xl">
            <div class="flex items-center gap-2">
              <span class="text-xs font-semibold text-sky-800 bg-sky-100/80 border border-sky-300/70 px-2.5 py-0.5 rounded-full">
                Climate Intelligence Platform
              </span>
              <span class="text-xs text-slate-400">·</span>
              <span class="text-xs text-slate-500 font-medium">India Monsoon & Agriculture Focus</span>
            </div>
            <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              El Niño India Risk Monitor
            </h1>
            <p class="text-slate-600 text-sm sm:text-base leading-relaxed max-w-2xl">
              An easy-to-understand climate monitoring platform tracking the El Niño weather pattern in the Pacific Ocean 
              and its potential impact on India's monsoon rainfall, agriculture, and water availability.
            </p>
          </div>

          <!-- Protocol & Fallback Summary Pill -->
          <div class="lg:w-80 shrink-0 bg-white border border-slate-200 p-4 rounded-lg text-xs space-y-2 shadow-2xs">
            <div class="flex items-center justify-between border-b border-slate-100 pb-2">
              <span class="text-xs font-semibold text-slate-700">Data Status</span>
              <span id="feed-status" role="status">Loading…</span>
            </div>
            <p class="text-xs text-slate-600 leading-normal">
              <label>City point: <select class="border p-1 rounded" id="city"><option>Nagpur</option></select></label> <button class="underline" id="refresh">Refresh</button><span class="block mt-2" id="asof"></span><span class="block" id="bulletin"></span>
            </p>
          </div>
        </div>
      </section>

      <!-- 2. Current Climate Conditions Strip -->
      <section class="space-y-3">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 border-b border-slate-200 pb-2">
          <div>
            <h2 class="text-base sm:text-lg font-bold text-slate-900">
              Current Climate Conditions
            </h2>
            <p class="text-xs text-slate-500">Seasonal Pacific index and selected city model estimates</p>
          </div>
          <span class="text-xs text-slate-500">City conditions are not state averages</span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          
          ${cards()} </div></section>

      <!-- 3. Primary Analytical Grid: Oceanic Teleconnections & Continental Precipitation -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">

        <!-- Left Column: Pacific ONI Tracker & Southwest Monsoon (8 cols) -->
        <div class="lg:col-span-8 space-y-6">

          <!-- Section A: Pacific ONI Sea Surface Temperature Monitor -->
          <section id="el-nino-tracker" class="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden"><div class="border-b border-slate-200 bg-slate-50 p-4"><h2>El Niño Tracker</h2><p class="text-xs text-slate-500">Historical seasonal index</p></div><div class="p-4 space-y-2 text-sm" id="el-nino-tracker-data" aria-live="polite">Loading…</div></section>

          <!-- Section B: Indian Monsoon Impact Teleconnections -->
          <section id="monsoon-monitor" class="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden"><div class="border-b border-slate-200 bg-slate-50 p-4"><h2>Monsoon Monitor</h2><p class="text-xs text-slate-500">Three-day outlook and two completed summer monsoons</p></div><div class="p-4 space-y-2 text-sm" id="monsoon-monitor-data" aria-live="polite">Loading…</div><div id="archive" class="border-t p-4 text-sm space-y-2" aria-live="polite">Loading rainfall history…</div></section>

        </div>

        <!-- Right Column: Regional Risk Map & Agrarian Vulnerability Matrix (4 cols) -->
        <div class="lg:col-span-4 space-y-6">

          <!-- Section C: India Regional Risk Assessment Matrix -->
          <section id="india-risk-map" class="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden"><div class="border-b border-slate-200 bg-slate-50 p-4"><h2>Regional Risk · city view</h2><p class="text-xs text-slate-500">Selected city point · weather screening, not official warnings</p></div><div class="p-4 space-y-2 text-sm" id="india-risk-map-data" aria-live="polite">Loading…</div></section>

          <!-- Section D: Historical Analogues & Teleconnection Dynamics -->
          <section id="historical-analysis" class="bg-white border border-slate-200 rounded-xl shadow-2xs p-5 space-y-3"><div class="border-b border-slate-200 bg-slate-50 p-4"><h2>Historical Analysis</h2><p class="text-xs text-slate-500">Compare the same Pacific season across years</p></div><div class="p-4 space-y-2 text-sm" id="historical-analysis-data" aria-live="polite">Loading…</div></section>

        </div>

      </div>

      <!-- 4. Knowledge Centre & Platform Technical Credits -->
      <footer id="knowledge-centre" class="border border-slate-200 bg-white rounded-xl p-5 shadow-2xs space-y-4 text-xs text-slate-600">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-slate-800"></span>
              <span class="font-bold text-slate-900 text-xs sm:text-sm">Knowledge Centre</span>
            </div>
            <p class="text-xs text-slate-500">
              El Niño is sustained warming of the tropical Pacific; La Niña is sustained cooling. ENSO is the cycle of these ocean temperature and wind changes. El Niño often weakens the Indian summer monsoon, but Indian Ocean conditions and other factors can change the outcome. Less rain can reduce water supplies and affect rain-fed crops. A city forecast cannot tell us what caused a storm. <a class="underline" href="https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_advisory/ensodisc.shtml">Official NOAA ENSO discussion</a> · <a class="underline" href="https://mausam.imd.gov.in/">IMD warnings</a>.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span class="px-2.5 py-1 rounded bg-slate-100 text-slate-700 border border-slate-200">NOAA CPC</span>
            <span class="px-2.5 py-1 rounded bg-slate-100 text-slate-700 border border-slate-200">City-point forecasts</span>
            <span class="px-2.5 py-1 rounded bg-slate-100 text-slate-700 border border-slate-200">Open-Meteo Weather API</span>
          </div>
        </div>

        <div class="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div>
            <span class="font-bold text-slate-700">El Niño India Risk Monitor</span> · Open Climate Information Initiative
          </div>
          <div class="font-mono text-[11px]">
            Built with Vite · Tailwind CSS · Vanilla JavaScript · 2026
          </div>
        </div>
      </footer>

    </main>
  `.trim();
}


