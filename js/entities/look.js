// Per-device appearance (saved only on this device).
export const FONTS = {Heebo: 'Heebo', Assistant: 'Assistant', Rubik: 'Rubik', 'Varela Round': 'Varela Round', system: 'system-ui'};
export const SIZES = {s: 0.92, m: 1, l: 1.1, xl: 1.22};
export const LOOK_DEFAULT = {theme: 'light', font: 'Heebo', size: 'm', wx: 'auto', holidays: 'on'};
export const isDarkTheme = l => l.theme === 'dark' || (l.theme === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
