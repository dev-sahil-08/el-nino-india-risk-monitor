# Project Context: El Niño India Risk Monitor

---

## 1. Project Overview

* **Name**: El Niño India Risk Monitor
* **Purpose**: Explain and monitor potential El Niño impacts on India's monsoon, rainfall, and regional agricultural vulnerability.
* **Target Users**: Indian public, students, researchers, and agrarian stakeholders seeking clear, accessible, and scientifically grounded climate risk intelligence.
* **Core Philosophy**: 80% professional scientific monitoring platform, 20% modern dashboard styling. Light theme, high contrast, transparent data provenance.

---

## 2. Technology Stack

### Active & Installed
* **Vite (`^8.3.8`)**: Modern local dev server and ES module bundler.
* **Vanilla JavaScript (ES6+ Modules)**: Framework-free architecture using standard imports and clean modular functions.
* **Tailwind CSS v4 (`^4.3.5`)**: Utility-first CSS framework configured via the official `@tailwindcss/vite` plugin (`^4.3.5`) and CSS-native `@import "tailwindcss";`.
* **HTML5**: Semantic layout with accessibility features (`role="status"`, `aria-expanded`, `aria-controls`).

### Planned (Not Yet Installed / Integrated)
* **Chart.js** *(Planned Day 2)*: Time-series visualizations for the Oceanic Niño Index (ONI) and subdivisional rainfall departures.
* **Supabase** *(Planned Day 3)*: Cloud PostgreSQL database and backend for cached historical anomalies and regional risk scores.
* **External Climate APIs** *(Planned Day 4)*: Open-Meteo precipitation endpoints and NOAA CPC ENSO metrics.

---

## 3. Current Architecture & Verified File Tree

### Verified File Structure
```
C:\el neno learning\
├── index.html                      # Root HTML entry point containing mounting container (#app)
├── package.json                    # Project manifest ("type": "module", Vite build scripts, devDependencies)
├── package-lock.json               # Deterministic dependency lock file
├── vite.config.js                  # Vite configuration registering @tailwindcss/vite plugin
├── PROJECT_CONTEXT.md              # Living architecture, progress log, and rules for agents
│
└── src/
    ├── main.js                     # Application entry point: bootstraps navbar, dashboard, and listeners
    ├── styles/
    │   └── main.css                # Base stylesheet importing Tailwind v4 & defining light scientific base styles
    │
    └── components/
        ├── badgeHelper.js          # Reusable data provenance badge generator (OBSERVED, FORECAST, ESTIMATE, FALLBACK)
        ├── navbar.js               # Semantic, sticky top navigation bar with accessible mobile menu toggle
        └── dashboard.js            # Initial modular dashboard layout, hero banner, status strip, and card placeholders
```

### Role of Existing Files
* **`index.html`**: Defines page metadata, loads web fonts (`Plus Jakarta Sans`, `JetBrains Mono`), links `src/styles/main.css`, and mounts `src/main.js`.
* **`src/main.js`**: Replaces `#app` content with the rendered navigation bar and dashboard shell; attaches interactive events via `initNavbarInteractions`.
* **`src/styles/main.css`**: Compiles Tailwind CSS v4 and applies global light-scientific typography and background styles (`bg-slate-50`, `text-slate-900`).
* **`src/components/badgeHelper.js`**: Exports `renderBadge(type, options)` producing accessible, injection-safe HTML pills for data classification.
* **`src/components/navbar.js`**: Exports `renderNavbar()` and `initNavbarInteractions(context)` supporting both desktop navigation and accessible mobile toggling.
* **`src/components/dashboard.js`**: Exports `renderDashboard()`, structuring the visual hierarchy and placeholder cards for future data integration.

---

## 4. Completed Work

* [x] **Node.js & npm Configured**: Node.js (`v26.13.1`) and npm (`11.20.0`) verified in the workspace.
* [x] **Vite Initialized**: Initialized with `"type": "module"` and scripts for `dev`, `build`, and `preview`.
* [x] **Tailwind CSS v4 Configured**: Configured with `@tailwindcss/vite` in `vite.config.js` and `@import "tailwindcss";` in `src/styles/main.css`.
* [x] **Data Provenance System**: Built `badgeHelper.js` supporting `OBSERVED`, `FORECAST`, `ESTIMATE`, and `FALLBACK` with automated Node.js test verification (exit code 0).
* [x] **Navbar Component**: Implemented semantic `<header>` with 6 anchor section targets, sticky positioning, responsive styling, and accessible mobile menu interactions.
* [x] **Dashboard Shell Created**: Implemented overview banner, 4-metric summary strip, and placeholder visualization slots.
* [x] **Production Build Verified**: Successfully bundled with `npm.cmd run build` (exit code 0, 0 errors, 0 warnings).

