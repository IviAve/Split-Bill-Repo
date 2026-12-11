import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Localization from "expo-localization";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import bg from "./locales/bg.json";
import en from "./locales/en.json";

const LANGUAGE_STORAGE_KEY = "duvoro_language";

const deviceLanguage =
  Localization.getLocales()[0]?.languageCode;

const defaultLanguage =
  deviceLanguage === "bg" ? "bg" : "en";

const loadLanguage = async () => {
  try {
    const savedLanguage =
      await AsyncStorage.getItem(
        LANGUAGE_STORAGE_KEY
      );

    if (
      savedLanguage === "bg" ||
      savedLanguage === "en"
    ) {
      await i18n.changeLanguage(
        savedLanguage
      );
    }
  } catch (error) {
    console.log(
      "Error loading language:",
      error
    );
  }
};

i18n
  .use(initReactI18next)
  .init({
    compatibilityJSON: "v4",

    lng: defaultLanguage,

    fallbackLng: "en",

    resources: {
      bg: {
        translation: bg,
      },
      en: {
        translation: en,
      },
    },

    interpolation: {
      escapeValue: false,
    },
  });

loadLanguage();

export const changeLanguage = async (
  language: "bg" | "en"
) => {
  try {
    await i18n.changeLanguage(language);

    await AsyncStorage.setItem(
      LANGUAGE_STORAGE_KEY,
      language
    );
  } catch (error) {
    console.log(
      "Error changing language:",
      error
    );
  }
};

export default i18n;