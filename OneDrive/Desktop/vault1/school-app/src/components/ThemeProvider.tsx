"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";

export type ThemeVariant = "honey" | "indigo" | "emerald" | "crimson" | "slate";
export type Density = "default" | "compact";

interface ThemeContextValue {
  theme: ThemeVariant;
  dark: boolean;
  density: Density;
  setTheme: (t: ThemeVariant) => void;
  setDark: (d: boolean) => void;
  toggleDark: () => void;
  setDensity: (d: Density) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEYS = {
  theme:   "shimush-theme",
  dark:    "shimush-dark",
  density: "shimush-density",
} as const;

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw !== null ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme,   setThemeState]   = useState<ThemeVariant>("honey");
  const [dark,    setDarkState]    = useState(false);
  const [density, setDensityState] = useState<Density>("default");
  const [mounted, setMounted]      = useState(false);

  // Hydrate from localStorage once on client
  useEffect(() => {
    setThemeState(read<ThemeVariant>(STORAGE_KEYS.theme, "honey"));
    setDarkState(read<boolean>(STORAGE_KEYS.dark, false));
    setDensityState(read<Density>(STORAGE_KEYS.density, "default"));
    setMounted(true);
  }, []);

  // Apply to <html> element
  useEffect(() => {
    if (!mounted) return;
    const html = document.documentElement;

    // theme attribute (honey is the default — no attribute needed, but set it for clarity)
    if (theme === "honey") {
      html.removeAttribute("data-theme");
    } else {
      html.setAttribute("data-theme", theme);
    }

    // dark mode
    if (dark) {
      html.setAttribute("data-dark", "true");
    } else {
      html.removeAttribute("data-dark");
    }

    // density
    if (density === "compact") {
      html.setAttribute("data-density", "compact");
    } else {
      html.removeAttribute("data-density");
    }
  }, [theme, dark, density, mounted]);

  const setTheme = useCallback((t: ThemeVariant) => {
    setThemeState(t);
    localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(t));
  }, []);

  const setDark = useCallback((d: boolean) => {
    setDarkState(d);
    localStorage.setItem(STORAGE_KEYS.dark, JSON.stringify(d));
  }, []);

  const toggleDark = useCallback(() => {
    setDarkState(prev => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEYS.dark, JSON.stringify(next));
      return next;
    });
  }, []);

  const setDensity = useCallback((d: Density) => {
    setDensityState(d);
    localStorage.setItem(STORAGE_KEYS.density, JSON.stringify(d));
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, dark, density, setTheme, setDark, toggleDark, setDensity }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}
