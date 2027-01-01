/* СТЁРТЫЙ — Акт I: state.js (idempotent flags, localStorage, e.code input, blur lock) */
(function(global) {
  'use strict';

  var STORAGE_ACT = 'sterty_act_sel_v1';
  var STORAGE_GAMMA = 'sterty_gamma_v1';
  var STORAGE_FLAGS = 'sterty_act1_flags_v9';

  function safeGetStore(k, fb) {
    try { return global.localStorage ? (global.localStorage.getItem(k) || fb) : fb; }
    catch (e) { return fb; }
  }
  function safeSetStore(k, v) {
    try { if (global.localStorage) global.localStorage.setItem(k, String(v)); }
    catch (e) {}
  }

  function createDefaultFlags() {
    return {
      kioskVisited: false,
      boardRead: false,
      phoneUsed: false,
      loopShifted: false,
      radioCaught: false,
      kettleInspected: false,
      apt14ReceiptRead: false,
      apt14ChalkRevealed: false,
      noiseLevel: 0.0,
      screamCount: 0,
      lastScreamAt: -40
    };
  }

  function createDefaultState() {
    return {
      phase: 'street',
      ended: false,
      floor: 'lobby', // 'lobby' | 'apt14'
      frames: 3,
      maxFrames: 3,
      doorOpen: false,
      doorTarget: 0.0,
      doorAnim: 0.0,
      insideLobby: false,
      intercomDone: false,
      noteRead: false,
      clueRevealed: false,
      panelSolved: false,
      panelSwitches: [false, false, false],
      switchesSolution: [true, false, true], // I↑ · II↓ · III↑
      elevFloors: [14, 12, 9, 7, 5, 3, 2, 1],
      elevStep: 0,
      elevTimer: 0,
      elevDoorAnim: 0,
      elevDoorTarget: 0,
      elevState: 'powered_off', // powered_off | descending | open_lobby | riding_up | open_apt14 | riding_down
      elevRideTimer: 0,
      apt14DoorOpen: false,
      apt14DoorTarget: 0,
      apt14DoorAnim: 0,
      eraserStun: 0,
      eraserAggro: 0,
      eraserZ: 2.15,
      eraserX: 2.38,
      stamina: 1.0,
      crouching: false,
      hidden: false,
      flashlightOn: false,
      flashlightBattery: 1.0,
      blackoutTimer: 0,
      doubleExpTimer: 0,
      strobeTimer: 0,
      contactCooldown: 0,
      prologue: false,
      prologueT: 0,
      modal: 'menu',
      gamma: parseFloat(safeGetStore(STORAGE_GAMMA, '1.18')) || 1.18,
      act: safeGetStore(STORAGE_ACT, 'act1'),
      flags: createDefaultFlags()
    };
  }

  var state = createDefaultState();
  var player = { x: 0.0, y: 1.62, z: -18.5, yaw: 0.0, pitch: 0.0, vx: 0.0, vz: 0.0, bob: 0.0, radius: 0.35 };
  var keys = {};
  var joyVec = { x: 0, y: 0 };
  var touchFlags = { run: false, crouch: false };

  function resetInputs() {
    var k;
    for (k in keys) { if (Object.prototype.hasOwnProperty.call(keys, k)) keys[k] = false; }
    joyVec.x = 0; joyVec.y = 0;
    touchFlags.run = false; touchFlags.crouch = false;
    var knob = document.getElementById('joyKnob');
    if (knob) { knob.style.left = '50%'; knob.style.top = '50%'; }
  }

  function isKeyDown(code) {
    if (document.hasFocus && !document.hasFocus()) return false;
    return !!keys[code];
  }

  function getMoveInput() {
    if (document.hasFocus && !document.hasFocus()) {
      return { x: 0, z: 0, run: false, crouch: state.crouching };
    }
    var ix = joyVec.x;
    var iz = joyVec.y;
    if (keys['KeyW'] || keys['ArrowUp']) iz += 1;
    if (keys['KeyS'] || keys['ArrowDown']) iz -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) ix += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
    var len = Math.sqrt(ix * ix + iz * iz);
    if (len > 1) { ix /= len; iz /= len; }
    var run = !!(keys['ShiftLeft'] || keys['ShiftRight'] || touchFlags.run);
    var crouch = !!(keys['KeyQ'] || touchFlags.crouch || state.crouching);
    return { x: ix, z: iz, run: run, crouch: crouch };
  }

  function persistFlags() {
    try {
      safeSetStore(STORAGE_FLAGS, JSON.stringify({
        kioskVisited: !!state.flags.kioskVisited,
        boardRead: !!state.flags.boardRead,
        phoneUsed: !!state.flags.phoneUsed,
        loopShifted: !!state.flags.loopShifted,
        radioCaught: !!state.flags.radioCaught,
        kettleInspected: !!state.flags.kettleInspected,
        apt14ReceiptRead: !!state.flags.apt14ReceiptRead,
        apt14ChalkRevealed: !!state.flags.apt14ChalkRevealed,
        act: state.act
      }));
    } catch (e) {}
  }

  function restoreFlags() {
    try {
      var raw = safeGetStore(STORAGE_FLAGS, '');
      if (!raw) return;
      var saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') {
        state.flags.kioskVisited = !!saved.kioskVisited;
        state.flags.boardRead = !!saved.boardRead;
        state.flags.phoneUsed = !!saved.phoneUsed;
        state.flags.loopShifted = !!saved.loopShifted;
        state.flags.radioCaught = !!saved.radioCaught;
        state.flags.kettleInspected = !!saved.kettleInspected;
        state.flags.apt14ReceiptRead = !!saved.apt14ReceiptRead;
        state.flags.apt14ChalkRevealed = !!saved.apt14ChalkRevealed;
      }
    } catch (e) {}
  }

  function resetAll() {
    var keepGamma = state.gamma;
    var keepAct = state.act;
    var fresh = createDefaultState();
    Object.keys(fresh).forEach(function(k) { state[k] = fresh[k]; });
    state.gamma = keepGamma;
    state.act = keepAct;
    player.x = 0.0; player.y = 1.62; player.z = -18.5;
    player.yaw = 0.0; player.pitch = 0.0; player.vx = 0.0; player.vz = 0.0; player.bob = 0.0;
    resetInputs();
  }

  global.STERTY_STATE = {
    state: state,
    player: player,
    keys: keys,
    joyVec: joyVec,
    touchFlags: touchFlags,
    safeGetStore: safeGetStore,
    safeSetStore: safeSetStore,
    resetInputs: resetInputs,
    isKeyDown: isKeyDown,
    getMoveInput: getMoveInput,
    persistFlags: persistFlags,
    restoreFlags: restoreFlags,
    resetAll: resetAll,
    STORAGE_ACT: STORAGE_ACT,
    STORAGE_GAMMA: STORAGE_GAMMA
  };
})(window);
