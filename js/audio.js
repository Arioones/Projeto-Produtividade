/**
 * Foco & Rotina V3 - Motor de Áudio Unificado (SFX + Paisagens Sonoras Procedurais)
 * 100% sintetizado offline via Web Audio API (zero arquivos MP3 externos).
 */

import { STATE, saveState } from './state.js';

let audioCtx = null;
let activeAmbientType = null;
let activeAmbientNodes = null;

function ensureContext() {
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function withRunningContext(fn) {
  const ctx = ensureContext();
  if (!ctx) return;

  if (ctx.state === 'running') {
    fn(ctx);
    return;
  }

  try {
    const resumePromise = ctx.resume();
    if (resumePromise && typeof resumePromise.then === 'function') {
      resumePromise
        .then(() => {
          if (ctx.state === 'running') fn(ctx);
        })
        .catch(() => {});
    }
  } catch {
    // Ignora falha de autoplay antes da interação do usuário
  }
}

function playTone(ctx, { type = 'sine', freqStart, freqEnd = null, startTime, duration, peak = 0.28, attack = 0.012 }) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, startTime);
  if (freqEnd !== null && freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);
  }

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peak, startTime + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

function playFilteredNoise(ctx, { startTime, duration, filterType = 'bandpass', freq = 650, q = 1.4, peak = 0.24 }) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(freq, startTime);
  filter.Q.setValueAtTime(q, startTime);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peak, startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(startTime);
  src.stop(startTime + duration + 0.02);
}

function createPinkNoiseBuffer(ctx, seconds = 3) {
  const length = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const output = buffer.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  let maxAmp = 0.0001;

  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    const sample = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    output[i] = sample;
    const abs = Math.abs(sample);
    if (abs > maxAmp) maxAmp = abs;
    b6 = white * 0.115926;
  }

  const norm = 0.65 / maxAmp;
  for (let i = 0; i < length; i++) {
    output[i] *= norm;
  }
  return buffer;
}

function createBrownNoiseBuffer(ctx, seconds = 4) {
  const length = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const output = buffer.getChannelData(0);
  let lastOut = 0;
  let maxAmp = 0.0001;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    lastOut = (lastOut + 0.02 * white) / 1.02;
    output[i] = lastOut;
    const abs = Math.abs(lastOut);
    if (abs > maxAmp) maxAmp = abs;
  }
  const norm = 0.75 / maxAmp;
  for (let i = 0; i < length; i++) {
    output[i] *= norm;
  }
  return buffer;
}

function createCrackleBuffer(ctx, seconds = 4) {
  const length = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const output = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    if (Math.random() < 0.0035) {
      output[i] = (Math.random() * 2 - 1) * 0.9;
    } else {
      output[i] = 0;
    }
  }
  return buffer;
}

function stopAmbientInternal(immediate = false) {
  if (!activeAmbientNodes || !audioCtx) {
    activeAmbientNodes = null;
    activeAmbientType = null;
    return;
  }

  const nodesToStop = activeAmbientNodes;
  activeAmbientNodes = null;
  activeAmbientType = null;

  const { masterGain, sources } = nodesToStop;
  const now = audioCtx.currentTime;

  const cleanup = () => {
    sources.forEach(src => {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Ignora caso já tenha sido parado
      }
    });
    try {
      masterGain.disconnect();
    } catch {
      // Ignora erro de desconexão
    }
  };

  try {
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    if (immediate) {
      masterGain.gain.setValueAtTime(0.0001, now);
      cleanup();
    } else {
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);
      setTimeout(cleanup, 300);
    }
  } catch {
    cleanup();
  }
}

