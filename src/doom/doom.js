/**
 * DOOM (1993) Minimalist Controller — felipegardenghi.com.br/doom
 * - Classic "novert" patch (locks mouse Y-axis so moving mouse forward/back does not walk)
 * - Fullscreen toggle + F10 shortcut + dedicated exit button (never fights DOOM's ESC menu)
 * - Multi-touch retro MS-DOS gamepad for mobile devices
 */

const DOOM_BUNDLE_URL = 'https://v8.js-dos.com/bundles/doom.jsdos';

let dosInstance = null;
let novertEnabled = true;
let currentWeapon = 2; // Starts on pistol (2), cycles 1..7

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

function getDosCanvas() {
  const host = document.getElementById('dos');
  return host ? host.querySelector('canvas') : null;
}

function dispatchDosKey(type, key, code, keyCode) {
  const target = getDosCanvas() || window;
  const ev = new KeyboardEvent(type, {
    key,
    code,
    keyCode,
    which: keyCode,
    bubbles: true,
    cancelable: true,
  });
  try {
    Object.defineProperty(ev, 'keyCode', { get: () => keyCode });
    Object.defineProperty(ev, 'which', { get: () => keyCode });
  } catch {
    // Ignore if non-configurable
  }
  target.dispatchEvent(ev);
}

function bindTouchGamepad() {
  const pad = document.getElementById('doom-touch-pad');
  if (!pad) return;

  const buttons = pad.querySelectorAll('button[data-key]');
  buttons.forEach((btn) => {
    const key = btn.getAttribute('data-key');
    const code = btn.getAttribute('data-code');
    const kc = Number(btn.getAttribute('data-kc')) || 0;
    const activePointers = new Set();

    const press = (e) => {
      e.preventDefault();
      if (e.pointerId !== undefined) {
        activePointers.add(e.pointerId);
        try {
          btn.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture errors
        }
      }
      if (!btn.classList.contains('is-pressed')) {
        btn.classList.add('is-pressed');
        dispatchDosKey('keydown', key, code, kc);
      }
    };

    const release = (e) => {
      e.preventDefault();
      if (e.pointerId !== undefined) {
        activePointers.delete(e.pointerId);
      }
      if (activePointers.size === 0 && btn.classList.contains('is-pressed')) {
        btn.classList.remove('is-pressed');
        dispatchDosKey('keyup', key, code, kc);
      }
    };

    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  // Weapon cycle button (keys 1..7)
  const weaponBtn = document.getElementById('doom-touch-weapon');
  if (weaponBtn) {
    weaponBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      currentWeapon = (currentWeapon % 7) + 1;
      const digit = String(currentWeapon);
      const kc = 48 + currentWeapon;
      weaponBtn.classList.add('is-pressed');
      weaponBtn.textContent = `ARMA ${digit}`;
      dispatchDosKey('keydown', digit, `Digit${digit}`, kc);
      setTimeout(() => {
        dispatchDosKey('keyup', digit, `Digit${digit}`, kc);
        weaponBtn.classList.remove('is-pressed');
      }, 90);
    });
    weaponBtn.addEventListener('contextmenu', (e) => e.preventDefault());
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

function exitFullscreen() {
  if (document.pointerLockElement && document.exitPointerLock) {
    try {
      document.exitPointerLock();
    } catch {
      // Ignore pointer lock exit errors
    }
  }
  if (document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  } else if (document.webkitExitFullscreen) {
    document.webkitExitFullscreen();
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
    exitFullscreen();
  }
}

function syncFullscreenLabel() {
  const fsBtn = document.getElementById('doom-fullscreen-btn');
  if (!fsBtn) return;
  const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  fsBtn.textContent = isFs ? '[sair tela cheia]' : '[tela cheia]';
}

installNovertPatch();

document.addEventListener('DOMContentLoaded', () => {
  const splash = document.getElementById('doom-splash');
  const startBtn = document.getElementById('doom-start-btn');
  const resetBtn = document.getElementById('doom-reset-btn');
  const fsBtn = document.getElementById('doom-fullscreen-btn');
  const fsExitBtn = document.getElementById('doom-fs-exit-btn');
  const novertCheckbox = document.getElementById('doom-novert');

  bindTouchGamepad();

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
      return;
    }
    // F10 toggles fullscreen cleanly without clashing with DOOM's ESC menu
    if (e.key === 'F10') {
      e.preventDefault();
      toggleFullscreen();
    }
  });

  if (resetBtn) resetBtn.addEventListener('click', () => launchDoom());
  if (fsBtn) fsBtn.addEventListener('click', toggleFullscreen);
  if (fsExitBtn) {
    fsExitBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      exitFullscreen();
    });
  }

  document.addEventListener('fullscreenchange', syncFullscreenLabel);
  document.addEventListener('webkitfullscreenchange', syncFullscreenLabel);
});
