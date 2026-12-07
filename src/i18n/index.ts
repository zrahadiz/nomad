import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { Platform } from "react-native";

import en from "./locales/en.json";
import id from "./locales/id.json";

export type AppLanguage = "en" | "id";

const LANGUAGE_STORAGE_KEY = "nomad.language";

const resources = {
  en: {
    translation: en,
  },
  id: {
    translation: id,
  },
};

const deviceLanguage = getLocales()[0]?.languageCode;

const initialLanguage: AppLanguage = deviceLanguage === "id" ? "id" : "en";

/* -------------------------------------------------------------------------- */
/* Language storage                                                            */
/* -------------------------------------------------------------------------- */

async function getSavedLanguage(): Promise<string | null> {
  if (Platform.OS === "web") {
    if (typeof window === "undefined") return null;

    return window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  }

  return AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
}

async function saveLanguage(language: AppLanguage): Promise<void> {
  if (Platform.OS === "web") {
    if (typeof window === "undefined") return;

    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    return;
  }

  await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language);
}

/* -------------------------------------------------------------------------- */
/* Initialization                                                              */
/* -------------------------------------------------------------------------- */

const i18nInitialization = i18n.use(initReactI18next).init({
  resources,
  lng: initialLanguage,
  fallbackLng: "en",
  supportedLngs: ["en", "id"],
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

export const i18nReady = (async () => {
  await i18nInitialization;

  const savedLanguage = await getSavedLanguage();

  const language: AppLanguage =
    savedLanguage === "en" || savedLanguage === "id"
      ? savedLanguage
      : initialLanguage;

  if (i18n.language !== language) {
    await i18n.changeLanguage(language);
  }
})();

/* -------------------------------------------------------------------------- */
/* Change language                                                             */
/* -------------------------------------------------------------------------- */

export const changeAppLanguage = async (language: AppLanguage) => {
  await i18nReady;
  await i18n.changeLanguage(language);
  await saveLanguage(language);
};

export default i18n;
