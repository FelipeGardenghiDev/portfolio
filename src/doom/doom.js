/**
 * DOOM (1993) Minimalist Controller — felipegardenghi.com.br/doom
 * - Desktop: novert Y-axis mouse lock, Left+Right Shift run, F10 fullscreen exit
 * - Mobile MENU mode: pure Arrow keys (no W/S menu shortcut conflict!) + ENTER/ESC
 * - Mobile GAME mode: Dual Analog (Left = 360° WASD move/strafe, Right = smooth camera turn)
 * - Portrait: controls strictly below canvas; Landscape: fullscreen game + translucent overlay
 */

const DOOM_BUNDLE_URL = 'https://v8.js-dos.com/bundles/doom.jsdos';

// Exact GLFW / js-dos v8 keycodes verified against doom.jsdos DEFAULT.CFG
const KBD = {
  W: 87,
  A: 65,
  S: 83,
  D: 68,
  SPACE: 32,
  LEFT: 263,
  RIGHT: 262,
  UP: 265,
  DOWN: 264,
  RIGHT_SHIFT: 344,
};

let dosInstance = null;
let dosCi = null;
let novertEnabled = true;
let mouseSensitivity = 0.5;
let runLocked = false;
let touchMode = 'menu'; // 'menu' | 'game'
let cheatBusy = false;
let patchedBundleUrl = null;
let isBundlePatched = false;

