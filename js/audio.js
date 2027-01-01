/* СТЁРТЫЙ — Акт I: audio.js (rich procedural 70/20/10 Web Audio + assets/audio/ hooks)
 * Surface-matched footsteps (asphalt, tile, metal, wood), mechanical breaker clunk,
 * sliding elevator door rumble/ding, filtered rain ambience, P.T. silence drop beat.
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
  var _silenceDrop = false;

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

  // Procedural pink-ish noise buffer for rich rain & mechanical textures
  function makeNoiseBuffer(sec) {
    var len = Math.floor(actx.sampleRate * sec);
    var buf = actx.createBuffer(1, len, actx.sampleRate);
    var d = buf.getChannelData(0);
    var b0 = 0, b1 = 0, b2 = 0;
    for (var i = 0; i < len; i++) {
      var white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      d[i] = (b0 + b1 + b2 + white * 0.18) * 0.55;
    }
    return buf;
  }

  function startProcRain() {
    try {
      var src = actx.createBufferSource();
      src.buffer = makeNoiseBuffer(3.0);
      src.loop = true;
      rainFilter = actx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 1350;
      rainFilter.Q.value = 0.55;
      rainGain = actx.createGain();
      rainGain.gain.value = 0.11;
      src.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(masterGain);
      src.start(0);
    } catch (e) {}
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
      droneGain.gain.value = 0.024;
      var dlp = actx.createBiquadFilter();
      dlp.type = 'lowpass';
      dlp.frequency.value = 160;
      droneOsc.connect(dlp);
      dlp.connect(droneGain);
      droneGain.connect(masterGain);
      droneOsc.start();

      startProcRain();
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
      var wf = actx.createBiquadFilter();
      wf.type = 'lowpass';
      wf.frequency.value = 920;
      var wg = actx.createGain();
      wg.gain.value = 0.12;
      src.connect(wf);
      wf.connect(wg);
      wg.connect(masterGain);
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

  function playFilteredBurst(freq, q, dur, gainVal) {
    if (!audioReady || muted || !actx) return;
    try {
      var now = actx.currentTime;
      var src = actx.createBufferSource();
      src.buffer = makeNoiseBuffer(dur + 0.05);
      var bp = actx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(freq, now);
      bp.Q.value = q;
      var g = actx.createGain();
      g.gain.setValueAtTime(gainVal, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + dur);
      src.connect(bp); bp.connect(g); g.connect(masterGain);
      src.start(now); src.stop(now + dur + 0.02);
    } catch (e) {}
  }

  // Surface-matched footsteps: 'asphalt' | 'tile' | 'metal' | 'wood'
  function playStepSurface(surface, speedFactor) {
    if (!audioReady || muted || !actx) return;
    var rate = 0.92 + Math.random() * 0.16 + (speedFactor || 0) * 0.08;
    var pan = (Math.random() - 0.5) * 0.16;
    if (surface === 'metal') {
      playTone('triangle', 120 + Math.random() * 25, 42, 0.11, 0.08);
      playFilteredBurst(620, 4.0, 0.09, 0.12);
      return;
    }
    if (surface === 'wood') {
      playTone('sine', 105 + Math.random() * 18, 46, 0.09, 0.065);
      playFilteredBurst(290, 2.2, 0.08, 0.08);
      return;
    }
    if (surface === 'tile') {
      var kt = Math.random() < 0.5 ? 'step_c1' : 'step_c2';
      if (!playBuf(kt, 0.17, pan, rate, false)) {
        playTone('triangle', 110, 52, 0.07, 0.055);
        playFilteredBurst(980, 1.8, 0.06, 0.07);
      }
      return;
    }
    // damp asphalt outside
    var ka = Math.random() < 0.5 ? 'step_s1' : 'step_s2';
    if (!playBuf(ka, 0.14, pan, rate, false)) {
      playFilteredBurst(520, 1.2, 0.08, 0.09);
    }
  }

  function playStep(inside, speedFactor) {
    playStepSurface(inside ? 'tile' : 'asphalt', speedFactor);
  }

  function playIntercomRing() {
    playTone('triangle', 520, 480, 0.22, 0.05);
    setTimeout(function() { playTone('triangle', 520, 480, 0.22, 0.045); }, 320);
  }

  // Heavy mechanical breaker switch clunk
  function playBreakerClunk(on) {
    playTone('triangle', on ? 165 : 130, 38, 0.11, 0.14);
    playFilteredBurst(on ? 1400 : 950, 2.8, 0.07, 0.15);
  }

  // Sliding elevator door rumble + soft relay ding
  function playElevDoorSlide(opening) {
    playTone('sawtooth', opening ? 68 : 82, opening ? 54 : 62, 0.85, 0.045);
    playFilteredBurst(240, 1.6, 0.85, 0.085);
    if (opening) {
      setTimeout(function() { playTone('sine', 784, 780, 0.42, 0.04); }, 680);
    }
  }

  // Elevator travel hum (2-3s ride)
  function playElevRide(dur) {
    playTone('sawtooth', 58, 72, dur || 2.2, 0.055);
    playFilteredBurst(190, 1.4, dur || 2.2, 0.06);
  }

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
  function playUiClick(freq) { playTone('triangle', freq || 320, (freq || 320) * 0.72, 0.055, 0.045); }

  function playUvbBuzzer() {
    if (!audioReady || muted || !actx) return;
    playTone('sawtooth', 112, 108, 0.42, 0.05);
    setTimeout(function() { playTone('sawtooth', 112, 108, 0.42, 0.04); }, 820);
    setTimeout(function() { playBuf('static', 0.09, 0.15, 0.85, false); }, 1400);
  }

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

  // Brief eerie silence drop when P.T. loop shifts (1.8s drop -> soft return)
  function triggerSilenceDrop(durSec) {
    if (!audioReady || muted || !actx || _silenceDrop) return;
    _silenceDrop = true;
    var now = actx.currentTime;
    var d = durSec || 1.8;
    if (rainGain) {
      rainGain.gain.setTargetAtTime(0.005, now, 0.08);
      rainGain.gain.setTargetAtTime(0.07, now + d, 0.55);
    }
    if (droneGain) {
      droneGain.gain.setTargetAtTime(0.004, now, 0.08);
      droneGain.gain.setTargetAtTime(0.024, now + d, 0.65);
    }
    setTimeout(function() { _silenceDrop = false; }, (d + 0.4) * 1000);
  }

  function setInsideMix(inside, isApt14) {
    if (!actx || _silenceDrop) return;
    if (rainFilter) {
      rainFilter.frequency.setTargetAtTime(isApt14 ? 540 : (inside ? 460 : 1350), actx.currentTime, 0.25);
    }
    if (rainGain) {
      rainGain.gain.setTargetAtTime(isApt14 ? 0.045 : (inside ? 0.055 : 0.11), actx.currentTime, 0.25);
    }
    if (inside && !_humStarted && buffers.sfx_hum && buffers.sfx_hum !== 'loading') {
      _humStarted = true;
      playBuf('sfx_hum', 0.07, 0, 1.0, true);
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
    playStepSurface: playStepSurface,
    playIntercomRing: playIntercomRing,
    playBreakerClunk: playBreakerClunk,
    playElevDoorSlide: playElevDoorSlide,
    playElevRide: playElevRide,
    playElevCreak: playElevCreak,
    playShutter: playShutter,
    playShortCircuit: playShortCircuit,
    playDoorCreak: playDoorCreak,
    playClunk: playClunk,
    playRewind: playRewind,
    playUiClick: playUiClick,
    playUvbBuzzer: playUvbBuzzer,
    playDistantCry: playDistantCry,
    triggerSilenceDrop: triggerSilenceDrop,
    playBuf: playBuf,
    setInsideMix: setInsideMix,
    setMuted: setMuted,
    toggleMute: toggleMute,
    isMuted: isMuted
  };
})(window);
