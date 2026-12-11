import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useEffect,
  useState,
} from "react";
import { useColorScheme } from "react-native";

import { AppColors } from "./colors";
import { darkColors } from "./dark";
import { lightColors } from "./light";

export type ThemeMode =
  | "light"
  | "dark"
  | "system";

type ThemeContextType = {
  colors: AppColors;
  isDark: boolean;
  themeMode: ThemeMode;
  setThemeMode: (
    mode: ThemeMode
  ) => void;
};

export const ThemeContext =
  createContext<
    ThemeContextType | undefined
  >(undefined);

const THEME_STORAGE_KEY =
  "duvoro_theme";

export function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const systemScheme =
    useColorScheme();

  const [themeMode, setThemeModeState] =
    useState<ThemeMode>("system");

  /*
   * Зареждаме запазената тема
   */
  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme =
          await AsyncStorage.getItem(
            THEME_STORAGE_KEY
          );

        if (
          savedTheme === "light" ||
          savedTheme === "dark" ||
          savedTheme === "system"
        ) {
          setThemeModeState(
            savedTheme
          );
        }
      } catch (error) {
        console.log(
          "Error loading theme:",
          error
        );
      }
    };

    loadTheme();
  }, []);

  /*
   * Променяме и запазваме темата
   */
  const setThemeMode = (
    mode: ThemeMode
  ) => {
    setThemeModeState(mode);

    AsyncStorage.setItem(
      THEME_STORAGE_KEY,
      mode
    ).catch((error) => {
      console.log(
        "Error saving theme:",
        error
      );
    });
  };

  const isDark =
    themeMode === "dark"
      ? true
      : themeMode === "light"
        ? false
        : systemScheme === "dark";

  const colors = isDark
    ? darkColors
    : lightColors;

  return (
    <ThemeContext.Provider
      value={{
        colors,
        isDark,
        themeMode,
        setThemeMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}