// Patched DEFAULT.CFG: key_up=72 (ArrowUp) & key_down=80 (ArrowDown)
// so W/S can be remapped cleanly to ArrowUp/ArrowDown on desktop without triggering
// DOOM's "S -> Save Game" menu shortcut!
const PATCHED_DEFAULT_CFG = [
  'mouse_sensitivity\t\t5',
  'sfx_volume\t\t8',
  'music_volume\t\t8',
  'show_messages\t\t1',
  'key_right\t\t77',
  'key_left\t\t75',
  'key_up\t\t72',
  'key_down\t\t80',
  'key_strafeleft\t\t30',
  'key_straferight\t\t32',
  'key_fire\t\t29',
  'key_use\t\t57',
  'key_strafe\t\t56',
  'key_speed\t\t54',
  'use_mouse\t\t1',
  'mouseb_fire\t\t0',
  'mouseb_strafe\t\t1',
  'mouseb_forward\t\t2',
  'use_joystick\t\t0',
  'joyb_fire\t\t0',
  'joyb_strafe\t\t1',
  'joyb_use\t\t3',
  'joyb_speed\t\t2',
  'screenblocks\t\t10',
  'detaillevel\t\t0',
  'showmessages\t\t1',
  'comport\t\t1',
  'snd_channels\t\t3',
  'snd_musicdevice\t\t3',
  'snd_sfxdevice\t\t3',
  'snd_sbport\t\t544',
  'snd_sbirq\t\t7',
  'snd_sbdma\t\t1',
  'snd_mport\t\t-1',
  'usegamma\t\t0',
  'chatmacro0\t\t"no macro"',
  'chatmacro1\t\t"no macro"',
  'chatmacro2\t\t"no macro"',
  'chatmacro3\t\t"no macro"',
  'chatmacro4\t\t"no macro"',
  'chatmacro5\t\t"no macro"',
  'chatmacro6\t\t"no macro"',
  'chatmacro7\t\t"no macro"',
  'chatmacro8\t\t"no macro"',
  'chatmacro9\t\t"no macro"',
  '',
].join('\r\n');

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c ^= bytes[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Zero-dependency ZIP patcher: replaces a single file entry (DEFAULT.CFG) with an
 * uncompressed (STORE) payload and recalculates Central Directory offsets + EOCD.
 */
function replaceFileInZip(buf, targetName, newBytes) {
  const src = new Uint8Array(buf);
  const view = new DataView(buf);
  const dec = new TextDecoder('utf-8');

  // Locate End of Central Directory (0x06054b50)
  let eocdOff = -1;
  for (let i = src.length - 22; i >= Math.max(0, src.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOff = i;
      break;
    }
  }
  if (eocdOff === -1) throw new Error('Invalid ZIP EOCD');

  const entryCount = view.getUint16(eocdOff + 10, true);
  const cdOffset = view.getUint32(eocdOff + 16, true);

  const localChunks = [];
  const cdChunks = [];
  let outOffset = 0;
  let pos = cdOffset;

  for (let i = 0; i < entryCount; i++) {
    if (view.getUint32(pos, true) !== 0x02014b50) throw new Error('Invalid CD header');
    const compSize = view.getUint32(pos + 20, true);
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const oldLocalOff = view.getUint32(pos + 42, true);
    const cdSize = 46 + nameLen + extraLen + commentLen;
    const name = dec.decode(src.subarray(pos + 46, pos + 46 + nameLen));

    const lfhNameLen = view.getUint16(oldLocalOff + 26, true);
    const lfhExtraLen = view.getUint16(oldLocalOff + 28, true);
    const lfhHeaderLen = 30 + lfhNameLen + lfhExtraLen;

    const cdCopy = new Uint8Array(cdSize);
    cdCopy.set(src.subarray(pos, pos + cdSize));
    const cdView = new DataView(cdCopy.buffer);

    if (name.toUpperCase() === targetName.toUpperCase()) {
      const checksum = crc32(newBytes);
      const lfh = new Uint8Array(30 + nameLen);
      const lfhView = new DataView(lfh.buffer);
      lfhView.setUint32(0, 0x04034b50, true);
      lfhView.setUint16(4, 20, true);
      lfhView.setUint16(6, 0, true);
      lfhView.setUint16(8, 0, true); // STORE
      lfhView.setUint16(10, 0, true);
      lfhView.setUint16(12, 0, true);
      lfhView.setUint32(14, checksum, true);
      lfhView.setUint32(18, newBytes.length, true);
      lfhView.setUint32(22, newBytes.length, true);
      lfhView.setUint16(26, nameLen, true);
      lfhView.setUint16(28, 0, true);
      lfh.set(src.subarray(pos + 46, pos + 46 + nameLen), 30);

      localChunks.push(lfh, newBytes);

      cdView.setUint16(8, 0, true); // flags
      cdView.setUint16(10, 0, true); // STORE
      cdView.setUint32(16, checksum, true);
      cdView.setUint32(20, newBytes.length, true);
      cdView.setUint32(24, newBytes.length, true);
      cdView.setUint32(42, outOffset, true);

      outOffset += lfh.length + newBytes.length;
    } else {
      const rawEntry = src.subarray(oldLocalOff, oldLocalOff + lfhHeaderLen + compSize);
      localChunks.push(rawEntry);
      cdView.setUint32(42, outOffset, true);
      outOffset += rawEntry.length;
    }

    cdChunks.push(cdCopy);
    pos += cdSize;
  }

  const newCdOffset = outOffset;
  let newCdSize = 0;
  for (const c of cdChunks) newCdSize += c.length;

  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  eocdView.setUint32(0, 0x06054b50, true);
  eocdView.setUint16(4, 0, true);
  eocdView.setUint16(6, 0, true);
  eocdView.setUint16(8, entryCount, true);
  eocdView.setUint16(10, entryCount, true);
  eocdView.setUint32(12, newCdSize, true);
  eocdView.setUint32(16, newCdOffset, true);
  eocdView.setUint16(20, 0, true);

  const totalLen = newCdOffset + newCdSize + 22;
  const out = new Uint8Array(totalLen);
  let cursor = 0;
  for (const chunk of localChunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  for (const chunk of cdChunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  out.set(eocd, cursor);
  return out.buffer;
}

async function resolveDoomBundleUrl() {
  if (patchedBundleUrl) return patchedBundleUrl;
  try {
    const resp = await fetch(DOOM_BUNDLE_URL);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const buf = await resp.arrayBuffer();
    const cfgBytes = new TextEncoder().encode(PATCHED_DEFAULT_CFG);
    const patchedBuf = replaceFileInZip(buf, 'DEFAULT.CFG', cfgBytes);
    patchedBundleUrl = URL.createObjectURL(new Blob([patchedBuf], { type: 'application/octet-stream' }));
    isBundlePatched = true;
    return patchedBundleUrl;
  } catch {
    isBundlePatched = false;
    return DOOM_BUNDLE_URL;
  }
}

// Analog states
const heldMoveKeys = new Set();
let lookNormX = 0;
let lookRafId = null;
let lookDigitalKey = 0;

function isMobileOrTouch() {
  return window.matchMedia('(max-width: 820px), (hover: none) and (pointer: coarse)').matches;
}

function isLandscapeMobile() {
  return window.matchMedia('(orientation: landscape) and (max-height: 540px)').matches;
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

function sendKbd(kbdCode, pressed) {
  if (dosCi && typeof dosCi.sendKeyEvent === 'function' && kbdCode) {
    try {
      dosCi.sendKeyEvent(kbdCode, pressed);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

function sendDosKeys(pressed, kbdCodes, key, code, keyCode) {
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

function releaseAllMoveKeys() {
  for (const kbd of heldMoveKeys) {
    sendKbd(kbd, false);
  }
  heldMoveKeys.clear();
}

function stopLookLoop() {
  lookNormX = 0;
  if (lookRafId !== null) {
    cancelAnimationFrame(lookRafId);
    lookRafId = null;
  }
  if (lookDigitalKey) {
    sendKbd(lookDigitalKey, false);
    lookDigitalKey = 0;
  }
}

function setTouchMode(mode) {
  touchMode = mode === 'game' ? 'game' : 'menu';
  const pad = document.getElementById('doom-touch-pad');
  if (pad) pad.setAttribute('data-mode', touchMode);

  document.querySelectorAll('.mode-btn[data-set-mode]').forEach((b) => {
    b.classList.toggle('is-active', b.getAttribute('data-set-mode') === touchMode);
  });

  // Safety: release any held analog keys when switching modes
  releaseAllMoveKeys();
  stopLookLoop();
}

/**
 * Left Analog Stick -> 360° WASD (W/S forward/back, A/D strafe, full diagonals).
 */
function initMoveStick() {
  const stick = document.getElementById('stick-move');
  const knob = document.getElementById('stick-move-knob');
  if (!stick || !knob) return;

  let activePointer = null;

  function syncMoveFromNorm(nx, ny) {
    const dead = 0.24;
    const desired = new Set();
    const fwdKey = isBundlePatched ? KBD.UP : KBD.W;
    const backKey = isBundlePatched ? KBD.DOWN : KBD.S;
    if (ny < -dead) desired.add(fwdKey);
    if (ny > dead) desired.add(backKey);
    if (nx < -dead) desired.add(KBD.A);
    if (nx > dead) desired.add(KBD.D);

    for (const k of heldMoveKeys) {
      if (!desired.has(k)) {
        sendKbd(k, false);
        heldMoveKeys.delete(k);
      }
    }
    for (const k of desired) {
      if (!heldMoveKeys.has(k)) {
        sendKbd(k, true);
        heldMoveKeys.add(k);
      }
    }
  }

  function updateFromPointer(e) {
    const rect = stick.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;

    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    knob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    syncMoveFromNorm(dx / maxR, dy / maxR);
  }

  function reset() {
    activePointer = null;
    stick.classList.remove('is-active');
    knob.style.transform = 'translate3d(0, 0, 0)';
    releaseAllMoveKeys();
  }

  stick.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (activePointer !== null) return;
    activePointer = e.pointerId;
    stick.classList.add('is-active');
    try {
      stick.setPointerCapture(e.pointerId);
    } catch {}
    updateFromPointer(e);
  });

  stick.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activePointer) return;
    e.preventDefault();
    updateFromPointer(e);
  });

  const onEnd = (e) => {
    if (e.pointerId !== activePointer) return;
    e.preventDefault();
    reset();
  };

  stick.addEventListener('pointerup', onEnd);
  stick.addEventListener('pointercancel', onEnd);
  stick.addEventListener('lostpointercapture', onEnd);
  stick.addEventListener('contextmenu', (e) => e.preventDefault());
}

/**
 * Right Analog Stick -> Smooth proportional camera turn (horizontal only, dy=0).
 * Uses ci.sendMouseRelativeMotion(dx, 0) when available, falling back to ArrowLeft/Right.
 */
function initLookStick() {
  const stick = document.getElementById('stick-look');
  const knob = document.getElementById('stick-look-knob');
  if (!stick || !knob) return;

  let activePointer = null;

  function tickLook() {
    if (activePointer === null) {
      lookRafId = null;
      return;
    }

    const absX = Math.abs(lookNormX);
    if (absX > 0.14) {
      if (dosCi && typeof dosCi.sendMouseRelativeMotion === 'function') {
        // Non-linear response curve: fine precision near center, fast turn at edge
        const shaped = Math.sign(lookNormX) * Math.pow(absX, 1.35);
        const dx = Math.round(shaped * 18);
        if (dx !== 0) {
          try {
            dosCi.sendMouseRelativeMotion(dx, 0);
          } catch {}
        }
      } else {
        const want = lookNormX < 0 ? KBD.LEFT : KBD.RIGHT;
        if (lookDigitalKey !== want) {
          if (lookDigitalKey) sendKbd(lookDigitalKey, false);
          lookDigitalKey = want;
          sendKbd(lookDigitalKey, true);
        }
      }
    } else if (lookDigitalKey) {
      sendKbd(lookDigitalKey, false);
      lookDigitalKey = 0;
    }

    lookRafId = requestAnimationFrame(tickLook);
  }

  function updateFromPointer(e) {
    const rect = stick.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const maxR = rect.width * 0.36;

    let dx = e.clientX - cx;
    if (Math.abs(dx) > maxR) {
      dx = Math.sign(dx) * maxR;
    }
    // Constrain visual knob horizontally since DOOM (1993) only rotates horizontally
    knob.style.transform = `translate3d(${dx.toFixed(1)}px, 0, 0)`;
    lookNormX = dx / maxR;
  }

  function reset() {
    activePointer = null;
    stick.classList.remove('is-active');
    knob.style.transform = 'translate3d(0, 0, 0)';
    stopLookLoop();
  }

  stick.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (activePointer !== null) return;
    activePointer = e.pointerId;
    stick.classList.add('is-active');
    try {
      stick.setPointerCapture(e.pointerId);
    } catch {}
    updateFromPointer(e);
    if (lookRafId === null) {
      lookRafId = requestAnimationFrame(tickLook);
    }
  });

  stick.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activePointer) return;
    e.preventDefault();
    updateFromPointer(e);
  });

  const onEnd = (e) => {
    if (e.pointerId !== activePointer) return;
    e.preventDefault();
    reset();
  };

  stick.addEventListener('pointerup', onEnd);
  stick.addEventListener('pointercancel', onEnd);
  stick.addEventListener('lostpointercapture', onEnd);
  stick.addEventListener('contextmenu', (e) => e.preventDefault());
}

