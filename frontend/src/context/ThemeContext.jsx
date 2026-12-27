import { createContext, useContext, useEffect, useState } from "react";

const ThemeContext = createContext();

const STORAGE_KEY = "prepwise-theme";
const SNOW_STORAGE_KEY = "prepwise-snow";

const getInitialTheme = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch (e) {
    // ignore storage errors
  }
  return "dark";
};

const getInitialSnow = () => {
  try {
    const saved = localStorage.getItem(SNOW_STORAGE_KEY);
    if (saved === "true") return true;
    if (saved === "false") return false;
  } catch (e) {
    // ignore storage errors
  }
  return true;
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(getInitialTheme);
  const [snowEnabled, setSnowEnabled] = useState(getInitialSnow);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = theme;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (e) {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(SNOW_STORAGE_KEY, String(snowEnabled));
    } catch (e) {
      // ignore storage errors
    }
  }, [snowEnabled]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const toggleSnow = () => {
    setSnowEnabled((prev) => !prev);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        isDark: theme === "dark",
        snowEnabled,
        setSnowEnabled,
        toggleSnow,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);

