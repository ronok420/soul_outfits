import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeChoice = 'system' | 'light' | 'dark';
const systemDark = () => matchMedia('(prefers-color-scheme: dark)').matches;
export const applyTheme = (t: ThemeChoice) => document.documentElement.classList.toggle('dark', t === 'dark' || (t === 'system' && systemDark()));

interface ThemeState { theme: ThemeChoice; set: (t: ThemeChoice) => void; toggle: () => void }
export const useTheme = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: 'system',
      set: (theme) => { set({ theme }); applyTheme(theme); },
      toggle: () => {
        const isDark = document.documentElement.classList.contains('dark');
        get().set(isDark ? 'light' : 'dark');
      },
    }),
    { name: 'so-theme', partialize: (s) => ({ theme: s.theme }) },
  ),
);
/** Keep "system" theme live when the OS setting changes. */
export function watchSystemTheme() {
  const mq = matchMedia('(prefers-color-scheme: dark)');
  const on = () => useTheme.getState().theme === 'system' && applyTheme('system');
  mq.addEventListener('change', on);
  return () => mq.removeEventListener('change', on);
}