function bindTouchControls() {
  const pad = document.getElementById('doom-touch-pad');
  if (!pad) return;

  initMoveStick();
  initLookStick();

  // Mode switch buttons ([MENU] / [JOGO] / [USAR ANALÓGICOS >])
  pad.querySelectorAll('[data-set-mode]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      setTouchMode(btn.getAttribute('data-set-mode'));
    });
  });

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
    const isEscBtn = btn.id === 'doom-touch-esc';
    const activePointers = new Set();

    const press = (e) => {
      e.preventDefault();
      if (e.pointerId !== undefined) {
        activePointers.add(e.pointerId);
        try {
          btn.setPointerCapture(e.pointerId);
        } catch {}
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
        // Pressing ESC while in Game mode automatically switches controls to Menu Arrows
        if (isEscBtn && touchMode === 'game') {
          setTouchMode('menu');
        }
      }
    };

    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  // Always-Run toggle button (Right Shift = KBD 344)
  const runBtn = document.getElementById('doom-touch-run');
  if (runBtn) {
    runBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      runLocked = !runLocked;
      runBtn.classList.toggle('is-active', runLocked);
      runBtn.setAttribute('aria-pressed', String(runLocked));
      runBtn.textContent = runLocked ? 'CORRER:ON' : 'CORRER';
      sendDosKeys(runLocked, [KBD.RIGHT_SHIFT], 'Shift', 'ShiftRight', 16);
    });
    runBtn.addEventListener('contextmenu', (e) => e.preventDefault());
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function charToKbd(ch) {
  const up = ch.toUpperCase();
  const code = up.charCodeAt(0);
  // A-Z (65..90) and 0-9 (48..57) match js-dos v8 KBD_* codes identically
  if ((code >= 65 && code <= 90) || (code >= 48 && code <= 57)) {
    return code;
  }
  return 0;
}

