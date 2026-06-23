import AsyncStorage from '@react-native-async-storage/async-storage';

export const STORAGE_KEYS = {
  USER_PROFILE: 'glucora_user_profile',
  IS_AUTHENTICATED: 'glucora_is_authenticated',
  GLUCOSE_READINGS: 'glucora_glucose_readings',
  MEDICATIONS: 'glucora_medications',
  MEDICATION_LOGS: 'glucora_medication_logs',
  JOURNAL_ENTRIES: 'glucora_journal_entries',
  NOTIFICATIONS: 'glucora_notifications',
  SEED_DONE: 'glucora_seed_done',
  MEALS: 'glucora_meals',
  GOALS: 'glucora_goals',
  QOL_ENTRIES: 'glucora_qol_entries',
  THEME: 'glucora_theme',
  LANGUAGE: 'glucora_language',
  LARGE_TEXT: 'glucora_large_text',
  HIGH_CONTRAST: 'glucora_high_contrast',
};

export async function getItem<T>(key: string): Promise<T | null> {
  try {
    const value = await AsyncStorage.getItem(key);
    if (value === null) return null;
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

export async function setItem<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export async function removeItem(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}
