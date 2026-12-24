/**
 * CV Previewer Modal Controller
 * Features:
 * - Profile Switcher: Developer (Backend/Full-Stack) vs Data Analyst/Scientist vs IT Support (N2/ERP)
 * - Modern WebP image rendering with PNG fallback
 * - Complete keyboard focus trapping (A11y)
 * - Full 4-language synchronization (PT / EN / ES / DE)
 */
import { getLang } from './i18n.js';

const VALID_PROFILES = ['dev', 'dados', 'suporte'];

let lastActiveElement = null;
let currentProfile = 'dev'; // 'dev' | 'dados' | 'suporte'
let activeOpenCvModalFn = null;
let pushedCvHistory = false;

export function openCvModal(profile = 'dev') {
  if (activeOpenCvModalFn) {
    activeOpenCvModalFn(profile);
  }
}

export function initCvModal() {
  const modal = document.getElementById('cv-modal');
  if (!modal) return;

  const openButtons = document.querySelectorAll('[data-open-cv]');
  const closeBtn = document.getElementById('cv-modal-close-btn');
  const profileTabButtons = document.querySelectorAll('[data-cv-profile]');

  function openModal() {
    lastActiveElement = document.activeElement;
    modal.classList.add('modal--open');
    document.body.style.overflow = 'hidden';
    updateModalView();

    // Push a lightweight history entry on the same URL so Android/iOS Back gesture closes the modal
    if (!pushedCvHistory) {
      try {
        window.history.pushState(
          { ...(window.history.state || {}), cvModalOpen: true },
          '',
          window.location.pathname + window.location.search
        );
        pushedCvHistory = true;
      } catch {
        // Ignore history restrictions in sandboxed frames
      }
    }

    if (closeBtn) closeBtn.focus();
  }

  function closeModal({ fromPopstate = false } = {}) {
    if (!modal.classList.contains('modal--open')) return;
    modal.classList.remove('modal--open');
    document.body.style.overflow = '';

    if (pushedCvHistory) {
      pushedCvHistory = false;
      if (!fromPopstate) {
        try {
          window.history.back();
        } catch {
          // Ignore history restrictions
        }
      }
    }

    if (lastActiveElement && typeof lastActiveElement.focus === 'function') {
      lastActiveElement.focus();
    }
  }

  activeOpenCvModalFn = (profile = 'dev') => {
    if (profile && VALID_PROFILES.includes(profile)) {
      currentProfile = profile;
      profileTabButtons.forEach((b) => {
        const isActive = b.getAttribute('data-cv-profile') === profile;
        b.classList.toggle('cv-tab-btn--active', isActive);
        b.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });
    }
    openModal();
  };

  openButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openModal();
    });
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeModal();
    });
  }

  // Close cleanly when user presses browser/mobile Back button while CV modal is open
  window.addEventListener('popstate', () => {
    if (modal.classList.contains('modal--open')) {
      closeModal({ fromPopstate: true });
    }
  });

  // Handle profile switching tabs (Dev vs Dados vs Suporte)
  profileTabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetProfile = btn.getAttribute('data-cv-profile');
      if (targetProfile && VALID_PROFILES.includes(targetProfile)) {
        currentProfile = targetProfile;
        profileTabButtons.forEach((b) => {
          b.classList.remove('cv-tab-btn--active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('cv-tab-btn--active');
        btn.setAttribute('aria-selected', 'true');
        updateModalView();
      }
    });
  });

  // Close when clicking backdrop
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeModal();
    }
  });

  // Focus trap & Escape key
  modal.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      const focusables = modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('modal--open')) {
      closeModal();
    }
  });

  // Sync initial language-aware download links and preview sources
  updateModalView();
}

export function updateModalLang() {
  updateModalView();
}

