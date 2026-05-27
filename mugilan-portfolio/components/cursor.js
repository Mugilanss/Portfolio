// ═══════════════════════════════════════════════
//  cursor.js — Magnetic custom cursor
//  Dot follows mouse exactly; ring lerps behind
// ═══════════════════════════════════════════════

export function initCursor() {
  const dot  = document.getElementById('cursor-dot');
  const ring = document.getElementById('cursor-ring');

  if (!dot || !ring) return;

  // Hide default cursor on the whole page
  document.body.style.cursor = 'none';

  let mouseX = -100, mouseY = -100;
  let ringX  = -100, ringY  = -100;

  // ── Track raw mouse ──
  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  // ── Hide when leaving window ──
  document.addEventListener('mouseleave', () => {
    dot.style.opacity  = '0';
    ring.style.opacity = '0';
  });

  document.addEventListener('mouseenter', () => {
    dot.style.opacity  = '1';
    ring.style.opacity = '0.6';
  });

  // ── Click pulse ──
  window.addEventListener('mousedown', () => {
    ring.style.transform = 'translate(-50%, -50%) scale(0.7)';
    ring.style.borderColor = 'var(--accent3)';
  });

  window.addEventListener('mouseup', () => {
    ring.style.transform = 'translate(-50%, -50%) scale(1)';
    ring.style.borderColor = 'var(--accent)';
  });

  // ── Hover states ──
  const interactables = 'a, button, [data-cursor], .project-card, .skill-tags span, .nav-cta';

  function addHoverListeners() {
    document.querySelectorAll(interactables).forEach((el) => {
      el.addEventListener('mouseenter', () => {
        ring.style.width       = '52px';
        ring.style.height      = '52px';
        ring.style.borderColor = 'var(--accent3)';
        ring.style.opacity     = '1';
        dot.style.transform    = 'translate(-50%, -50%) scale(2)';
        dot.style.background   = 'var(--accent3)';
      });

      el.addEventListener('mouseleave', () => {
        ring.style.width       = '32px';
        ring.style.height      = '32px';
        ring.style.borderColor = 'var(--accent)';
        ring.style.opacity     = '0.6';
        dot.style.transform    = 'translate(-50%, -50%) scale(1)';
        dot.style.background   = 'var(--accent)';
      });
    });
  }

  addHoverListeners();

  // Re-run after any dynamic content loads
  const mutObs = new MutationObserver(addHoverListeners);
  mutObs.observe(document.body, { childList: true, subtree: true });

  // ── Animation loop — ring lerps toward mouse ──
  function lerp(a, b, t) { return a + (b - a) * t; }

  function tick() {
    // Dot: instant
    dot.style.left = mouseX + 'px';
    dot.style.top  = mouseY + 'px';

    // Ring: smooth follow
    ringX = lerp(ringX, mouseX, 0.12);
    ringY = lerp(ringY, mouseY, 0.12);
    ring.style.left = ringX + 'px';
    ring.style.top  = ringY + 'px';

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}