import { useState } from "react";

export type Theme = "light" | "dark";

export const THEME_KEY = "accountable-theme";

/** The saved mode, or light. Blocked or private storage can throw, and then light is all there is. */
export function readTheme(): Theme {
  try {
    return window.localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

/** Saving is a convenience. If storage refuses, the mode still works until the page closes. */
export function saveTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Nothing to do: the choice just won't survive a reload.
  }
}

/** The stylesheet reads data-theme, so changing it changes every color at once. */
export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
}

export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(readTheme);

  function toggleTheme() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    saveTheme(next);
    applyTheme(next);
    setTheme(next);
  }

  return [theme, toggleTheme];
}
