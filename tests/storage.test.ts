import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SESSION_STORAGE_KEY,
  clearPersistedSession,
  normalizeThemeName,
  readPersistedSession,
  requestPersistentStorage,
  restoreStringRecord,
  writePersistedSession,
} from '../src/shared/lib/storage';
import { restoreTimetableFromCache } from '../src/shared/lib/cache';
import type { StudentSession } from '../src/shared/types/usas';

function createStorageMock() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
}

const sampleSession: StudentSession = {
  status: 1,
  user_id: 'AI210042',
  sid_1: 'sid-1',
  sid_2: 'sid-2',
  sid_3: 'sid-3',
  isDemo: false,
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('storage helpers', () => {
  it('restores only safe string notes', () => {
    expect(restoreStringRecord('{"CSC2103":"revise","SEC3303":"lab"}')).toEqual({
      CSC2103: 'revise',
      SEC3303: 'lab',
    });
  });

  it('rejects poison notes payloads', () => {
    expect(restoreStringRecord('{"CSC2103":"revise","__proto__":{"polluted":true}}')).toEqual({});
  });

  it('normalizes theme values defensively', () => {
    expect(normalizeThemeName('light')).toBe('light');
    expect(normalizeThemeName('OLED')).toBe('oled');
    expect(normalizeThemeName('bad-theme')).toBe('navy');
    expect(normalizeThemeName('__proto__')).toBe('navy');
  });

  it('drops malformed timetable cache entries', () => {
    const restored = restoreTimetableFromCache(JSON.stringify({
      studentName: 'Aiman',
      program: 'CS',
      semester: 'Sem 1',
      days: ['ISNIN'],
      timetable: [
        'bad',
        123,
        null,
        {
          id: '1',
          day: 'isnin',
          course_id: 'CSC2103',
          course_name: 'Data Structures',
          start_time: '08:00 AM',
        },
      ],
    }));

    expect(restored?.timetable).toHaveLength(1);
    expect(restored?.timetable[0].course_id).toBe('CSC2103');
  });
});

describe('persistent session storage', () => {
  it('persists session in localStorage and removes legacy sessionStorage copies', () => {
    const local = createStorageMock();
    const session = createStorageMock();
    session.setItem(SESSION_STORAGE_KEY, JSON.stringify(sampleSession));
    vi.stubGlobal('localStorage', local);
    vi.stubGlobal('sessionStorage', session);

    writePersistedSession(sampleSession);

    expect(local.getItem(SESSION_STORAGE_KEY)).toBe(JSON.stringify(sampleSession));
    expect(session.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(readPersistedSession()).toEqual(sampleSession);
  });

  it('migrates legacy sessionStorage sessions into localStorage on read', () => {
    const local = createStorageMock();
    const session = createStorageMock();
    session.setItem(SESSION_STORAGE_KEY, JSON.stringify(sampleSession));
    vi.stubGlobal('localStorage', local);
    vi.stubGlobal('sessionStorage', session);

    const restored = readPersistedSession();

    expect(restored).toEqual(sampleSession);
    expect(local.getItem(SESSION_STORAGE_KEY)).toBe(JSON.stringify(sampleSession));
    expect(session.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('clears corrupt cached sessions safely', () => {
    const local = createStorageMock();
    const session = createStorageMock();
    local.setItem(SESSION_STORAGE_KEY, '{"bad":true}');
    session.setItem(SESSION_STORAGE_KEY, 'not-json');
    vi.stubGlobal('localStorage', local);
    vi.stubGlobal('sessionStorage', session);

    expect(readPersistedSession()).toBeNull();
    expect(local.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(session.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('falls back to sessionStorage when localStorage write fails', () => {
    const session = createStorageMock();
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => undefined,
    });
    vi.stubGlobal('sessionStorage', session);

    writePersistedSession(sampleSession);

    expect(session.getItem(SESSION_STORAGE_KEY)).toBe(JSON.stringify(sampleSession));
    expect(readPersistedSession()).toEqual(sampleSession);
  });

  it('clears both localStorage and sessionStorage on logout', () => {
    const local = createStorageMock();
    const session = createStorageMock();
    local.setItem(SESSION_STORAGE_KEY, JSON.stringify(sampleSession));
    session.setItem(SESSION_STORAGE_KEY, JSON.stringify(sampleSession));
    vi.stubGlobal('localStorage', local);
    vi.stubGlobal('sessionStorage', session);

    clearPersistedSession();

    expect(local.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(session.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('requests persistent storage gracefully when supported or unavailable', async () => {
    const persist = vi.fn().mockResolvedValue(true);
    const persisted = vi.fn().mockResolvedValue(false);
    vi.stubGlobal('navigator', { storage: { persist, persisted } });

    await expect(requestPersistentStorage()).resolves.toBe(true);
    expect(persist).toHaveBeenCalledTimes(1);

    vi.stubGlobal('navigator', {});
    await expect(requestPersistentStorage()).resolves.toBe(false);
  });
});
