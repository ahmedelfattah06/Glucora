import colors from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";

type ThemePalette = typeof colors.light;

export function useColors() {
  const { effectiveScheme, highContrast } = useTheme();
  const palette: ThemePalette =
    effectiveScheme === "dark" && "dark" in colors
      ? colors.dark
      : colors.light;

  if (highContrast) {
    const base = { ...palette, radius: colors.radius };
    if (effectiveScheme === 'dark') {
      return { ...base, foreground: '#FFFFFF', mutedForeground: '#CBD5E1', card: '#0A0A0A', border: '#374151' };
    } else {
      return { ...base, foreground: '#000000', mutedForeground: '#374151', card: '#FFFFFF', border: '#6B7280' };
    }
  }

  return { ...palette, radius: colors.radius };
}
