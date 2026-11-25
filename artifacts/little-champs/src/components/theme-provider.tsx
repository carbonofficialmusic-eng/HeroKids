import { createContext, useCallback, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";

type ThemeProviderProps = {
  children: React.ReactNode;
  defaultTheme?: Theme;
};

type ThemeProviderState = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  /** Scoped light presentation (Fokus). Never touches the stored preference. */
  setScopedLight: (on: boolean) => void;
};

const initialState: ThemeProviderState = {
  theme: "dark",
  setTheme: () => null,
  setScopedLight: () => null,
};

const ThemeProviderContext = createContext<ThemeProviderState>(initialState);

export function ThemeProvider({
  children,
  defaultTheme = "dark",
}: ThemeProviderProps) {
  void defaultTheme;
  const [theme, setTheme] = useState<Theme>(() => {
    const stored = localStorage.getItem("theme") as Theme | null;
    // One-time migration: if no preference stored, or the old default "light"
    // was never explicitly chosen by the user, migrate to "dark".
    // Users who intentionally switch to light via the profile menu set the
    // "theme-user-choice" flag, so their preference is preserved.
    const userExplicitlyChoseLight =
      stored === "light" && localStorage.getItem("theme-user-choice") === "1";
    if (!stored || (stored === "light" && !userExplicitlyChoseLight)) {
      localStorage.setItem("theme", "dark");
      return "dark";
    }
    return stored;
  });
  const [scopedLight, setScopedLightState] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(scopedLight ? "light" : theme);
    // The stored preference always remains the user's own choice.
    localStorage.setItem("theme", theme);
  }, [theme, scopedLight]);

  const setThemeWithFlag = useCallback((newTheme: Theme) => {
    // Mark that the user has made an explicit choice so we respect it on reload
    localStorage.setItem("theme-user-choice", "1");
    setTheme(newTheme);
  }, []);

  const setScopedLight = useCallback((on: boolean) => setScopedLightState(on), []);

  return (
    <ThemeProviderContext.Provider value={{ theme, setTheme: setThemeWithFlag, setScopedLight }}>
      {children}
    </ThemeProviderContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeProviderContext);
  if (context === undefined)
    throw new Error("useTheme must be used within a ThemeProvider");
  return context;
};
