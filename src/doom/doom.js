/**
 * DOOM (1993) Easter Egg Controller — felipegardenghi.com.br/doom
 * Loads official DOOM Shareware bundle inside js-dos v8 (WebAssembly DOSBox).
 */

const DOOM_BUNDLE_URL = 'https://v8.js-dos.com/bundles/doom.jsdos';

let dosInstance = null;

function setStatus(text, state = 'idle') {
  const statusEl = document.getElementById('doom-status-text');
  const ledEl = document.getElementById('doom-led');
  if (statusEl) statusEl.textContent = text;
  if (ledEl) {
    ledEl.classList.remove('doom-led--live', 'doom-led--error');
    if (state === 'live') ledEl.classList.add('doom-led--live');
    if (state === 'error') ledEl.classList.add('doom-led--error');
  }
}

function waitForJsDos(timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    if (typeof window.Dos === 'function') {
      resolve(window.Dos);
      return;
    }
    const start = Date.now();
    const timer = setInterval(() => {
      if (typeof window.Dos === 'function') {
        clearInterval(timer);
        resolve(window.Dos);
      } else if (Date.now() - start > timeoutMs) {
        clearInterval(timer);
        reject(new Error('Tempo esgotado ao carregar o motor WebAssembly js-dos v8.'));
      }
    }, 100);
  });
}

async function launchDoom() {
  const host = document.getElementById('dos');
  const splash = document.getElementById('doom-splash');
  const startBtn = document.getElementById('doom-start-btn');
  const resetBtn = document.getElementById('doom-reset-btn');
  const errorEl = document.getElementById('doom-error-msg');

  if (!host) return;

  if (errorEl) {
    errorEl.hidden = true;
    errorEl.textContent = '';
  }
  if (startBtn) {
    startBtn.disabled = true;
    const span = startBtn.querySelector('span');
    if (span) span.textContent = 'CARREGANDO WASM...';
  }
  setStatus('BOOTING DOSBOX WEBASSEMBLY & DOOM.JSDOS...', 'idle');

  try {
    // Clean up any previous instance
    if (dosInstance && typeof dosInstance.stop === 'function') {
      try {
        await dosInstance.stop();
      } catch {
        // Ignore teardown issues
      }
      dosInstance = null;
    }
    host.innerHTML = '';

    const DosFn = await waitForJsDos();
    if (splash) splash.hidden = true;

    dosInstance = DosFn(host, {
      url: DOOM_BUNDLE_URL,
      autoStart: true,
      theme: 'dark',
      noCloud: true,
      noNetworking: true,
      kiosk: false,
    });

    setStatus('RUNNING · DOOM (1993) · WEBASSEMBLY LIVE', 'live');
    if (resetBtn) resetBtn.disabled = false;
  } catch (err) {
    setStatus('BOOT ERROR · CHECK CONNECTION & RETRY', 'error');
    if (splash) splash.hidden = false;
    if (errorEl) {
      errorEl.textContent = err?.message || 'Não foi possível inicializar o emulador DOOM.';
      errorEl.hidden = false;
    }
    if (startBtn) {
      startBtn.disabled = false;
      const span = startBtn.querySelector('span');
      if (span) span.textContent = 'TENTAR NOVAMENTE';
    }
  }
}

function toggleFullscreen() {
  const viewport = document.getElementById('doom-viewport');
  if (!viewport) return;

  const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
  if (!fsEl) {
    if (viewport.requestFullscreen) {
      viewport.requestFullscreen().catch(() => {});
    } else if (viewport.webkitRequestFullscreen) {
      viewport.webkitRequestFullscreen();
    }
  } else {
    if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    } else if (document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const startBtn = document.getElementById('doom-start-btn');
  const resetBtn = document.getElementById('doom-reset-btn');
  const fsBtn = document.getElementById('doom-fullscreen-btn');

  if (startBtn) {
    startBtn.addEventListener('click', () => {
      launchDoom();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      launchDoom();
    });
  }

  if (fsBtn) {
    fsBtn.addEventListener('click', toggleFullscreen);
  }
});
