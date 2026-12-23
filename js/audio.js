/**
 * Foco & Rotina V3 - Motor de Áudio Unificado (Efeitos Sonoros Táteis)
 * 100% sintetizado offline via Web Audio API (zero arquivos MP3 externos).
 */

import { STATE, saveState } from './state.js';

let audioCtx = null;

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

  setMuted(muted) {
    STATE.audio.muted = Boolean(muted);
    saveState('audio');
  }
};
