import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'system' | 'light' | 'dark';

export const getSystemTheme = (): 'light' | 'dark' => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return 'light';
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export const resolveThemeMode = (mode: ThemeMode): 'light' | 'dark' => {
    return mode === 'system' ? getSystemTheme() : mode;
};

export const applyThemeClass = (mode: ThemeMode): 'light' | 'dark' => {
    const resolved = resolveThemeMode(mode);
    if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', resolved === 'dark');
    }
    return resolved;
};

interface ThemeState {
    mode: ThemeMode;
    resolvedMode: 'light' | 'dark';
    toggleTheme: () => void;
    setTheme: (mode: ThemeMode) => void;
    syncSystemTheme: () => void;
}

export const useThemeStore = create<ThemeState>()(
    persist(
        (set, get) => ({
            mode: 'system',
            resolvedMode: 'light',
            toggleTheme: () => {
                const currentResolved = resolveThemeMode(get().mode);
                const newMode: ThemeMode = currentResolved === 'light' ? 'dark' : 'light';
                const resolved = applyThemeClass(newMode);
                set({ mode: newMode, resolvedMode: resolved });
            },
            setTheme: (mode) => {
                const resolved = applyThemeClass(mode);
                set({ mode, resolvedMode: resolved });
            },
            syncSystemTheme: () => {
                const resolved = applyThemeClass(get().mode);
                set({ resolvedMode: resolved });
            },
        }),
        {
            name: 'theme-storage-v2',
            partialize: (state) => ({ mode: state.mode }),
        }
    )
);
