const NAV_ITEMS = [
  { label: 'Local forecast', href: '#monsoon-monitor' },
  { label: 'Monsoon Window', href: '#monsoon-window' },
  { label: 'What it means', href: '#india-risk-map' },
  { label: 'Climate outlook', href: '#el-nino-tracker' },
  { label: 'Data & sources', href: '#knowledge-centre' },
];

export function renderNavbar() {
  const links = NAV_ITEMS.map(({label,href}) => `<a href="${href}">${label}</a>`).join('');
  return `
    <header class="site-header">
      <div class="nav-shell">
        <a href="#dashboard" class="brand-lockup" aria-label="El Niño India home">
          <span class="brand-symbol" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M7 22c3-7 7-11 13-13-1 6-5 12-13 13Z"/><path d="M8 24c4-5 8-8 15-10"/></svg></span>
          <span class="brand-name">El Niño India<small>Weather, in context</small></span>
        </a>
        <nav class="desktop-nav" aria-label="Main navigation">${links}</nav>
        <button type="button" class="menu-toggle" id="mobile-menu-toggle" aria-controls="mobile-nav-menu" aria-expanded="false" aria-label="Open main menu">
          <svg id="menu-open-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
          <svg id="menu-close-icon" class="hidden" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
        </button>
      </div>
      <nav id="mobile-nav-menu" class="mobile-nav hidden" aria-label="Mobile navigation">${links}</nav>
    </header>
  `.trim();
}

export function initNavbarInteractions(context = document) {
  const toggleBtn = context.querySelector('#mobile-menu-toggle');
  const menu = context.querySelector('#mobile-nav-menu');
  const openIcon = context.querySelector('#menu-open-icon');
  const closeIcon = context.querySelector('#menu-close-icon');
  if (!toggleBtn || !menu) return;

  const closeMenu = () => {
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.setAttribute('aria-label', 'Open main menu');
    menu.classList.add('hidden');
    openIcon?.classList.remove('hidden');
    closeIcon?.classList.add('hidden');
  };
  toggleBtn.addEventListener('click', () => {
    const expanded = toggleBtn.getAttribute('aria-expanded') === 'true';
    if (expanded) closeMenu();
    else {
      toggleBtn.setAttribute('aria-expanded', 'true');
      toggleBtn.setAttribute('aria-label', 'Close main menu');
      menu.classList.remove('hidden');
      openIcon?.classList.add('hidden');
      closeIcon?.classList.remove('hidden');
    }
  });
  menu.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', closeMenu));
}