export const audioEngine = {
  unlock() {
    const ctx = ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  },

  play(type) {
    if (STATE.audio.muted) return;

    // Vibração opcional para o término do timer independente do AudioContext
    if (type === 'timerComplete') {
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate([180, 90, 180]);
        }
      } catch {
        // Ignora se vibração não for suportada
      }
    }

    withRunningContext(ctx => {
      const now = ctx.currentTime;

      switch (type) {
        case 'add':
          // Pop suave ascendente
          playTone(ctx, { type: 'sine', freqStart: 420, freqEnd: 660, startTime: now, duration: 0.11, peak: 0.30, attack: 0.01 });
          playTone(ctx, { type: 'triangle', freqStart: 540, freqEnd: 760, startTime: now + 0.01, duration: 0.095, peak: 0.14, attack: 0.01 });
          break;

        case 'complete':
          // Acorde harmônico suave (C5 -> G5)
          playTone(ctx, { type: 'sine', freqStart: 523.25, startTime: now, duration: 0.32, peak: 0.28, attack: 0.015 });
          playTone(ctx, { type: 'sine', freqStart: 783.99, startTime: now + 0.07, duration: 0.36, peak: 0.32, attack: 0.015 });
          break;

        case 'uncheck':
          // Clique macio descendente
          playTone(ctx, { type: 'sine', freqStart: 460, freqEnd: 320, startTime: now, duration: 0.09, peak: 0.26, attack: 0.008 });
          break;

        case 'delete':
          // Descarte tátil de lixeira: grave amortecido + sopro curto filtrado
          playTone(ctx, { type: 'sine', freqStart: 155, freqEnd: 56, startTime: now, duration: 0.14, peak: 0.38, attack: 0.008 });
          playFilteredNoise(ctx, { startTime: now, duration: 0.11, filterType: 'bandpass', freq: 650, q: 1.4, peak: 0.26 });
          break;

        case 'clear':
          // 3 notas descendentes suaves
          playTone(ctx, { type: 'sine', freqStart: 520, startTime: now, duration: 0.15, peak: 0.27 });
          playTone(ctx, { type: 'sine', freqStart: 420, startTime: now + 0.055, duration: 0.16, peak: 0.26 });
          playTone(ctx, { type: 'sine', freqStart: 320, startTime: now + 0.11, duration: 0.19, peak: 0.26 });
          break;

        case 'import':
          // Arpejo curto ascendente (A4 - C#5 - E5)
          playTone(ctx, { type: 'sine', freqStart: 440, startTime: now, duration: 0.17, peak: 0.26 });
          playTone(ctx, { type: 'sine', freqStart: 554.37, startTime: now + 0.055, duration: 0.19, peak: 0.28 });
          playTone(ctx, { type: 'sine', freqStart: 659.25, startTime: now + 0.11, duration: 0.28, peak: 0.32 });
          break;

        case 'timerStart':
          playTone(ctx, { type: 'sine', freqStart: 520, freqEnd: 640, startTime: now, duration: 0.08, peak: 0.28, attack: 0.008 });
          break;

        case 'timerPause':
          playTone(ctx, { type: 'sine', freqStart: 440, freqEnd: 330, startTime: now, duration: 0.08, peak: 0.26, attack: 0.008 });
          break;

        case 'timerReset':
          playTone(ctx, { type: 'sine', freqStart: 380, freqEnd: 300, startTime: now, duration: 0.09, peak: 0.26, attack: 0.008 });
          playTone(ctx, { type: 'sine', freqStart: 340, freqEnd: 280, startTime: now + 0.095, duration: 0.10, peak: 0.24, attack: 0.008 });
          break;

        case 'timerComplete':
          // Sino harmônico meditativo (C5, E5, G5, C6)
          playTone(ctx, { type: 'sine', freqStart: 523.25, startTime: now, duration: 1.45, peak: 0.34, attack: 0.02 });
          playTone(ctx, { type: 'sine', freqStart: 659.25, startTime: now + 0.04, duration: 1.4, peak: 0.28, attack: 0.02 });
          playTone(ctx, { type: 'sine', freqStart: 783.99, startTime: now + 0.08, duration: 1.35, peak: 0.26, attack: 0.02 });
          playTone(ctx, { type: 'sine', freqStart: 1046.5, startTime: now + 0.12, duration: 1.2, peak: 0.22, attack: 0.02 });
          break;

        default:
          break;
      }
    });
  },

  startAmbient(type) {
    if (!['rain', 'brown', 'fireplace'].includes(type)) return;
    if (STATE.audio.muted) return;

    // Atualiza intenção imediatamente para UI
    activeAmbientType = type;

    withRunningContext(ctx => {
      // Se o usuário trocou/desligou enquanto o contexto resumia, respeita o estado mais recente
      if (activeAmbientType !== type || STATE.audio.muted) return;

      stopAmbientInternal(false);

      const now = ctx.currentTime;
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.linearRampToValueAtTime(STATE.audio.ambientVolume, now + 0.3);
      masterGain.connect(ctx.destination);

      const sources = [];

      if (type === 'rain') {
        const src = ctx.createBufferSource();
        src.buffer = createPinkNoiseBuffer(ctx, 3);
        src.loop = true;

        const bandpass = ctx.createBiquadFilter();
        bandpass.type = 'bandpass';
        bandpass.frequency.setValueAtTime(1200, now);
        bandpass.Q.setValueAtTime(0.55, now);

        const shelf = ctx.createBiquadFilter();
        shelf.type = 'highshelf';
        shelf.frequency.setValueAtTime(3200, now);
        shelf.gain.setValueAtTime(-2, now);

        const rainGain = ctx.createGain();
        rainGain.gain.setValueAtTime(0.55, now);

        const modGain = ctx.createGain();
        modGain.gain.setValueAtTime(0.9, now);

        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.18, now);
        const lfoDepth = ctx.createGain();
        lfoDepth.gain.setValueAtTime(0.1, now);

        lfo.connect(lfoDepth);
        lfoDepth.connect(modGain.gain);

        src.connect(bandpass);
        bandpass.connect(shelf);
        shelf.connect(rainGain);
        rainGain.connect(modGain);
        modGain.connect(masterGain);

        src.start(now);
        lfo.start(now);
        sources.push(src, lfo);
      } else if (type === 'brown') {
        const src = ctx.createBufferSource();
        src.buffer = createBrownNoiseBuffer(ctx, 4);
        src.loop = true;

        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.setValueAtTime(500, now);
        lowpass.Q.setValueAtTime(0.5, now);

        const brownGain = ctx.createGain();
        brownGain.gain.setValueAtTime(0.75, now);

        src.connect(lowpass);
        lowpass.connect(brownGain);
        brownGain.connect(masterGain);

        src.start(now);
        sources.push(src);
      } else if (type === 'fireplace') {
        // Base grave audível em alto-falantes de notebook/celular
        const baseSrc = ctx.createBufferSource();
        baseSrc.buffer = createBrownNoiseBuffer(ctx, 4);
        baseSrc.loop = true;

        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.setValueAtTime(360, now);

        const baseGain = ctx.createGain();
        baseGain.gain.setValueAtTime(0.7, now);

        baseSrc.connect(lowpass);
        lowpass.connect(baseGain);
        baseGain.connect(masterGain);

        // Camada de estalos mais rica
        const crackleSrc = ctx.createBufferSource();
        crackleSrc.buffer = createCrackleBuffer(ctx, 4);
        crackleSrc.loop = true;

        const crackleFilter = ctx.createBiquadFilter();
        crackleFilter.type = 'bandpass';
        crackleFilter.frequency.setValueAtTime(2200, now);
        crackleFilter.Q.setValueAtTime(1.4, now);

        const crackleGain = ctx.createGain();
        crackleGain.gain.setValueAtTime(0.65, now);

        crackleSrc.connect(crackleFilter);
        crackleFilter.connect(crackleGain);
        crackleGain.connect(masterGain);

        baseSrc.start(now);
        crackleSrc.start(now);
        sources.push(baseSrc, crackleSrc);
      }

      activeAmbientType = type;
      activeAmbientNodes = { masterGain, sources };
    });
  },

  stopAmbient(immediate = false) {
    stopAmbientInternal(immediate);
  },

  setAmbientVolume(vol) {
    const clamped = Math.min(1.0, Math.max(0.1, Number(vol) || 0.55));
    STATE.audio.ambientVolume = clamped;
    saveState('audio');

    if (activeAmbientNodes && audioCtx && !STATE.audio.muted) {
      activeAmbientNodes.masterGain.gain.setTargetAtTime(clamped, audioCtx.currentTime, 0.05);
    }
  },

  setMuted(muted) {
    STATE.audio.muted = Boolean(muted);
    saveState('audio');
    if (STATE.audio.muted) {
      stopAmbientInternal(true);
    }
  },

  getActiveAmbient() {
    return activeAmbientType;
  }
};
