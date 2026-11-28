import { connect } from './monitor.js';
import { renderNavbar, initNavbarInteractions } from './components/navbar.js';
import { renderDashboard } from './components/dashboard.js';

/**
 * Bootstrap Application
 */
function initApp() {
  const appContainer = document.getElementById('app');
  if (!appContainer) {
    console.error('Root element #app not found');
    return;
  }

  // Clear initial scaffolding content and assemble complete layout
  appContainer.innerHTML = `
    ${renderNavbar()}
    ${renderDashboard()}
  `;

  // Attach interactive events (mobile menu toggle, anchor smooth-close)
  initNavbarInteractions(appContainer); connect();
}

// Initialize on DOM readiness
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

