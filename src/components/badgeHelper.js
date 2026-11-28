/**
 * Data Provenance Badge Helper
 * 
 * Generates consistent, accessible, scientific-grade HTML badges for climate data provenance.
 * Strictly distinguishes between ground-truth observations, model forecasts,
 * statistical estimates, and offline fallback datasets.
 */

/**
 * Badge style definitions and descriptions
 */
const BADGE_CONFIG = {
  OBSERVED: {
    label: 'OBSERVED',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-300/80',
    dotClasses: 'bg-emerald-600',
    tooltip: 'Direct physical measurement from meteorological stations, buoys, radar, or calibrated satellite radiometers',
  },
  FORECAST: {
    label: 'FORECAST',
    classes: 'bg-sky-50 text-sky-800 border-sky-300/80',
    dotClasses: 'bg-sky-600',
    tooltip: 'Dynamic ensemble model projection subject to atmospheric uncertainty bounds',
  },
  ESTIMATE: {
    label: 'ESTIMATE',
    classes: 'bg-amber-50 text-amber-800 border-amber-300/80',
    dotClasses: 'bg-amber-600',
    tooltip: 'Derived composite index, statistical anomaly score, or vulnerability calculation',
  },
  FALLBACK: {
    label: 'FALLBACK',
    classes: 'bg-slate-100 text-slate-700 border-slate-300/80',
    dotClasses: 'bg-slate-500',
    tooltip: 'Offline baseline climatological reference (rendered when live telemetry stream is disconnected)',
  },
  UNKNOWN: {
    label: 'UNVERIFIED',
    classes: 'bg-zinc-100 text-zinc-700 border-zinc-300/80',
    dotClasses: 'bg-zinc-500',
    tooltip: 'Data source provenance is unclassified',
  },
};

/**
 * Escapes characters for safe HTML attribute insertion.
 * 
 * @param {string} str - Raw input string
 * @returns {string} HTML-escaped string
 */
function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Renders a data provenance badge as an HTML string.
 *
 * @param {('OBSERVED'|'FORECAST'|'ESTIMATE'|'FALLBACK')} type - The provenance type
 * @param {Object} [options={}] - Optional configuration
 * @param {string} [options.subtext] - Optional secondary note (e.g., 'IMD Gridded', 'NOAA CPC')
 * @param {boolean} [options.showDot=true] - Whether to render a colored status indicator dot
 * @param {string} [options.customClass=''] - Additional Tailwind CSS classes to append
 * @returns {string} Safe HTML string containing the rendered badge
 */
export function renderBadge(type, options = {}) {
  const { subtext = '', showDot = true, customClass = '' } = options;

  // Normalize key and gracefully fall back to UNKNOWN if unrecognized
  const normalizedKey = typeof type === 'string' ? type.trim().toUpperCase() : '';
  const config = BADGE_CONFIG[normalizedKey] || BADGE_CONFIG.UNKNOWN;

  const escapedSubtext = escapeHtml(subtext);
  const escapedTooltip = escapeHtml(config.tooltip);
  const safeCustomClass = escapeHtml(customClass);

  const dotHtml = showDot
    ? `<span class="inline-block w-1.5 h-1.5 rounded-full ${config.dotClasses} shrink-0" aria-hidden="true"></span>`
    : '';

  const subtextHtml = escapedSubtext
    ? `<span class="text-[10px] text-slate-500 font-normal ml-0.5 border-l border-slate-300/60 pl-1.5">${escapedSubtext}</span>`
    : '';

  return `
    <span 
      class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold tracking-wider border font-mono select-none ${config.classes} ${safeCustomClass}"
      title="${escapedTooltip}"
      role="status"
      aria-label="Data provenance: ${config.label}${escapedSubtext ? ` (${escapedSubtext})` : ''}"
    >
      ${dotHtml}
      <span>${config.label}</span>
      ${subtextHtml}
    </span>
  `.trim();
}

/**
 * Returns available provenance badge types for reference and testing.
 * 
 * @returns {string[]} Array of supported badge type keys
 */
export function getSupportedBadgeTypes() {
  return ['OBSERVED', 'FORECAST', 'ESTIMATE', 'FALLBACK'];
}