async function injectCheatCode(rawCode, statusEl) {
  const clean = (rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!clean) return false;
  if (!dosCi) {
    if (statusEl) statusEl.textContent = 'Inicie o DOOM antes de enviar cheats.';
    return false;
  }
  if (cheatBusy) return false;

  cheatBusy = true;
  if (statusEl) statusEl.textContent = `Enviando ${clean}...`;

  try {
    // Release any movement keys briefly so the cheat buffer receives pure characters
    releaseAllMoveKeys();
    for (const ch of clean) {
      const kbd = charToKbd(ch);
      if (!kbd) continue;
      sendKbd(kbd, true);
      await sleep(35);
      sendKbd(kbd, false);
      await sleep(35);
    }
    if (statusEl) statusEl.textContent = `Código ${clean} enviado ao DOOM.`;
    return true;
  } finally {
    cheatBusy = false;
  }
}

function bindCheatsPanel() {
  const modal = document.getElementById('doom-cheats-modal');
  const openDesktopBtn = document.getElementById('doom-cheats-btn');
  const openTouchBtn = document.getElementById('doom-touch-cheats');
  const closeBtn = document.getElementById('doom-cheats-close');
  const form = document.getElementById('doom-cheat-form');
  const input = document.getElementById('doom-cheat-input');
  const statusEl = document.getElementById('doom-cheat-status');
  if (!modal) return;

  const openPanel = () => {
    if (document.pointerLockElement && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch {}
    }
    modal.hidden = false;
  };

  const closePanel = () => {
    modal.hidden = true;
  };

  if (openDesktopBtn) openDesktopBtn.addEventListener('click', openPanel);
  if (openTouchBtn) openTouchBtn.addEventListener('click', openPanel);
  if (closeBtn) closeBtn.addEventListener('click', closePanel);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closePanel();
  });

  modal.querySelectorAll('.cheat-btn[data-cheat]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const code = btn.getAttribute('data-cheat');
      const isToggle = btn.getAttribute('data-toggle') === 'true';
      const ok = await injectCheatCode(code, statusEl);
      if (ok && isToggle) {
        btn.classList.toggle('is-active');
      } else if (ok) {
        btn.classList.add('is-active');
        setTimeout(() => btn.classList.remove('is-active'), 450);
      }
    });
  });

  if (form && input) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = input.value;
      const ok = await injectCheatCode(val, statusEl);
      if (ok) {
        input.value = '';
        input.blur();
      }
    });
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
  const cheatsBtn = document.getElementById('doom-cheats-btn');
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
      } catch {}
      dosInstance = null;
      dosCi = null;
    }
    host.innerHTML = '';

    const [DosFn, bundleUrl] = await Promise.all([waitForJsDos(), resolveDoomBundleUrl()]);
    if (splash) splash.hidden = true;

    // Start in Menu mode on mobile so user navigates New Game -> Episode -> Skill cleanly
    setTouchMode('menu');

    dosInstance = DosFn(host, {
      url: bundleUrl,
      autoStart: true,
      theme: 'dark',
      noCloud: true,
      noNetworking: true,
      softFullscreen: false,
      kiosk: true,
      onEvent: (event, ci) => {
        if (event === 'ci-ready' && ci) {
          dosCi = ci;
          if (isMobileOrTouch() && dosInstance && typeof dosInstance.setMouseCapture === 'function') {
            dosInstance.setMouseCapture(false);
          }
          if (dosInstance && typeof dosInstance.setMouseSensitivity === 'function') {
            dosInstance.setMouseSensitivity(mouseSensitivity);
          }
          if (runLocked) {
            sendDosKeys(true, [KBD.RIGHT_SHIFT], 'Shift', 'ShiftRight', 16);
          }
        }
      },
    });

    if (isMobileOrTouch() && dosInstance && typeof dosInstance.setMouseCapture === 'function') {
      dosInstance.setMouseCapture(false);
    }
    if (dosInstance && typeof dosInstance.setMouseSensitivity === 'function') {
      dosInstance.setMouseSensitivity(mouseSensitivity);
    }

    if (resetBtn) resetBtn.disabled = false;
    if (cheatsBtn) cheatsBtn.disabled = false;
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
    } catch {}
  }
  if (document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  } else if (document.webkitExitFullscreen) {
    document.webkitExitFullscreen();
  }
}

