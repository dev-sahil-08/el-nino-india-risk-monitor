const NAV_ITEMS = [
  {label:'Local forecast', href:'#monsoon-monitor', icon:'<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M8 3v4m8-4v4M3.5 10h17"/>'},
  {label:'Monsoon Window', href:'#monsoon-window', icon:'<path d="M12 3.25 6.1 10.4a7.3 7.3 0 1 0 11.8 0L12 3.25Z"/>'},
  {label:'What it means', href:'#india-risk-map', icon:'<path d="M20 4C10 4 5 8 5 14a6 6 0 0 0 6 6c6 0 9-6 9-16Z"/><path d="M4 21c3-5 7-8 12-11"/>'},
  {label:'Climate outlook', href:'#el-nino-tracker', icon:'<path d="M2 8c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 13c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 18c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/>'},
  {label:'Data & sources', href:'#knowledge-centre', icon:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>'},
];

export function renderNavbar() {
  const links = NAV_ITEMS.map(({label,href,icon}) => `<a href="${href}"><svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">${icon}</svg><span>${label}</span></a>`).join('');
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
  const navigationLinks = context.querySelectorAll('.desktop-nav a[href^="#"], .mobile-nav a[href^="#"]');
  const updateCurrentLink = () => {
    const currentHash = window.location.hash;
    navigationLinks.forEach(link => {
      if (currentHash && link.getAttribute('href') === currentHash) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };
  updateCurrentLink();
  window.addEventListener('hashchange', updateCurrentLink);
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
