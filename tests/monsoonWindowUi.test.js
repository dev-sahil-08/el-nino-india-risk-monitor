import test from 'node:test';
import assert from 'node:assert/strict';
import {renderDashboard} from '../src/components/dashboard.js';
import {renderNavbar} from '../src/components/navbar.js';

test('Monsoon Window UI includes an accessible timeline, selected-day detail and linked navigation',()=>{
  const dashboard=renderDashboard();
  const navbar=renderNavbar();
  assert.match(dashboard,/<section id="monsoon-window"/);
  assert.match(dashboard,/id="monsoon-window-timeline"[^>]*role="group"/);
  assert.match(dashboard,/id="monsoon-window-detail"[^>]*aria-live="polite"/);
  assert.match(dashboard,/id="monsoon-window-patterns"/);
  assert.match(dashboard,/id="monsoon-window-meaning"/);
  assert.match(dashboard,/Only forecast dates supplied by the existing weather feed are shown/);
  assert.match(navbar,/href="#monsoon-window"/);
});
