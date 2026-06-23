import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { I18nManager, Platform } from 'react-native';
import { getItem, setItem } from '@/utils/storage';
import { en, TranslationKey } from '@/locales/en';
import { ar } from '@/locales/ar';

export type Lang = 'en' | 'ar';

const LANGUAGE_KEY = 'glucora_language';

interface LanguageContextValue {
  lang: Lang;
  isRTL: boolean;
  setLang: (lang: Lang) => Promise<void>;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const translations: Record<Lang, Record<TranslationKey, string>> = { en, ar };

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');

  useEffect(() => {
    getItem<Lang>(LANGUAGE_KEY).then(saved => {
      if (saved && (saved === 'en' || saved === 'ar')) {
        setLangState(saved);
        if (Platform.OS !== 'web') {
          I18nManager.forceRTL(saved === 'ar');
        }
      }
    });
  }, []);

  const setLang = async (newLang: Lang) => {
    setLangState(newLang);
    await setItem(LANGUAGE_KEY, newLang);
    if (Platform.OS !== 'web') {
      I18nManager.forceRTL(newLang === 'ar');
    }
  };

  const t = (key: TranslationKey): string => {
    return translations[lang][key] ?? translations.en[key] ?? key;
  };

  const isRTL = lang === 'ar';

  return (
    <LanguageContext.Provider value={{ lang, isRTL, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