const COMMON_I18N = {
  title: {
    pt: 'Currículo Profissional — Felipe Gardenghi',
    en: 'Curriculum Vitae — Felipe Gardenghi',
    es: 'Currículum Profesional — Felipe Gardenghi',
    de: 'Lebenslauf — Felipe Gardenghi',
  },
  download: {
    pt: 'Baixar PDF',
    en: 'Download PDF',
    es: 'Descargar PDF',
    de: 'PDF laden',
  },
  closeText: {
    pt: 'Fechar',
    en: 'Close',
    es: 'Cerrar',
    de: 'Schließen',
  },
  closeLabel: {
    pt: 'Fechar janela do currículo',
    en: 'Close resume dialog',
    es: 'Cerrar ventana del currículum',
    de: 'Lebenslauf-Fenster schließen',
  },
  page1Label: {
    pt: '// CURRÍCULO COMPLETO (1 PÁGINA A4)',
    en: '// FULL RESUME (1-PAGE A4)',
    es: '// CURRÍCULUM COMPLETO (1 PÁGINA A4)',
    de: '// VOLLSTÄNDIGER LEBENSLAUF (1 SEITE A4)',
  },
  tabs: {
    dev: {
      pt: '🚀 Desenvolvedor Backend / Full-Stack',
      en: '🚀 Backend / Full-Stack Engineer',
      es: '🚀 Desarrollador Backend / Full-Stack',
      de: '🚀 Backend / Full-Stack-Entwickler',
    },
    dados: {
      pt: '📊 Analista / Cientista de Dados',
      en: '📊 Data Analyst / Data Scientist',
      es: '📊 Analista / Científico de Datos',
      de: '📊 Data Analyst / Data Scientist',
    },
    suporte: {
      pt: '🛠️ Suporte Técnico / Sustentação N2 & ERP',
      en: '🛠️ IT Technical Support & Systems Operations (L2)',
      es: '🛠️ Soporte Técnico / Operaciones TI N2 y ERP',
      de: '🛠️ IT-Support & Systembetrieb (L2 / ERP)',
    },
  },
  tabsShort: {
    dev: {
      pt: '🚀 Dev',
      en: '🚀 Dev',
      es: '🚀 Dev',
      de: '🚀 Dev',
    },
    dados: {
      pt: '📊 Dados',
      en: '📊 Data',
      es: '📊 Datos',
      de: '📊 Daten',
    },
    suporte: {
      pt: '🛠️ Suporte',
      en: '🛠️ Support',
      es: '🛠️ Soporte',
      de: '🛠️ Support',
    },
  },
};

