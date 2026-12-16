import { OkurColors, OkurPalette } from '@/constants/okur-theme';
import { useThemeMode } from '@/context/theme-context';

export function useOkurTheme(): OkurPalette {
  const { mode } = useThemeMode();
  return OkurColors[mode];
}
