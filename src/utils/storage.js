export const STORAGE_KEYS = {
  level: 'mathReadGame_level_v1',
  bestScore: 'mathReadGame_bestScore_v1',
  nikud: 'mathReadGame_nikud_v1',
  sound: 'mathReadGame_sound_v1',
  theme: 'mathReadGame_theme_v1',
  session: 'mathReadGame_session_v1',
};

/**
 * Safely reads a string value from localStorage.
 */
export function readStoredString(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw !== null ? raw : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Safely reads a non-negative integer from localStorage with a minimum bound.
 */
export function readStoredInt(key, fallback, minVal = 0) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= minVal ? parsed : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Safely reads a boolean value from localStorage.
 */
export function readStoredBool(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return raw === 'true';
  } catch {
    return fallback;
  }
}

/**
 * Safely reads and parses a JSON value from localStorage.
 */
export function readStoredJson(key, fallback = null) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * Safely persists a primitive value to localStorage (ignores private-mode/iframe quota errors).
 */
export function writeStored(key, value) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // התעלמות משגיאות אחסון במצב פרטי/iFrame
  }
}

/**
 * Safely serializes and persists a JSON object to localStorage.
 */
export function writeStoredJson(key, value) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // התעלמות משגיאות אחסון במצב פרטי/iFrame
  }
}
