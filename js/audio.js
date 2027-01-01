/* СТЁРТЫЙ — Акт I: audio.js (procedural 70/20/10 Web Audio + assets/audio/ hooks)
 * Separate from frozen STERTY_VS58_1 donor src/audio.js.
 */
(function(global) {
  'use strict';

  var actx = null;
  var masterGain = null;
  var rainFilter = null;
  var rainGain = null;
  var droneOsc = null;
  var droneGain = null;
  var muted = false;
  var audioReady = false;
  var buffers = {};
  var _humStarted = false;

  var AUDIO_FILES = {
    step_c1: 'assets/audio/step_c1.mp3',
    step_c2: 'assets/audio/step_c2.mp3',
    step_s1: 'assets/audio/step_s1.mp3',
    step_s2: 'assets/audio/step_s2.mp3',
    wind: 'assets/audio/wind.mp3',
    static: 'assets/audio/static.mp3',
    sfx_hum: 'assets/audio/sfx_hum.ogg',
    sfx_drip: 'assets/audio/sfx_drip.ogg',
    sfx_clunk: 'assets/audio/sfx_clunk.ogg'
  };

  function safeResume() {
    try {
      if (actx && actx.state === 'suspended' && actx.resume) {
        var p = actx.resume();
        if (p && p.catch) p.catch(function() {});
      }
    } catch (e) {}
  }

  function loadFileBuffer(key, url) {
    if (!actx || buffers[key]) return;
    buffers[key] = 'loading';
    fetch(url)
      .then(function(r) { return r.ok ? r.arrayBuffer() : null; })
      .then(function(ab) {
        if (!ab || !actx) { buffers[key] = null; return; }
        var p = actx.decodeAudioData(ab.slice(0), function(buf) {
          buffers[key] = buf;
          if (key === 'wind') startWindLoop(buf);
        }, function() { buffers[key] = null; });
        if (p && p.catch) p.catch(function() { buffers[key] = null; });
      })
      .catch(function() { buffers[key] = null; });
  }

  function unlock() {
    if (audioReady) { safeResume(); return; }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return;
    try {
      actx = new AC();
      masterGain = actx.createGain();
      masterGain.gain.value = muted ? 0 : 0.85;
      masterGain.connect(actx.destination);

      // 20% low pressure underscore (44 Hz analog drone)
      droneOsc = actx.createOscillator();
      droneOsc.type = 'triangle';
      droneOsc.frequency.value = 44;
      droneGain = actx.createGain();
      droneGain.gain.value = 0.025;
      var dlp = actx.createBiquadFilter();
      dlp.type = 'lowpass';
      dlp.frequency.value = 180;
      droneOsc.connect(dlp);
      dlp.connect(droneGain);
      droneGain.connect(masterGain);
      droneOsc.start();

      audioReady = true;
      Object.keys(AUDIO_FILES).forEach(function(k) {
        loadFileBuffer(k, AUDIO_FILES[k]);
      });
    } catch (e) {}
  }

  function startWindLoop(buf) {
    if (!actx || !buf || buf === 'loading') return;
    try {
      var src = actx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      rainFilter = actx.createBiquadFilter();
      rainFilter.type = 'lowpass';
      rainFilter.frequency.value = 1800;
      rainGain = actx.createGain();
      rainGain.gain.value = 0.24;
      src.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(masterGain);
      src.start(0);
    } catch (e) {}
  }

  function playBuf(key, gainVal, panVal, rate, loop) {
    if (!audioReady || muted || !buffers[key] || buffers[key] === 'loading') return null;
    try {
      var src = actx.createBufferSource();
      src.buffer = buffers[key];
      src.loop = !!loop;
      src.playbackRate.value = rate || 1.0;
      var g = actx.createGain();
      g.gain.value = gainVal || 0.25;
      src.connect(g);
      if (actx.createStereoPanner && panVal) {
        var pn = actx.createStereoPanner();
        pn.pan.value = Math.max(-1, Math.min(1, panVal));
        g.connect(pn);
        pn.connect(masterGain);
      } else {
        g.connect(masterGain);
      }
      src.start(0);
      return src;
    } catch (e) { return null; }
  }

  function playTone(type, f1, f2, dur, gainVal) {
    if (!audioReady || muted || !actx) return;
    try {
      var now = actx.currentTime;
      var osc = actx.createOscillator();
      var g = actx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(f1, now);
      if (f2 && f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(18, f2), now + dur);
      g.gain.setValueAtTime(gainVal || 0.08, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + dur);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    } catch (e) {}
  }

  function playStep(inside, speedFactor) {
    var set = inside ? ['step_c1', 'step_c2'] : ['step_s1', 'step_s2'];
    var k = set[Math.floor(Math.random() * set.length)];
    var rate = 0.92 + Math.random() * 0.16 + (speedFactor || 0) * 0.08;
    var vol = inside ? 0.18 : 0.14;
    if (!playBuf(k, vol, (Math.random() - 0.5) * 0.18, rate, false)) {
      playTone('triangle', inside ? 95 : 120, 48, 0.07, 0.05);
    }
  }

  function playIntercomRing() { playTone('square', 640, 500, 0.28, 0.06); }
  function playElevCreak(p) { playTone('sawtooth', p || 86, (p || 86) * 0.6, 0.42, 0.08); }
  function playShutter(heavy) {
    playTone(heavy ? 'sawtooth' : 'triangle', heavy ? 185 : 220, 36, heavy ? 0.16 : 0.11, heavy ? 0.22 : 0.14);
    playBuf('static', heavy ? 0.24 : 0.14, 0, heavy ? 0.9 : 1.15, false);
  }
  function playShortCircuit() {
    playTone('sawtooth', 140, 42, 0.35, 0.22);
    playBuf('static', 0.28, 0.3, 1.2, false);
  }
  function playDoorCreak(open) {
    playTone('sawtooth', open ? 115 : 95, open ? 62 : 48, 0.36, 0.07);
    playBuf('sfx_clunk', 0.18, 0, open ? 0.92 : 0.78, false);
  }
  function playClunk() { playBuf('sfx_clunk', 0.34, 0, 1.0, false); }
  function playRewind() { playTone('sawtooth', 140, 980, 0.55, 0.09); }
  function playUiClick(freq) { playTone('triangle', freq || 320, (freq || 320) * 0.72, 0.06, 0.05); }

  // UVB-76 "Buzzer" beat (4625 kHz style procedural pulse)
  function playUvbBuzzer() {
    if (!audioReady || muted || !actx) return;
    playTone('sawtooth', 112, 108, 0.42, 0.05);
    setTimeout(function() { playTone('sawtooth', 112, 108, 0.42, 0.04); }, 820);
    setTimeout(function() { playBuf('static', 0.09, 0.15, 0.85, false); }, 1400);
  }

  // Rare muffled distant cry (70/20/10 restrained horror accent)
  function playDistantCry() {
    if (!audioReady || muted || !actx) return;
    try {
      var now = actx.currentTime;
      var osc = actx.createOscillator();
      var bp = actx.createBiquadFilter();
      var g = actx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(610, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.9);
      bp.type = 'bandpass';
      bp.frequency.value = 540;
      bp.Q.value = 2.6;
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(0.022, now + 0.22);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 1.05);
      osc.connect(bp); bp.connect(g); g.connect(masterGain);
      osc.start(now); osc.stop(now + 1.12);
    } catch (e) {}
  }

  function setInsideMix(inside) {
    if (rainFilter && actx) {
      rainFilter.frequency.setTargetAtTime(inside ? 460 : 1800, actx.currentTime, 0.25);
    }
    if (rainGain && actx) {
      rainGain.gain.setTargetAtTime(inside ? 0.07 : 0.24, actx.currentTime, 0.25);
    }
    if (inside && !_humStarted && buffers.sfx_hum && buffers.sfx_hum !== 'loading') {
      _humStarted = true;
      playBuf('sfx_hum', 0.08, 0, 1.0, true);
    }
  }

  function setMuted(val) {
    muted = !!val;
    if (masterGain && actx) masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, actx.currentTime, 0.05);
    return muted;
  }

  function toggleMute() {
    unlock();
    return setMuted(!muted);
  }

  function isMuted() { return muted; }

  global.STERTY_AUDIO = {
    unlock: unlock,
    safeResume: safeResume,
    playStep: playStep,
    playIntercomRing: playIntercomRing,
    playElevCreak: playElevCreak,
    playShutter: playShutter,
    playShortCircuit: playShortCircuit,
    playDoorCreak: playDoorCreak,
    playClunk: playClunk,
    playRewind: playRewind,
    playUiClick: playUiClick,
    playUvbBuzzer: playUvbBuzzer,
    playDistantCry: playDistantCry,
    playBuf: playBuf,
    setInsideMix: setInsideMix,
    setMuted: setMuted,
    toggleMute: toggleMute,
    isMuted: isMuted
  };
})(window);
