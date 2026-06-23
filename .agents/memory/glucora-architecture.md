---
name: Glucora Architecture
description: Key decisions and structure for the Glucora diabetes management Expo app
---

**Stack:** Expo + React Native + AsyncStorage only (no backend)
**Demo credentials:** alex@example.com / password123
**Artifact slug:** mobile, previewPath `/`
**Workflow:** `artifacts/mobile: expo`

## Context providers (must wrap in this order in _layout.tsx)
ThemeProvider → LanguageProvider → AuthProvider → DataProvider

## Key files
- `context/ThemeContext.tsx` — light/dark/system stored in AsyncStorage at `glucora_theme`
- `context/LanguageContext.tsx` — en/ar, RTL via I18nManager, stored at `glucora_language`
- `hooks/useColors.ts` — reads from ThemeContext (not useColorScheme directly)
- `utils/insights.ts` — all AI logic: generateInsights, generateEarlyWarnings, calculateHealthScore, analyzeSymptomPatterns, generateCoachMessage
- `locales/en.ts` — source of truth + exports `TranslationKey` type
- `locales/ar.ts` — imports TranslationKey, must stay in sync with en.ts

## Screens registered in _layout.tsx Stack
- (tabs): dashboard, glucose, medications, journal, more
- Stack: predictions, analytics, timeline, settings, intelligence, goals, meals, weekly-report, qol, coach

## DataContext keys (STORAGE_KEYS)
glucoseReadings, medications, medicationLogs, journalEntries, notifications, meals, goals, qol_entries, theme, language, large_text, high_contrast

## i18n approach
No react-i18next. Custom LanguageContext with flat translation objects en/ar. Use `const { t } = useLanguage()` in components. RTL: I18nManager.forceRTL() on native, manual style on web.

## Health score formula
TIR×0.40 + adherence×0.25 + sleep×0.15 + exercise×0.10 + symptomFree×0.10

**Why:** Weighted to emphasize TIR (most clinical relevant) while rewarding lifestyle factors.

## SVG in React Native
Use `import Svg, { Circle } from 'react-native-svg'` — NOT lowercase `<svg>` JSX which only works on web. Intelligence Center uses ScoreRing component with Svg.
