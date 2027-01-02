import { createContext, useContext, useState, useEffect } from "react";
import type { ReactNode } from "react";

export type AppTheme = "green" | "navy";
export type AppMode = "light" | "dark";

interface ThemeContextType {
  theme: AppTheme;
  mode: AppMode;
  setTheme: (theme: AppTheme) => void;
  setMode: (mode: AppMode) => void;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
const THEME_STORAGE_KEY = "chaz-theme";
const MODE_STORAGE_KEY = "chaz-mode";

function readStoredTheme(): AppTheme {
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === "green" || saved === "navy") return saved;
  if (saved === "dark") return "navy";
  return "green";
}

function readStoredMode(): AppMode {
  const saved = localStorage.getItem(MODE_STORAGE_KEY);
  if (saved === "light" || saved === "dark") return saved;

  const themeSaved = localStorage.getItem(THEME_STORAGE_KEY);
  if (themeSaved === "navy" || themeSaved === "dark") return "dark";
  if (themeSaved === "green" || themeSaved === "light") return "light";
  if (window.matchMedia("(prefers-color-scheme: dark)").matches) return "dark";
  return "light";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<AppTheme>(readStoredTheme);
  const [mode, setMode] = useState<AppMode>(readStoredMode);

  useEffect(() => {
    document.body.classList.toggle("theme-navy", theme === "navy");
    document.body.classList.toggle("mode-dark", mode === "dark");
    document.body.classList.remove("dark-mode");
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    localStorage.setItem(MODE_STORAGE_KEY, mode);
  }, [theme, mode]);

  const toggleMode = () =>
    setMode((current) => (current === "light" ? "dark" : "light"));

  return (
    <ThemeContext.Provider
      value={{ theme, mode, setTheme, setMode, toggleMode }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
