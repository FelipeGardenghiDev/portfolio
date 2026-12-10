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
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    modal.classList.remove('modal--open');
    document.body.style.overflow = '';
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
    closeBtn.addEventListener('click', closeModal);
  }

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
  closeLabel: {
    pt: 'Fechar janela do currículo',
    en: 'Close resume dialog',
    es: 'Cerrar ventana del currículum',
    de: 'Lebenslauf-Fenster schließen',
  },
  page1Label: {
    pt: '// PÁGINA 1 — PERFIL, HABILIDADES & EXPERIÊNCIA',
    en: '// PAGE 1 — PROFILE, SKILLS & EXPERIENCE',
    es: '// PÁGINA 1 — PERFIL, HABILIDADES Y EXPERIENCIA',
    de: '// SEITE 1 — PROFIL, KOMPETENZEN & ERFAHRUNG',
  },
  page2Label: {
    pt: '// PÁGINA 2 — PROJETOS, FORMAÇÃO & CURSOS',
    en: '// PAGE 2 — PROJECTS, EDUCATION & COURSES',
    es: '// PÁGINA 2 — PROYECTOS, FORMACIÓN Y CURSOS',
    de: '// SEITE 2 — PROJEKTE, STUDIUM & ZERTIFIKATE',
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
};

const PROFILE_META = {
  dev: {
    badge: {
      pt: '2 Páginas Verificadas · Backend & Full-Stack',
      en: '2-Page Verified PDF · Backend & Full-Stack',
      es: '2 Páginas Verificadas · Backend y Full-Stack',
      de: '2 Seiten Verifiziert · Backend & Full-Stack',
    },
    subtitle: {
      pt: 'DESENVOLVEDOR BACKEND / FULL-STACK | ENGENHARIA DE SOFTWARE, CIÊNCIA DE DADOS & IA',
      en: 'BACKEND / FULL-STACK DEVELOPER | SOFTWARE ENGINEERING, DATA SCIENCE & AI',
      es: 'DESARROLLADOR BACKEND / FULL-STACK | INGENIERÍA DE SOFTWARE, CIENCIA DE DATOS E IA',
      de: 'BACKEND / FULL-STACK-ENTWICKLER | SOFTWARE ENGINEERING, DATA SCIENCE & KI',
    },
    pdfHref: '/resume/felipe-gardenghi-cv.pdf',
    pdfDownload: 'felipe-gardenghi-cv.pdf',
    p1Webp: '/resume/page-1.webp',
    p1Png: '/resume/page-1.png',
    p2Webp: '/resume/page-2.webp',
    p2Png: '/resume/page-2.png',
    alt: {
      pt: 'Currículo de Desenvolvedor de Felipe Gardenghi',
      en: "Felipe Gardenghi's Developer CV",
      es: 'Currículum de Desarrollador de Felipe Gardenghi',
      de: 'Entwickler-Lebenslauf von Felipe Gardenghi',
    },
  },
  dados: {
    badge: {
      pt: '2 Páginas Verificadas · Analista & Cientista de Dados',
      en: '2-Page Verified PDF · Data Analyst & Scientist',
      es: '2 Páginas Verificadas · Analista y Científico de Datos',
      de: '2 Seiten Verifiziert · Data Analyst & Scientist',
    },
    subtitle: {
      pt: 'ANALISTA / CIENTISTA DE DADOS | PYTHON, SQL (ORACLE), POWER BI & MACHINE LEARNING',
      en: 'DATA ANALYST / DATA SCIENTIST | PYTHON, SQL (ORACLE), POWER BI & MACHINE LEARNING',
      es: 'ANALISTA / CIENTÍFICO DE DATOS | PYTHON, SQL (ORACLE), POWER BI Y MACHINE LEARNING',
      de: 'DATA ANALYST / DATA SCIENTIST | PYTHON, SQL (ORACLE), POWER BI & MACHINE LEARNING',
    },
    pdfHref: '/resume/felipe-gardenghi-dados.pdf',
    pdfDownload: 'felipe-gardenghi-dados.pdf',
    p1Webp: '/resume/dados-page-1.webp',
    p1Png: '/resume/dados-page-1.png',
    p2Webp: '/resume/dados-page-2.webp',
    p2Png: '/resume/dados-page-2.png',
    alt: {
      pt: 'Currículo de Analista e Cientista de Dados de Felipe Gardenghi',
      en: "Felipe Gardenghi's Data Analyst & Scientist CV",
      es: 'Currículum de Analista y Científico de Datos de Felipe Gardenghi',
      de: 'Data-Science-Lebenslauf von Felipe Gardenghi',
    },
  },
  suporte: {
    badge: {
      pt: '2 Páginas Verificadas · Suporte N2 & Sustentação ERP',
      en: '2-Page Verified PDF · Systems Support & ERP',
      es: '2 Páginas Verificadas · Soporte N2 y ERP',
      de: '2 Seiten Verifiziert · IT-Support L2 & ERP',
    },
    subtitle: {
      pt: 'ANALISTA DE SUPORTE TÉCNICO & SUSTENTAÇÃO DE SISTEMAS (TI / N2) | TOTVS PROTHEUS & ORACLE',
      en: 'TECHNICAL SUPPORT ANALYST & SYSTEMS OPERATIONS (IT / L2) | TOTVS PROTHEUS & ORACLE DB',
      es: 'ANALISTA DE SOPORTE TÉCNICO Y OPERACIONES (TI / N2) | TOTVS PROTHEUS Y ORACLE',
      de: 'IT-SUPPORT-ANALYST & SYSTEMBETRIEB (L2) | TOTVS PROTHEUS & ORACLE DB',
    },
    pdfHref: '/resume/felipe-gardenghi-suporte.pdf',
    pdfDownload: 'felipe-gardenghi-suporte-n2.pdf',
    p1Webp: '/resume/suporte-page-1.webp',
    p1Png: '/resume/suporte-page-1.png',
    p2Webp: '/resume/suporte-page-2.webp',
    p2Png: '/resume/suporte-page-2.png',
    alt: {
      pt: 'Currículo de Suporte Técnico de Felipe Gardenghi',
      en: "Felipe Gardenghi's IT Support CV",
      es: 'Currículum de Soporte Técnico de Felipe Gardenghi',
      de: 'IT-Support-Lebenslauf von Felipe Gardenghi',
    },
  },
};

