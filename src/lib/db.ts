// Local-first storage. IndexedDB when the browser allows it, otherwise an
// in-memory store (some sandboxed frames block IndexedDB). Data never leaves
// the device in this prototype, and it is NOT encrypted.

import { openDB, type IDBPDatabase } from 'idb';
import type { DateKey } from './dates';
import { DEFAULT_SETTINGS, type DayLog, type Settings } from './types';

const DB_NAME = 'luna-cycle';
const DB_VERSION = 1;

export interface Store {
  persistent: boolean;
  allLogs(): Promise<DayLog[]>;
  putLog(log: DayLog): Promise<void>;
  deleteLog(date: DateKey): Promise<void>;
  getSettings(): Promise<Settings>;
  putSettings(s: Settings): Promise<void>;
  replaceAll(logs: DayLog[], s: Settings): Promise<void>;
  clear(): Promise<void>;
}

function memoryStore(): Store {
  let logs = new Map<DateKey, DayLog>();
  let settings: Settings = { ...DEFAULT_SETTINGS };
  return {
    persistent: false,
    allLogs: async () => [...logs.values()],
    putLog: async (l) => void logs.set(l.date, l),
    deleteLog: async (d) => void logs.delete(d),
    getSettings: async () => settings,
    putSettings: async (s) => void (settings = s),
    replaceAll: async (l, s) => {
      logs = new Map(l.map((x) => [x.date, x]));
      settings = s;
    },
    clear: async () => {
      logs = new Map();
      settings = { ...DEFAULT_SETTINGS };
    },
  };
}

function idbStore(db: IDBPDatabase): Store {
  return {
    persistent: true,
    allLogs: () => db.getAll('logs'),
    putLog: async (l) => void (await db.put('logs', l)),
    deleteLog: (d) => db.delete('logs', d),
    getSettings: async () => ({ ...DEFAULT_SETTINGS, ...((await db.get('settings', 'main')) ?? {}) }),
    putSettings: async (s) => void (await db.put('settings', s, 'main')),
    replaceAll: async (logs, s) => {
      const tx = db.transaction(['logs', 'settings'], 'readwrite');
      await tx.objectStore('logs').clear();
      for (const l of logs) await tx.objectStore('logs').put(l);
      await tx.objectStore('settings').put(s, 'main');
      await tx.done;
    },
    clear: async () => {
      const tx = db.transaction(['logs', 'settings'], 'readwrite');
      await Promise.all([tx.objectStore('logs').clear(), tx.objectStore('settings').clear(), tx.done]);
    },
  };
}

export async function openStore(): Promise<Store> {
  try {
    const db = await openDB(DB_NAME, DB_VERSION, {
      upgrade(d) {
        d.createObjectStore('logs', { keyPath: 'date' });
        d.createObjectStore('settings');
      },
    });
    return idbStore(db);
  } catch {
    return memoryStore();
  }
}