function toggleFullscreen() {
  const targetEl =
    isMobileOrTouch() || isLandscapeMobile()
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
  const sensInput = document.getElementById('doom-sens');
  const sensVal = document.getElementById('doom-sens-val');

  bindTouchControls();
  bindCheatsPanel();

  if (sensInput) {
    try {
      const saved = parseFloat(localStorage.getItem('doom-mouse-sens'));
      if (!Number.isNaN(saved) && saved >= 0.1 && saved <= 1.5) {
        mouseSensitivity = saved;
        sensInput.value = String(saved);
      }
    } catch {}
    if (sensVal) sensVal.textContent = mouseSensitivity.toFixed(2);

    sensInput.addEventListener('input', () => {
      const val = parseFloat(sensInput.value);
      if (Number.isNaN(val)) return;
      mouseSensitivity = val;
      if (sensVal) sensVal.textContent = val.toFixed(2);
      try {
        localStorage.setItem('doom-mouse-sens', String(val));
      } catch {}
      if (dosInstance && typeof dosInstance.setMouseSensitivity === 'function') {
        dosInstance.setMouseSensitivity(val);
      }
    });
  }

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

  // Capture-phase desktop key remaps (before js-dos receives them):
  // - E -> Use/Open (Space = KBD 32)
  // - W/S -> ArrowUp/ArrowDown when bundle is patched (fixes S jumping to "Save Game" in DOOM menu!)
  // - Left Shift -> Right Shift (KBD 344) so either Shift runs
  window.addEventListener(
    'keydown',
    (e) => {
      const cheatsModal = document.getElementById('doom-cheats-modal');
      if (cheatsModal && !cheatsModal.hidden) {
        if (e.key === 'Escape') {
          e.preventDefault();
          cheatsModal.hidden = true;
        }
        return;
      }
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

      if (!dosCi || isMobileOrTouch()) return;

      if (e.code === 'KeyE') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) sendKbd(KBD.SPACE, true);
        return;
      }
      if (isBundlePatched && e.code === 'KeyW') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) sendKbd(KBD.UP, true);
        return;
      }
      if (isBundlePatched && e.code === 'KeyS') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) sendKbd(KBD.DOWN, true);
        return;
      }
      if (e.code === 'ShiftLeft') {
        if (!e.repeat) sendKbd(KBD.RIGHT_SHIFT, true);
      }
    },
    true
  );

  window.addEventListener(
    'keyup',
    (e) => {
      const cheatsModal = document.getElementById('doom-cheats-modal');
      if (cheatsModal && !cheatsModal.hidden) return;
      if (!dosCi || isMobileOrTouch()) return;

      if (e.code === 'KeyE') {
        e.preventDefault();
        e.stopImmediatePropagation();
        sendKbd(KBD.SPACE, false);
        return;
      }
      if (isBundlePatched && e.code === 'KeyW') {
        e.preventDefault();
        e.stopImmediatePropagation();
        sendKbd(KBD.UP, false);
        return;
      }
      if (isBundlePatched && e.code === 'KeyS') {
        e.preventDefault();
        e.stopImmediatePropagation();
        sendKbd(KBD.DOWN, false);
        return;
      }
      if (e.code === 'ShiftLeft' && !runLocked) {
        sendKbd(KBD.RIGHT_SHIFT, false);
      }
    },
    true
  );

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