const PROFILE_META = {
  dev: {
    badge: {
      pt: '1 Página Verificada · Backend & Full-Stack',
      en: '1-Page Verified PDF · Backend & Full-Stack',
      es: '1 Página Verificada · Backend y Full-Stack',
      de: '1 Seite Verifiziert · Backend & Full-Stack',
    },
    subtitle: {
      pt: 'DESENVOLVEDOR BACKEND / FULL-STACK | C# .NET 8, JAVA 21, ORACLE PL/SQL, REACT & ANGULAR',
      en: 'BACKEND / FULL-STACK DEVELOPER | C# .NET 8, JAVA 21, ORACLE PL/SQL, REACT & ANGULAR',
      es: 'DESARROLLADOR BACKEND / FULL-STACK | C# .NET 8, JAVA 21, ORACLE PL/SQL, REACT Y ANGULAR',
      de: 'BACKEND / FULL-STACK-ENTWICKLER | C# .NET 8, JAVA 21, ORACLE PL/SQL, REACT & ANGULAR',
    },
    alt: {
      pt: 'Currículo de Desenvolvedor de Felipe Gardenghi',
      en: "Felipe Gardenghi's Developer CV",
      es: 'Currículum de Desarrollador de Felipe Gardenghi',
      de: 'Entwickler-Lebenslauf von Felipe Gardenghi',
    },
  },
  dados: {
    badge: {
      pt: '1 Página Verificada · Analista & Cientista de Dados',
      en: '1-Page Verified PDF · Data Analyst & Scientist',
      es: '1 Página Verificada · Analista y Científico de Datos',
      de: '1 Seite Verifiziert · Data Analyst & Scientist',
    },
    subtitle: {
      pt: 'ANALISTA / CIENTISTA DE DADOS | PYTHON, SQL (ORACLE), POWER BI & MACHINE LEARNING',
      en: 'DATA ANALYST / DATA SCIENTIST | PYTHON, SQL (ORACLE), POWER BI & MACHINE LEARNING',
      es: 'ANALISTA / CIENTÍFICO DE DATOS | PYTHON, SQL (ORACLE), POWER BI Y MACHINE LEARNING',
      de: 'DATA ANALYST / DATA SCIENTIST | PYTHON, SQL (ORACLE), POWER BI & MACHINE LEARNING',
    },
    alt: {
      pt: 'Currículo de Analista e Cientista de Dados de Felipe Gardenghi',
      en: "Felipe Gardenghi's Data Analyst & Scientist CV",
      es: 'Currículum de Analista y Científico de Datos de Felipe Gardenghi',
      de: 'Data-Science-Lebenslauf von Felipe Gardenghi',
    },
  },
  suporte: {
    badge: {
      pt: '1 Página Verificada · Suporte N2 & Sustentação ERP',
      en: '1-Page Verified PDF · Systems Support & ERP',
      es: '1 Página Verificada · Soporte N2 y ERP',
      de: '1 Seite Verifiziert · IT-Support L2 & ERP',
    },
    subtitle: {
      pt: 'ANALISTA DE SUPORTE TÉCNICO & SUSTENTAÇÃO DE SISTEMAS (TI / N2) | TOTVS PROTHEUS & ORACLE',
      en: 'TECHNICAL SUPPORT ANALYST & SYSTEMS OPERATIONS (IT / L2) | TOTVS PROTHEUS & ORACLE DB',
      es: 'ANALISTA DE SOPORTE TÉCNICO Y OPERACIONES (TI / N2) | TOTVS PROTHEUS Y ORACLE',
      de: 'IT-SUPPORT-ANALYST & SYSTEMBETRIEB (L2) | TOTVS PROTHEUS & ORACLE DB',
    },
    alt: {
      pt: 'Currículo de Suporte Técnico de Felipe Gardenghi',
      en: "Felipe Gardenghi's IT Support CV",
      es: 'Currículum de Soporte Técnico de Felipe Gardenghi',
      de: 'IT-Support-Lebenslauf von Felipe Gardenghi',
    },
  },
};

function resolveResumeAssets(profile, langKey) {
  const safeProfile = VALID_PROFILES.includes(profile) ? profile : 'dev';
  const safeLang = ['pt', 'en', 'es', 'de'].includes(langKey) ? langKey : 'pt';

  if (safeLang === 'pt') {
    if (safeProfile === 'dados') {
      return {
        pdfHref: '/resume/felipe-gardenghi-dados.pdf',
        pdfDownload: 'felipe-gardenghi-dados.pdf',
        p1Webp: '/resume/dados-page-1.webp',
        p1Png: '/resume/dados-page-1.png',
      };
    }
    if (safeProfile === 'suporte') {
      return {
        pdfHref: '/resume/felipe-gardenghi-suporte.pdf',
        pdfDownload: 'felipe-gardenghi-suporte-n2.pdf',
        p1Webp: '/resume/suporte-page-1.webp',
        p1Png: '/resume/suporte-page-1.png',
      };
    }
    return {
      pdfHref: '/resume/felipe-gardenghi-dev.pdf',
      pdfDownload: 'felipe-gardenghi-dev.pdf',
      p1Webp: '/resume/page-1.webp',
      p1Png: '/resume/page-1.png',
    };
  }

  return {
    pdfHref: `/resume/felipe-gardenghi-${safeProfile}-${safeLang}.pdf`,
    pdfDownload: `felipe-gardenghi-${safeProfile}-${safeLang}.pdf`,
    p1Webp: `/resume/${safeProfile}-${safeLang}-page-1.webp`,
    p1Png: `/resume/${safeProfile}-${safeLang}-page-1.png`,
  };
}

