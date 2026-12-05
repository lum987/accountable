import { Moon, Sun } from "lucide-react";

import type { Theme } from "../lib/theme";

/** The label and icon name the mode a click switches to, not the one showing now. */
export function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const dark = theme === "dark";
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  return (
    <button type="button" onClick={onToggle} aria-label={label} title={label} className="icon-btn flex-none">
      {dark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
    </button>
  );
}
