// ═══════════════════════════════════════════════
//  navbar.js — Scroll-aware floating nav
//  Highlights active section, hides on scroll down
// ═══════════════════════════════════════════════

export function initNavbar() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;

  const sections = ['hero', 'about', 'projects', 'contact'];
  const links    = navbar.querySelectorAll('.nav-links a');

  let lastScrollY = window.scrollY;
  let hidden = false;

  // ── Active section tracker ──
  const sectionEls = sections.map(id => document.getElementById(id)).filter(Boolean);

  function getActiveSection() {
    const mid = window.scrollY + window.innerHeight * 0.4;
    let active = sectionEls[0];
    for (const el of sectionEls) {
      if (el.offsetTop <= mid) active = el;
    }
    return active ? active.id : 'hero';
  }

  function updateActiveLink(id) {
    links.forEach(link => {
      const href = link.getAttribute('href').replace('#', '');
      link.classList.toggle('active', href === id);
    });
  }

  // ── Scroll behavior ──
  let ticking = false;

  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;

    requestAnimationFrame(() => {
      const currentY = window.scrollY;
      const delta    = currentY - lastScrollY;

      // Hide navbar on fast scroll down, show on scroll up
      if (delta > 8 && currentY > 100) {
        if (!hidden) {
          navbar.style.transform = 'translateY(-100%)';
          hidden = true;
        }
      } else if (delta < -4 || currentY < 60) {
        if (hidden) {
          navbar.style.transform = 'translateY(0)';
          hidden = false;
        }
      }

      // Add solid bg when scrolled past hero
      if (currentY > 80) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }

      updateActiveLink(getActiveSection());
      lastScrollY = currentY;
      ticking = false;
    });
  }, { passive: true });

  // ── Add transition style to navbar ──
  navbar.style.transition = 'transform 0.4s cubic-bezier(0.19,1,0.22,1), background 0.3s';

  // ── Smooth scroll on nav link click ──
  links.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.querySelector(link.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  // Initial active state
  updateActiveLink('hero');
}