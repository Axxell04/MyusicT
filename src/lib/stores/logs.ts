import { writable } from "svelte/store";
import { LazyStore } from "@tauri-apps/plugin-store";
import { isTauri } from "@tauri-apps/api/core";

export type LogLevel = 'info' | 'success' | 'warning' | 'error' | 'ws';

export interface LogEntry {
  id: number;
  timestamp: string;
  level: LogLevel;
  category: string;
  message: string;
  data?: unknown;
}

const MAX_LOGS = 200;
const inTauri = typeof window !== "undefined" && isTauri();
const store = inTauri ? new LazyStore("logs.json") : null;
const STORAGE_KEY = "app_logs";

function createLogStore() {
  const { subscribe, set, update } = writable<LogEntry[]>([]);
  let nextId = 0;
  let initialized = false;

  async function loadFromStorage() {
    if (initialized) return;
    initialized = true;
    try {
      if (store) {
        const saved = await store.get<LogEntry[]>(STORAGE_KEY);
        if (saved && Array.isArray(saved)) {
          set(saved);
          if (saved.length > 0) {
            nextId = Math.max(...saved.map(l => l.id)) + 1;
          }
        }
      } else {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as LogEntry[];
          set(parsed);
          if (parsed.length > 0) {
            nextId = Math.max(...parsed.map(l => l.id)) + 1;
          }
        }
      }
    } catch (e) {
      console.log("Error cargando logs:", e);
    }
  }

  async function saveToStorage(logs: LogEntry[]) {
    try {
      if (store) {
        await store.set(STORAGE_KEY, logs);
        await store.save();
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
      }
    } catch (e) {
      console.log("Error guardando logs:", e);
    }
  }

  function add(level: LogLevel, category: string, message: string, data?: unknown) {
    const entry: LogEntry = {
      id: nextId++,
      timestamp: new Date().toISOString(),
      level,
      category,
      message,
      data,
    };
    update((logs) => {
      const newLogs = [entry, ...logs].slice(0, MAX_LOGS);
      saveToStorage(newLogs);
      return newLogs;
    });
  }

  // Cargar logs al iniciar
  loadFromStorage();

  return {
    subscribe,
    info: (category: string, message: string, data?: unknown) => add('info', category, message, data),
    success: (category: string, message: string, data?: unknown) => add('success', category, message, data),
    warning: (category: string, message: string, data?: unknown) => add('warning', category, message, data),
    error: (category: string, message: string, data?: unknown) => add('error', category, message, data),
    ws: (category: string, message: string, data?: unknown) => add('ws', category, message, data),
    clear: () => {
      set([]);
      saveToStorage([]);
    },
  };
}

export const appLogs = createLogStore();
