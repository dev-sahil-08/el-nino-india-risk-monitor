/**
 * Navigation Bar Component
 *
 * Clean, user-friendly navigation for El Niño India Risk Monitor:
 * - Familiar, accessible labels (Dashboard, Monsoon Monitor, India Risk Map, etc.)
 * - Natural Plus Jakarta Sans typography
 * - Data status tag indicating baseline/sample data
 * - Responsive mobile menu
 */

const NAV_ITEMS = [
  { label: 'Dashboard', href: '#dashboard' },
  { label: 'Monsoon Monitor', href: '#monsoon-monitor' },
  { label: 'India Risk Map', href: '#india-risk-map' },
  { label: 'El Niño Tracker', href: '#el-nino-tracker' },
  { label: 'Historical Analysis', href: '#historical-analysis' },
  { label: 'Knowledge Centre', href: '#knowledge-centre' },
];

/**
 * Generates the semantic HTML markup for the navigation bar.
 *
 * @returns {string} Sanitized HTML string representing the navigation bar
 */
export function renderNavbar() {
  const desktopNavLinks = NAV_ITEMS.map((item, index) => {
    const isFirst = index === 0;
    return `<a 
      href="${item.href}" 
      class="text-xs font-semibold px-3 py-1.5 rounded transition-all duration-150 ${
        isFirst 
          ? 'text-sky-900 bg-sky-50 border border-sky-200/80' 
          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 border border-transparent'
      }"
    >${item.label}</a>`;
  }).join('\n');

  const mobileNavLinks = NAV_ITEMS.map((item) => {
    return `<a 
      href="${item.href}" 
      class="block text-sm font-medium text-slate-700 hover:text-sky-900 hover:bg-slate-100 px-3.5 py-2.5 rounded transition-colors"
    >${item.label}</a>`;
  }).join('\n');

  return `
<header class="sticky top-0 z-50 bg-white/98 backdrop-blur-md border-b border-slate-200/90 shadow-2xs">
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div class="flex items-center justify-between h-16">
      
      <!-- Brand & Project Identity Block -->
      <a href="#dashboard" class="flex items-center gap-3 group focus:outline-hidden focus:ring-2 focus:ring-sky-500 rounded p-1 -ml-1">
        <!-- Weather / Cloud Icon -->
        <div class="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-700 to-sky-600 text-white flex items-center justify-center shadow-xs group-hover:shadow-sm transition-all">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
          </svg>
        </div>
        <div class="flex flex-col text-left">
          <div class="flex items-center gap-2">
            <span class="text-base font-bold text-slate-900 tracking-tight leading-tight">El Niño India</span>
          </div>
          <span class="text-xs font-medium text-slate-500 leading-none">Risk Monitor</span>
        </div>
      </a>

      <!-- Desktop Navigation Menu -->
      <nav class="hidden lg:flex items-center gap-1" aria-label="Main Navigation">
        ${desktopNavLinks}
      </nav>

      <!-- Right Metadata Indicator & Mobile Hamburger -->
      <div class="flex items-center gap-3">
        <!-- Live Environment Telemetry Status Tag -->
        <div class="hidden sm:inline-flex items-center gap-2 px-2.5 py-1 rounded bg-slate-50 border border-slate-200 text-xs text-slate-600">
          <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true"></span>
          <span class="text-slate-500">Coverage:</span>
          <span class="font-semibold text-slate-800">City points</span>
        </div>

        <!-- Mobile Menu Toggle Button -->
        <div class="flex lg:hidden">
          <button
            type="button"
            id="mobile-menu-toggle"
            class="inline-flex items-center justify-center p-2 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-sky-500 transition-colors"
            aria-controls="mobile-nav-menu"
            aria-expanded="false"
            aria-label="Open main menu"
          >
            <svg id="menu-open-icon" class="block h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            <svg id="menu-close-icon" class="hidden h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

    </div>
  </div>

  <!-- Mobile Dropdown Navigation Menu -->
  <nav
    id="mobile-nav-menu"
    class="hidden lg:hidden border-t border-slate-200 bg-white px-4 pt-2.5 pb-4 space-y-1 shadow-lg"
    aria-label="Mobile Navigation"
  >
    <div class="sm:hidden pb-2 mb-2 border-b border-slate-100">
      <div class="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-slate-50 border border-slate-200 text-xs text-slate-600">
        <span class="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true"></span>
        <span class="text-slate-500">Coverage:</span>
        <span class="font-semibold text-slate-800">City points</span>
      </div>
    </div>
    ${mobileNavLinks}
  </nav>
</header>
  `.trim();
}

/**
 * Attaches event listeners to the rendered navbar (e.g. mobile toggle behavior).
 * Keeps event bindings separated from HTML string templates (no inline onclick).
 *
 * @param {HTMLElement|Document} [context=document] - Root container holding the navbar element
 */
export function initNavbarInteractions(context = document) {
  const toggleBtn = context.querySelector('#mobile-menu-toggle');
  const menu = context.querySelector('#mobile-nav-menu');
  const openIcon = context.querySelector('#menu-open-icon');
  const closeIcon = context.querySelector('#menu-close-icon');

  if (!toggleBtn || !menu) return;

  // Toggle dropdown on mobile button click
  toggleBtn.addEventListener('click', () => {
    const isExpanded = toggleBtn.getAttribute('aria-expanded') === 'true';
    const nextState = !isExpanded;

    toggleBtn.setAttribute('aria-expanded', String(nextState));
    toggleBtn.setAttribute('aria-label', nextState ? 'Close main menu' : 'Open main menu');

    if (nextState) {
      menu.classList.remove('hidden');
      if (openIcon && closeIcon) {
        openIcon.classList.add('hidden');
        closeIcon.classList.remove('hidden');
      }
    } else {
      menu.classList.add('hidden');
      if (openIcon && closeIcon) {
        openIcon.classList.remove('hidden');
        closeIcon.classList.add('hidden');
      }
    }
  });

  // Automatically close mobile menu when a navigation anchor is clicked
  const mobileLinks = menu.querySelectorAll('a[href^="#"]');
  mobileLinks.forEach((link) => {
    link.addEventListener('click', () => {
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.setAttribute('aria-label', 'Open main menu');
      menu.classList.add('hidden');
      if (openIcon && closeIcon) {
        openIcon.classList.remove('hidden');
        closeIcon.classList.add('hidden');
      }
    });
  });
}

