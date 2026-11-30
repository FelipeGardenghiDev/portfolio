/**
 * Dual Persona Controller (Split Gateway / Tech / Musician)
 * Defaults to 'split' on root (felipegardenghi.com.br/).
 * Routes cleanly via pathname: '/', '/tech', and '/music'.
 */

const PERSONA_PATHS = {
  split: '/',
  tech: '/tech',
  music: '/music',
};

function resolvePersonaFromLocation() {
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (path === '/tech' || path === '/tech.html') return 'tech';
  if (path === '/music' || path === '/music.html') return 'music';

  // Legacy query/hash deep-link compatibility
  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash.toLowerCase();
  if (params.get('mode') === 'tech' || hash === '#tech') return 'tech';
  if (params.get('mode') === 'music' || hash.startsWith('#music')) return 'music';

  return 'split';
}

export function initPersona() {
  const initialPersona = resolvePersonaFromLocation();
  const currentPath = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const desiredPath = PERSONA_PATHS[initialPersona];

  // Normalize legacy ?mode= / #hash / trailing slashes to clean route path without adding history entry
  const cleanUrl = new URL(window.location.href);
  const hadLegacyMode = cleanUrl.searchParams.has('mode') || cleanUrl.hash === '#tech' || cleanUrl.hash.startsWith('#music') || cleanUrl.hash === '#split';
  if (currentPath !== desiredPath || hadLegacyMode) {
    cleanUrl.pathname = desiredPath;
    cleanUrl.searchParams.delete('mode');
    if (cleanUrl.hash === '#tech' || cleanUrl.hash.startsWith('#music') || cleanUrl.hash === '#split') {
      cleanUrl.hash = '';
    }
    window.history.replaceState({ persona: initialPersona }, '', cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
  }

  setPersona(initialPersona, false);

  // Click handler for all persona triggers (navbar, split sides, buttons)
  document.addEventListener('click', (e) => {
    // Shield: Ignore clicks originating from or around the floating language selector
    if (e.target.closest('.figma-floating-nav, .lang-selector-group, [data-lang-btn]')) {
      return;
    }
    const tab = e.target.closest('[data-persona-btn]');
    if (!tab) return;
    e.preventDefault();
    const targetPersona = tab.getAttribute('data-persona-btn');
    if (targetPersona) {
      setPersona(targetPersona, true);
    }
  });

  // Keyboard accessibility (Enter / Space) for role="button" persona panels
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const active = document.activeElement;
    if (!active || active.tagName === 'A' || active.tagName === 'BUTTON') return;
    const tab = active.closest('[data-persona-btn]');
    if (!tab) return;
    e.preventDefault();
    const targetPersona = tab.getAttribute('data-persona-btn');
    if (targetPersona) {
      setPersona(targetPersona, true);
    }
  });

  // Handle browser back/forward navigation across /, /tech, /music
  window.addEventListener('popstate', () => {
    setPersona(resolvePersonaFromLocation(), false);
  });
}

export function setPersona(persona, updateUrl = true) {
  const validPersona = ['tech', 'music', 'split'].includes(persona) ? persona : 'split';
  document.documentElement.setAttribute('data-persona', validPersona);

  // Update switcher buttons state
  document.querySelectorAll('[data-persona-btn]').forEach((btn) => {
    const btnPersona = btn.getAttribute('data-persona-btn');
    const isActive = btnPersona === validPersona;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-checked', isActive ? 'true' : 'false');
  });

  // URL synchronization using clean path routes (/, /tech, /music)
  if (updateUrl) {
    const targetPath = PERSONA_PATHS[validPersona];
    const url = new URL(window.location.href);
    url.searchParams.delete('mode');
    url.hash = '';
    const targetUrl = targetPath + (url.searchParams.toString() ? '?' + url.searchParams.toString() : '');
    const currentNorm = (window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/') + window.location.search;
    if (currentNorm !== targetUrl) {
      window.history.pushState({ persona: validPersona }, '', targetUrl);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Dispatch custom event for visualizers and other controllers
  window.dispatchEvent(new CustomEvent('persona-change', { detail: { persona: validPersona } }));
}
