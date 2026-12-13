import { OkuboxdColors, OkuboxdPalette } from '@/constants/okuboxd-theme';
import { useThemeMode } from '@/context/theme-context';

export function useOkuboxdTheme(): OkuboxdPalette {
  const { mode } = useThemeMode();
  return OkuboxdColors[mode];
}
