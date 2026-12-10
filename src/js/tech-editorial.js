/**
 * Tech Editorial Controller
 * Smooth section navigation, scroll-spy, category filtering, and keyboard triggers
 */

export function initTechEditorial() {
  const navLinks = document.querySelectorAll('.tech-nav-link[data-tech-nav]');
  const navTriggers = document.querySelectorAll('[data-tech-nav]');
  const filterButtons = document.querySelectorAll('[data-tech-filter]');
  const projectRows = document.querySelectorAll('.tech-project-row');

  // 1. Smooth scroll navigation inside /tech
  navTriggers.forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      const targetId = trigger.getAttribute('data-tech-nav');
      if (!targetId) return;
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;

      e.preventDefault();
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });

      navLinks.forEach((link) => {
        link.classList.toggle('active', link.getAttribute('data-tech-nav') === targetId);
      });
    });
  });

  // 2. Scroll-spy for Tech navbar links
  const techSections = Array.from(navLinks)
    .map((btn) => document.getElementById(btn.getAttribute('data-tech-nav') || ''))
    .filter(Boolean);

  if (techSections.length > 0 && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        if (document.documentElement.getAttribute('data-persona') !== 'tech') return;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle('active', link.getAttribute('data-tech-nav') === id);
            });
          }
        });
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0 }
    );
    techSections.forEach((sec) => observer.observe(sec));
  }

  // 3. Project category filtering
  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const category = btn.getAttribute('data-tech-filter') || 'all';
      filterButtons.forEach((b) => b.classList.toggle('active', b === btn));

      projectRows.forEach((row) => {
        const rowCat = row.getAttribute('data-tech-category');
        const show = category === 'all' || rowCat === category;
        row.hidden = !show;
      });
    });
  });

  // 4. Keyboard support for opening case study modal on project rows
  projectRows.forEach((row) => {
    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        row.click();
      }
    });
  });
}
