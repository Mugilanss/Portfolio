// ═══════════════════════════════════════════════
//  main.js — Portfolio Entry Point
//  Boots Three.js scenes, cursor, and RAF loop
// ═══════════════════════════════════════════════

import { initReveal } from './utils/scrollTrigger.js';
import { initCursor } from './components/cursor.js';
import { initNavbar } from './components/navbar.js';
import { initHero }   from './sections/hero.js';
import { initAbout }  from './sections/about.js';
import { initProjects } from './sections/projects.js';
import { initContact }  from './sections/contact.js';

// ── All active scenes (each returns an { update(t, dt) } tick fn) ──
const tickers = [];

async function boot() {
  // DOM-first init
  initReveal();
  initCursor();
  initNavbar();

  // Three.js sections — each returns a tick function
  const heroTick    = initHero(document.getElementById('hero-canvas'));
  const aboutTick   = initAbout(document.getElementById('about-canvas'));
  const projectsTick = initProjects(document.getElementById('projects-canvas'));
  const contactTick  = initContact(document.getElementById('contact-canvas'));

  tickers.push(heroTick, aboutTick, projectsTick, contactTick);

  // ── Master RAF loop ──
  let last = 0;
  function raf(ts) {
    const dt = Math.min((ts - last) / 1000, 0.05); // cap dt at 50ms
    last = ts;
    tickers.forEach(tick => tick && tick(ts * 0.001, dt));
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);
}

boot();