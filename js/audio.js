(function (global) {
  'use strict';

  const AF = (global.AtomForge = global.AtomForge || {});
  const STORAGE_KEY = 'atomforge_audio_enabled';

  let ctx = null;
  let enabled = true;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) enabled = saved === 'true';
  } catch (_) {
    enabled = true;
  }

  function getContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freqStart, freqEnd, durationSec, gainMax, type = 'sine', delay = 0) {
    const ac = getContext();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainMax, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  function playSlip() {
    if (!enabled) return;
    // Pulso cristalino dual sutil al superar τ_CRSS
    playTone(540, 290, 0.16, 0.055, 'triangle', 0);
    playTone(810, 420, 0.13, 0.03, 'sine', 0.02);
  }

  function playSuccess() {
    if (!enabled) return;
    playTone(523.25, 523.25, 0.11, 0.045, 'sine', 0);
    playTone(659.25, 659.25, 0.12, 0.045, 'sine', 0.08);
    playTone(783.99, 783.99, 0.18, 0.05, 'sine', 0.16);
  }

  function playFail() {
    if (!enabled) return;
    playTone(260, 170, 0.2, 0.05, 'triangle', 0);
  }

  function playXrdPing() {
    if (!enabled) return;
    playTone(920, 1140, 0.09, 0.035, 'sine', 0);
  }

  function isEnabled() {
    return enabled;
  }

  function setEnabled(val) {
    enabled = Boolean(val);
    try {
      localStorage.setItem(STORAGE_KEY, String(enabled));
    } catch (_) {}
    if (enabled) {
      playTone(640, 740, 0.08, 0.03, 'sine', 0);
    }
    return enabled;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  AF.Audio = {
    isEnabled,
    setEnabled,
    toggle,
    playSlip,
    playSuccess,
    playFail,
    playXrdPing
  };
})(window);
