// ═══════════════════════════════════════════════
//  scrollTrigger.js — lightweight scroll observer
//  Drives section visibility + reveal animations
// ═══════════════════════════════════════════════

const callbacks = new Map(); // element → { onEnter, onLeave, onProgress }

let ticking = false;
let scrollY = window.scrollY;

// ── IntersectionObserver for enter/leave ──
const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      const cbs = callbacks.get(entry.target);
      if (!cbs) return;
      if (entry.isIntersecting) {
        cbs.onEnter && cbs.onEnter(entry);
      } else {
        cbs.onLeave && cbs.onLeave(entry);
      }
    });
  },
  { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] }
);

// ── Scroll progress per section ──
window.addEventListener('scroll', () => {
  scrollY = window.scrollY;
  if (!ticking) {
    requestAnimationFrame(() => {
      callbacks.forEach((cbs, el) => {
        if (!cbs.onProgress) return;
        const rect = el.getBoundingClientRect();
        const vh = window.innerHeight;
        // progress: 0 when top hits bottom of viewport, 1 when bottom leaves top
        const progress = 1 - Math.max(0, Math.min(1, rect.bottom / (vh + rect.height)));
        cbs.onProgress(progress, rect);
      });
      ticking = false;
    });
    ticking = true;
  }
}, { passive: true });

/**
 * Register a scroll trigger on an element.
 * @param {Element} el
 * @param {{ onEnter?, onLeave?, onProgress? }} cbs
 */
export function onScroll(el, cbs) {
  callbacks.set(el, cbs);
  io.observe(el);
}

/**
 * Auto-reveal elements with class "reveal" when they enter the viewport.
 */
export function initReveal() {
  const els = document.querySelectorAll('.reveal');
  const revealIO = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          // stagger delay via data-delay attribute
          const delay = entry.target.dataset.delay || 0;
          setTimeout(() => {
            entry.target.classList.add('visible');
          }, delay);
          revealIO.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  els.forEach((el) => revealIO.observe(el));
}