---

## 5. Current Dashboard Sections

All sections correspond to valid in-page anchor IDs linked by the navigation bar:

1. **Dashboard (`#dashboard`)**: Welcome banner, project overview, and top-level climate state metric cards (ENSO Phase, ONI Index, Monsoon Rainfall, National Exposure).
2. **Monsoon Monitor (`#monsoon-monitor`)**: Southwest Monsoon impact analysis slot comparing historical long-period averages against El Niño years.
3. **India Risk Map (`#india-risk-map`)**: India regional vulnerability map placeholder accompanied by sensitivity zone breakdowns (Northwest India, Central Peninsula, Northeast India).
4. **El Niño Tracker (`#el-nino-tracker`)**: Pacific Sea Surface Temperature anomaly monitor slot with threshold interpretations for El Niño, Neutral, and La Niña.
5. **Historical Analysis (`#historical-analysis`)**: Historical teleconnection insights explaining correlation vs. causation and mitigating factors like the Indian Ocean Dipole (IOD).
6. **Knowledge Centre (`#knowledge-centre`)**: Educational notes, scientific citations, and data source acknowledgments.

---

## 6. Data Accuracy & Integrity Rules

1. **Never Present Mock or Placeholder Data as Live**: Any hardcoded, sample, or baseline numbers must be explicitly labeled with the `FALLBACK` badge and accompanied by clear notes (e.g., *"Pending API Feed"*).
2. **Strict Provenance Categorization**:
   * `OBSERVED` 🟢: Ground-truth sensor, radar, or satellite measurements (e.g., IMD rain gauge data, NOAA satellite SST).
   * `FORECAST` 🔵: Numerical model simulations subject to atmospheric uncertainty (e.g., seasonal outlooks).
   * `ESTIMATE` 🟡: Derived statistical computations (e.g., agricultural drought indices, calculated risk scores).
   * `FALLBACK` ⚪: Offline baseline records displayed when live endpoints are unreachable or not yet connected.
3. **No Unofficial Claims**: Do not describe project-generated vulnerability scores or formulas as official IMD/Government forecasts.
4. **Attribution**: Always attribute source methodologies and data providers (IMD, NOAA CPC, Open-Meteo).

---

## 7. Planned Work Roadmap

* **Day 2: Frontend Fundamentals & Dashboard Components** *(Planned)*
  * Install and integrate Chart.js.
  * Render the Oceanic Niño Index (ONI) historical anomaly chart using bundled fallback JSON.
  * Implement an interactive SVG/GeoJSON state-level regional risk map of India.
* **Day 3: Backend & Supabase Database** *(Planned)*
  * Initialize Supabase client (`@supabase/supabase-js`).
  * Define schema for historical climate events and state vulnerability baselines.
  * Implement caching and cloud data retrieval.
* **Day 4: APIs & External Data Integration** *(Planned)*
  * Connect Open-Meteo precipitation API (no API key required, reliable for Indian coordinates).
  * Ingest NOAA CPC ENSO diagnostic data.
  * Implement automatic fallback to local JSON/Supabase if live API calls fail.
* **Day 5: Git, GitHub & Deployment** *(Planned)*
  * Initialize git repository, configure `.gitignore`.
  * Deploy live site to Netlify or Vercel.
* **Day 6: Testing, Debugging & Hackathon Simulation** *(Planned)*
  * Perform offline simulation tests to ensure graceful degradation.
  * Accessibility and responsive audit.
  * Finalize hackathon presentation and documentation.

---

## 8. Instructions for Future AI Agents

1. **Inspect Before Editing**: Always inspect relevant files before modifying them. Never make assumptions about existing code or dependencies.
2. **Preserve Working Functionality**: Do not break existing components, the responsive navbar, or Tailwind v4 styling while implementing new features.
3. **Explain Changes to the Beginner**: Provide clear, accessible explanations of new concepts, files, and architectural decisions.
4. **No Hallucinated Progress**: Record only verified facts. Do not claim a package is installed, an API is connected, or a test has passed unless verified with exit code 0.
5. **Prefer Free & Lightweight Tools**: Use free tiers, keyless APIs (like Open-Meteo), and standard web technologies where practical.
6. **Ask Before Destructive Changes**: Do not delete existing files, drop tables, or reconfigure core architecture without user consent.
