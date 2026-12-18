/**
 * DOOM (1993) Minimalist Controller — felipegardenghi.com.br/doom
 * - Classic "novert" patch (locks mouse Y-axis so moving mouse forward/back does not walk)
 * - Disables js-dos v8 native touch overlay / joystick ("F" button) completely
 * - Native CommandInterface (ci.sendKeyEvent) multi-touch gamepad below screen (1-7 + D-Pad + Actions)
 * - Portrait mobile fullscreen keeps controls cleanly below the game screen (zero overlay on canvas)
 * - Desktop fullscreen with F10 shortcut + dedicated exit button
 */

const DOOM_BUNDLE_URL = 'https://v8.js-dos.com/bundles/doom.jsdos';
const KBD_RIGHT_SHIFT = 344; // key_speed=54 (Right Shift) in doom.jsdos DEFAULT.CFG

let dosInstance = null;
let dosCi = null;
let novertEnabled = true;
let runLocked = false;

function isMobileOrTouch() {
  return window.matchMedia('(max-width: 820px), (hover: none) and (pointer: coarse)').matches;
}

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

function sendDosKeys(pressed, kbdCodes, key, code, keyCode) {
  // Primary path: direct CommandInterface into DOSBox WebAssembly (supports multi-key combos like W + ArrowUp)
  if (dosCi && typeof dosCi.sendKeyEvent === 'function' && kbdCodes.length > 0) {
    try {
      for (const kbd of kbdCodes) {
        dosCi.sendKeyEvent(kbd, pressed);
      }
      return;
    } catch {
      // Fall through to DOM KeyboardEvent
    }
  }

  // Fallback path: synthetic KeyboardEvent
  const target = getDosCanvas() || window;
  const ev = new KeyboardEvent(pressed ? 'keydown' : 'keyup', {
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

  const weaponButtons = pad.querySelectorAll('.tbtn-num');
  const buttons = pad.querySelectorAll('button[data-kbd]');

  buttons.forEach((btn) => {
    const kbdCodes = (btn.getAttribute('data-kbd') || '')
      .split(',')
      .map((n) => Number(n.trim()))
      .filter((n) => n > 0);
    const key = btn.getAttribute('data-key');
    const code = btn.getAttribute('data-code');
    const kc = Number(btn.getAttribute('data-kc')) || 0;
    const isWeapon = btn.classList.contains('tbtn-num');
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
      if (isWeapon) {
        weaponButtons.forEach((wb) => wb.classList.remove('is-selected'));
        btn.classList.add('is-selected');
      }
      if (!btn.classList.contains('is-pressed')) {
        btn.classList.add('is-pressed');
        sendDosKeys(true, kbdCodes, key, code, kc);
      }
    };

    const release = (e) => {
      e.preventDefault();
      if (e.pointerId !== undefined) {
        activePointers.delete(e.pointerId);
      }
      if (activePointers.size === 0 && btn.classList.contains('is-pressed')) {
        btn.classList.remove('is-pressed');
        sendDosKeys(false, kbdCodes, key, code, kc);
      }
    };

    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  // Always-Run toggle button (holds/releases Right Shift = KBD 344)
  const runBtn = document.getElementById('doom-touch-run');
  if (runBtn) {
    runBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      runLocked = !runLocked;
      runBtn.classList.toggle('is-active', runLocked);
      runBtn.setAttribute('aria-pressed', String(runLocked));
      runBtn.textContent = runLocked ? 'CORRER:ON' : 'CORRER';
      sendDosKeys(runLocked, [KBD_RIGHT_SHIFT], 'Shift', 'ShiftRight', 16);
    });
    runBtn.addEventListener('contextmenu', (e) => e.preventDefault());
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
      dosCi = null;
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
      softFullscreen: false,
      kiosk: true,
      onEvent: (event, ci) => {
        if (event === 'ci-ready' && ci) {
          dosCi = ci;
          if (runLocked) {
            sendDosKeys(true, [KBD_RIGHT_SHIFT], 'Shift', 'ShiftRight', 16);
          }
        }
      },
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
  // On mobile/touch, fullscreen the stage (screen + controls below) so zero buttons cover the game
  const targetEl = isMobileOrTouch()
    ? document.getElementById('doom-stage')
    : document.getElementById('doom-viewport');
  if (!targetEl) return;

  const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
  if (!fsEl) {
    if (targetEl.requestFullscreen) {
      targetEl.requestFullscreen().catch(() => {});
    } else if (targetEl.webkitRequestFullscreen) {
      targetEl.webkitRequestFullscreen();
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
  const stageFsExitBtn = document.getElementById('doom-stage-fs-exit');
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
    if (e.key === 'F10') {
      e.preventDefault();
      toggleFullscreen();
      return;
    }
    // Mirror Left Shift -> Right Shift (key_speed=54) so either Shift runs on desktop
    if (e.code === 'ShiftLeft' && dosCi) {
      sendDosKeys(true, [KBD_RIGHT_SHIFT], 'Shift', 'ShiftRight', 16);
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ShiftLeft' && dosCi && !runLocked) {
      sendDosKeys(false, [KBD_RIGHT_SHIFT], 'Shift', 'ShiftRight', 16);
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
  if (stageFsExitBtn) {
    stageFsExitBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      exitFullscreen();
    });
  }

  document.addEventListener('fullscreenchange', syncFullscreenLabel);
  document.addEventListener('webkitfullscreenchange', syncFullscreenLabel);
});
