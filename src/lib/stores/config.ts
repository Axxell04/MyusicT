import { derived, writable, type Readable, type Writable } from "svelte/store";

export const IP_SERVER = writable("");

// Acepta "192.168.1.10" (usa el puerto 8000 por defecto) o "192.168.1.10:8081" (usa el puerto indicado)
function hostWithPort(host: string): string {
    const trimmed = host.trim();
    if (!trimmed) { return ""; };
    return trimmed.includes(":") ? trimmed : `${trimmed}:8000`;
}

export const API_BASE = derived(IP_SERVER, ($ip) => {
    const host = hostWithPort($ip);
    return host ? `http://${host}` : "";
});
export const API_DOWNLOAD = derived(IP_SERVER, ($ip) => {
    const host = hostWithPort($ip);
    return host ? `http://${host}/download/` : "";
});
export const WS_BASE = derived(IP_SERVER, ($ip) => {
    const host = hostWithPort($ip);
    return host ? `ws://${host}` : "";
});
export const ONLINE = writable(false);

// ============================================
// Theme Store
// ============================================

export type Theme = 'light' | 'dark';

function getInitialTheme(): Theme {
    if (typeof window === 'undefined') return 'dark';
    const stored = localStorage.getItem('theme');
    if (stored === 'light' || stored === 'dark') return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export const THEME = writable<Theme>(getInitialTheme());

export const IS_DARK_THEME = derived(THEME, ($theme) => $theme === 'dark');

export function applyTheme(theme: Theme) {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
}

// Aplicar tema inicial
if (typeof window !== 'undefined') {
    applyTheme(getInitialTheme());
    THEME.subscribe((theme) => applyTheme(theme));
}

// ============================================
// Recent IPs Store
// ============================================

const MAX_RECENT_IPS = 5;

function getInitialRecentIps(): string[] {
    if (typeof window === 'undefined') return [];
    try {
        const stored = localStorage.getItem('recent_ips');
        return stored ? JSON.parse(stored) : [];
    } catch {
        return [];
    }
}

function persistRecentIps(ips: string[]) {
    if (typeof window === 'undefined') return;
    localStorage.setItem('recent_ips', JSON.stringify(ips));
}

export const RECENT_IPS = writable<string[]>(getInitialRecentIps());

export function addRecentIp(ip: string) {
    const trimmed = ip.trim();
    if (!trimmed) return;
    RECENT_IPS.update(current => {
        const filtered = current.filter(i => i !== trimmed);
        const updated = [trimmed, ...filtered].slice(0, MAX_RECENT_IPS);
        persistRecentIps(updated);
        return updated;
    });
}

export function removeRecentIp(ip: string) {
    RECENT_IPS.update(current => {
        const updated = current.filter(i => i !== ip);
        persistRecentIps(updated);
        return updated;
    });
}


export interface DictConfigOptionsInterface {
    IP_SERVER: Writable<string>
    API_BASE: Readable<string>
    API_DOWNLOAD: Readable<string>
    WS_BASE: Readable<string>
    ONLINE: Writable<boolean>
    THEME: Writable<Theme>
}

export const dictConfigOptions: DictConfigOptionsInterface = {
    IP_SERVER,
    API_BASE,
    API_DOWNLOAD,
    WS_BASE,
    ONLINE,
    THEME
}

// Complemetary methods
export function isWritable<T = unknown>(obj: any): obj is Writable<T> {
  return (
    obj !== null &&
    typeof obj === "object" &&
    typeof obj.subscribe === "function" &&
    typeof obj.set === "function" &&
    typeof obj.update === "function"
  );
}
