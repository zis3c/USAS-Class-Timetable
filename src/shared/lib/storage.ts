import type { StudentSession, ThemeName } from '../types/usas';
import { parseJsonObject, restoreSessionFromCache } from './cache';

const THEME_VALUES = new Set<ThemeName>(['light', 'navy', 'oled', 'emerald']);

export const SESSION_STORAGE_KEY = 'usas_student_session_cache';

export function readPersistedSession(): StudentSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (raw) {
      const restored = restoreSessionFromCache(raw);
      if (restored) return restored;
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Fall through to legacy sessionStorage lookup if localStorage is unavailable.
  }

  // Migrate legacy tab-scoped sessions into persistent localStorage on upgrade.
  try {
    const legacyRaw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!legacyRaw) return null;
    const restored = restoreSessionFromCache(legacyRaw);
    if (!restored) {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(restored));
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Keep the legacy copy if persistent storage cannot be written.
    }
    return restored;
  } catch {
    return null;
  }
}

export function writePersistedSession(session: StudentSession): void {
  const serialized = JSON.stringify(session);
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, serialized);
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore legacy cleanup failure
    }
    return;
  } catch {
    // Fall back to sessionStorage when localStorage is unavailable (e.g., restricted mode).
  }

  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, serialized);
  } catch {
    // ignore storage failures
  }
}

export function clearPersistedSession(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // ignore storage failures
  }
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // ignore storage failures
  }
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage?.persist) {
      return false;
    }
    if (navigator.storage.persisted && await navigator.storage.persisted()) {
      return true;
    }
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export function restoreStringRecord(value: string): Record<string, string> {
  const parsed = parseJsonObject(value);
  if (!parsed) return {};

  const restored: Record<string, string> = {};
  for (const [key, entry] of Object.entries(parsed)) {
    if (typeof entry === 'string') {
      Object.defineProperty(restored, key, { value: entry, enumerable: true, configurable: true, writable: true });
    }
  }

  return restored;
}

export function normalizeThemeName(value: unknown): ThemeName {
  const normalized = String(value ?? '').trim().toLowerCase();
  return THEME_VALUES.has(normalized as ThemeName) ? (normalized as ThemeName) : 'navy';
}
