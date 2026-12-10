const THEME_KEY = "stockroom-theme";

export function getSavedTheme() {
  return localStorage.getItem(THEME_KEY) || "light";
}

export function saveTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export function applySavedTheme() {
  const theme = getSavedTheme();
  document.documentElement.classList.toggle("dark", theme === "dark");
  return theme;
}