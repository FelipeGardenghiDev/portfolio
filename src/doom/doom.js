/**
 * DOOM (1993) Minimalist Controller — felipegardenghi.com.br/doom
 * Includes classic "novert" patch (locks mouse Y-axis so moving mouse forward/back
 * does not walk the player while preserving smooth horizontal turning).
 */

const DOOM_BUNDLE_URL = 'https://v8.js-dos.com/bundles/doom.jsdos';

let dosInstance = null;
let novertEnabled = true;

/**
 * Classic DOOM "novert" behavior at the browser level:
 * Zeroes MouseEvent.movementY while pointer is locked inside #dos (or interacting with the DOS canvas),
 * preventing forward/backward movement on vertical mouse motion.
 */
function installNovertPatch() {
  const desc = Object.getOwnPropertyDescriptor(MouseEvent.prototype, 'movementY');
  if (!desc || !desc.get || !desc.configurable) return;

  const originalGetter = desc.get;
  Object.defineProperty(MouseEvent.prototype, 'movementY', {
    configurable: true,
    enumerable: desc.enumerable,
    get() {
      if (novertEnabled) {
        const dosHost = document.getElementById('dos');
        const locked = document.pointerLockElement;
        const isLockedInDos = locked && dosHost && dosHost.contains(locked);
        const isCanvasTarget =
          this.target instanceof HTMLCanvasElement && dosHost && dosHost.contains(this.target);
        if (isLockedInDos || isCanvasTarget) {
          return 0;
        }
      }
      return originalGetter.call(this);
    },
  });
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
        reject(new Error('Falha ao carregar js-dos v8 (WebAssembly).'));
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
    startBtn.textContent = '[ CARREGANDO DOOM.EXE... ]';
  }

  try {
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
      kiosk: true,
    });

    if (resetBtn) resetBtn.disabled = false;
  } catch (err) {
    if (splash) splash.hidden = false;
    if (errorEl) {
      errorEl.textContent = err?.message || 'Erro ao iniciar DOOM.';
      errorEl.hidden = false;
    }
    if (startBtn) {
      startBtn.disabled = false;
      startBtn.textContent = '[ TENTAR NOVAMENTE ]';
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
  } else if (document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  } else if (document.webkitExitFullscreen) {
    document.webkitExitFullscreen();
  }
}

installNovertPatch();

document.addEventListener('DOMContentLoaded', () => {
  const splash = document.getElementById('doom-splash');
  const startBtn = document.getElementById('doom-start-btn');
  const resetBtn = document.getElementById('doom-reset-btn');
  const fsBtn = document.getElementById('doom-fullscreen-btn');
  const novertCheckbox = document.getElementById('doom-novert');

  if (novertCheckbox) {
    novertEnabled = novertCheckbox.checked;
    novertCheckbox.addEventListener('change', () => {
      novertEnabled = novertCheckbox.checked;
    });
  }

  const handleStart = (e) => {
    if (e) e.stopPropagation();
    if (!startBtn || !startBtn.disabled) {
      launchDoom();
    }
  };

  if (startBtn) startBtn.addEventListener('click', handleStart);
  if (splash) splash.addEventListener('click', handleStart);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && splash && !splash.hidden) {
      e.preventDefault();
      handleStart();
    }
  });

  if (resetBtn) resetBtn.addEventListener('click', () => launchDoom());
  if (fsBtn) fsBtn.addEventListener('click', toggleFullscreen);
});
