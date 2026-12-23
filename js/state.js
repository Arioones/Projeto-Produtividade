/**
 * Foco & Rotina V3 - Gerenciamento de Estado e Persistência Local
 */

export const POMODORO_DURATIONS = {
  foco: 25 * 60,
  pausaCurta: 5 * 60,
  pausaLonga: 15 * 60
};

export const LEGACY_CATEGORY_MAP = {
  'LATICÍNIOS': 'LATICÍNIOS & FRIOS',
  'CARNES': 'AÇOUGUE & PEIXARIA',
  'PADARIA': 'PADARIA & CAFÉ'
};

const STORAGE_KEYS = {
  tasks: 'fr_tasks',
  shopping: 'fr_shopping',
  customCategories: 'fr_custom_categories',
  pomodoro: 'fr_pomodoro',
  audio: 'fr_audio'
};

const hasLocalStorage = () => {
  try {
    return typeof localStorage !== 'undefined' && localStorage !== null;
  } catch {
    return false;
  }
};

function readStorage(key, fallback) {
  if (!hasLocalStorage()) return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function normalizeKey(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

function loadTasks() {
  const raw = readStorage(STORAGE_KEYS.tasks, []);
  return Array.isArray(raw) ? raw : [];
}

function loadShopping() {
  const raw = readStorage(STORAGE_KEYS.shopping, []);
  if (!Array.isArray(raw)) return [];
  return raw.map(item => {
    const mappedCategory = LEGACY_CATEGORY_MAP[item.category] || item.category || 'OUTROS';
    return {
      ...item,
      quantity: typeof item.quantity === 'string' ? item.quantity : '',
      category: mappedCategory,
      completed: Boolean(item.completed)
    };
  });
}

function loadCustomCategories() {
  const raw = readStorage(STORAGE_KEYS.customCategories, {});
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
}

function loadPomodoro() {
  const defaults = {
    mode: 'foco',
    timeLeft: POMODORO_DURATIONS.foco,
    endTimestamp: null,
    isRunning: false,
    continuous: false
  };
  const raw = readStorage(STORAGE_KEYS.pomodoro, null);
  if (!raw || typeof raw !== 'object') return defaults;

  const mode = Object.prototype.hasOwnProperty.call(POMODORO_DURATIONS, raw.mode)
    ? raw.mode
    : 'foco';
  const timeLeft = Number.isFinite(raw.timeLeft) && raw.timeLeft >= 0
    ? Math.floor(raw.timeLeft)
    : POMODORO_DURATIONS[mode];

  return {
    mode,
    timeLeft,
    endTimestamp: typeof raw.endTimestamp === 'number' ? raw.endTimestamp : null,
    isRunning: Boolean(raw.isRunning),
    continuous: Boolean(raw.continuous)
  };
}

function loadAudio() {
  const defaults = {
    muted: false,
    ambientSound: null,
    ambientVolume: 0.35
  };
  const raw = readStorage(STORAGE_KEYS.audio, null);
  if (!raw || typeof raw !== 'object') return defaults;

  const volume = Number.isFinite(raw.ambientVolume)
    ? Math.min(0.8, Math.max(0.05, raw.ambientVolume))
    : 0.35;

  const validSounds = new Set(['rain', 'brown', 'fireplace']);
  return {
    muted: Boolean(raw.muted),
    ambientSound: validSounds.has(raw.ambientSound) ? raw.ambientSound : null,
    ambientVolume: volume
  };
}

export const STATE = {
  tasks: loadTasks(),
  shopping: loadShopping(),
  customCategories: loadCustomCategories(),
  pomodoro: loadPomodoro(),
  audio: loadAudio()
};

export function saveState(key) {
  const storageKey = STORAGE_KEYS[key];
  if (!storageKey || !hasLocalStorage()) return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(STATE[key]));
  } catch (err) {
    console.warn(`Falha ao salvar ${storageKey}:`, err);
  }
}
