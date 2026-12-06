export const THEME_STORAGE_KEY = 'findash_theme';

export function resolveInitialTheme({ savedTheme, prefersDark = false } = {}) {
  if (savedTheme === 'dark' || savedTheme === 'light') {
    return savedTheme;
  }
  return prefersDark ? 'dark' : 'light';
}

export function getNextTheme(currentTheme) {
  return currentTheme === 'dark' ? 'light' : 'dark';
}