function updateModalView() {
  const rawLang = getLang();
  const langKey = ['pt', 'en', 'es', 'de'].includes(rawLang) ? rawLang : 'pt';
  const meta = PROFILE_META[currentProfile] || PROFILE_META.dev;

  const title = document.getElementById('cv-modal-title');
  const badge = document.getElementById('cv-modal-badge');
  const downloadLink = document.querySelector('#cv-modal a[download]');
  const downloadText = document.getElementById('cv-modal-download-text');
  const closeBtn = document.getElementById('cv-modal-close-btn');
  const subtitle = document.querySelector('#cv-modal .modal-title-group .text-muted');

  const tabDev = document.getElementById('cv-tab-dev');
  const tabDados = document.getElementById('cv-tab-dados');
  const tabSuporte = document.getElementById('cv-tab-suporte');

  const page1Webp = document.getElementById('cv-page-1-webp');
  const page1Img = document.getElementById('cv-page-1-img');
  const page2Webp = document.getElementById('cv-page-2-webp');
  const page2Img = document.getElementById('cv-page-2-img');

  const page1Label = document.getElementById('cv-page-1-label');
  const page2Label = document.getElementById('cv-page-2-label');

  // 1. Tab buttons label (4 languages)
  if (tabDev) tabDev.textContent = COMMON_I18N.tabs.dev[langKey];
  if (tabDados) tabDados.textContent = COMMON_I18N.tabs.dados[langKey];
  if (tabSuporte) tabSuporte.textContent = COMMON_I18N.tabs.suporte[langKey];

  // 2. Unified Title + Profile-specific Badge & Subtitle (4 languages)
  if (title) title.textContent = COMMON_I18N.title[langKey];
  if (badge) badge.textContent = meta.badge[langKey];
  if (subtitle) subtitle.textContent = meta.subtitle[langKey];

  // 3. Download link destination & filename
  if (downloadLink) {
    downloadLink.setAttribute('href', meta.pdfHref);
    downloadLink.setAttribute('download', meta.pdfDownload);
  }
  if (downloadText) downloadText.textContent = COMMON_I18N.download[langKey];
  if (closeBtn) closeBtn.setAttribute('aria-label', COMMON_I18N.closeLabel[langKey]);

  // 4. Page Labels & Image Sources (WebP + PNG)
  if (page1Label) page1Label.textContent = COMMON_I18N.page1Label[langKey];
  if (page2Label) page2Label.textContent = COMMON_I18N.page2Label[langKey];

  const altBase = meta.alt[langKey];
  if (page1Webp) page1Webp.setAttribute('srcset', meta.p1Webp);
  if (page1Img) {
    page1Img.setAttribute('src', meta.p1Png);
    page1Img.setAttribute('alt', `1 — ${altBase}`);
  }
  if (page2Webp) page2Webp.setAttribute('srcset', meta.p2Webp);
  if (page2Img) {
    page2Img.setAttribute('src', meta.p2Png);
    page2Img.setAttribute('alt', `2 — ${altBase}`);
  }
}
