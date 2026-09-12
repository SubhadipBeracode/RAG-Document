import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  Appearance,
  useColorScheme,
} from "react-native";

import {
  lightTheme,
  darkTheme,
} from "../constants/theme";

const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const systemScheme = useColorScheme();

  const [themeMode, setThemeMode] = useState(
    systemScheme === "dark" ? "dark" : "light"
  );

  useEffect(() => {
    if (themeMode === "system") {
      const currentScheme = Appearance.getColorScheme();

      setThemeMode(
        currentScheme === "dark" ? "dark" : "light"
      );
    }
  }, [systemScheme]);

  const isDark = themeMode === "dark";

  const theme = isDark ? darkTheme : lightTheme;

  const toggleTheme = () => {
    setThemeMode((current) =>
      current === "dark" ? "light" : "dark"
    );
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        colors: theme.colors,
        themeMode,
        isDark,
        setThemeMode,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      "useTheme must be used inside ThemeProvider"
    );
  }

  return context;
};