function updateModalView() {
  const rawLang = getLang();
  const langKey = ['pt', 'en', 'es', 'de'].includes(rawLang) ? rawLang : 'pt';
  const meta = PROFILE_META[currentProfile] || PROFILE_META.dev;
  const assets = resolveResumeAssets(currentProfile, langKey);
  const devAssets = resolveResumeAssets('dev', langKey);

  const title = document.getElementById('cv-modal-title');
  const badge = document.getElementById('cv-modal-badge');
  const downloadLink = document.querySelector('#cv-modal a[download]');
  const ctaDownloadLink = document.getElementById('tech-cta-cv-download');
  const downloadText = document.getElementById('cv-modal-download-text');
  const closeBtn = document.getElementById('cv-modal-close-btn');
  const closeText = document.getElementById('cv-modal-close-text');
  const subtitle = document.querySelector('#cv-modal .modal-title-group .text-muted');

  const tabDev = document.getElementById('cv-tab-dev');
  const tabDados = document.getElementById('cv-tab-dados');
  const tabSuporte = document.getElementById('cv-tab-suporte');

  const page1Webp = document.getElementById('cv-page-1-webp');
  const page1Img = document.getElementById('cv-page-1-img');
  const page1Label = document.getElementById('cv-page-1-label');

  // 1. Tab buttons label (desktop full + mobile compact, 4 languages)
  const syncTabLabels = (el, key) => {
    if (!el) return;
    const fullSpan = el.querySelector('.cv-tab-label-full');
    const shortSpan = el.querySelector('.cv-tab-label-short');
    if (fullSpan && shortSpan) {
      fullSpan.textContent = COMMON_I18N.tabs[key][langKey];
      shortSpan.textContent = COMMON_I18N.tabsShort[key][langKey];
    } else {
      el.textContent = COMMON_I18N.tabs[key][langKey];
    }
  };
  syncTabLabels(tabDev, 'dev');
  syncTabLabels(tabDados, 'dados');
  syncTabLabels(tabSuporte, 'suporte');

  // 2. Unified Title + Profile-specific Badge & Subtitle (4 languages)
  if (title) title.textContent = COMMON_I18N.title[langKey];
  if (badge) badge.textContent = meta.badge[langKey];
  if (subtitle) subtitle.textContent = meta.subtitle[langKey];

  // 3. Language-aware download links (Modal + Tech Footer CTA) & Close label
  if (downloadLink) {
    downloadLink.setAttribute('href', assets.pdfHref);
    downloadLink.setAttribute('download', assets.pdfDownload);
  }
  if (ctaDownloadLink) {
    ctaDownloadLink.setAttribute('href', devAssets.pdfHref);
    ctaDownloadLink.setAttribute('download', devAssets.pdfDownload);
  }
  if (downloadText) downloadText.textContent = COMMON_I18N.download[langKey];
  if (closeText) closeText.textContent = COMMON_I18N.closeText[langKey];
  if (closeBtn) closeBtn.setAttribute('aria-label', COMMON_I18N.closeLabel[langKey]);

  // 4. Single-page Preview Label & Language-aware Image Source (WebP + PNG)
  if (page1Label) page1Label.textContent = COMMON_I18N.page1Label[langKey];

  const altBase = meta.alt[langKey];
  if (page1Webp) page1Webp.setAttribute('srcset', assets.p1Webp);
  if (page1Img) {
    page1Img.setAttribute('src', assets.p1Png);
    page1Img.setAttribute('alt', altBase);
  }
}
