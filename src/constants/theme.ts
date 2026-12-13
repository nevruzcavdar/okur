/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#2A1E1B',
    background: '#F7F3EA',
    backgroundElement: '#EFE8DA',
    backgroundSelected: '#DDD2BE',
    textSecondary: '#5B4F43',
  },
  dark: {
    text: '#2A1E1B',
    background: '#F7F3EA',
    backgroundElement: '#EFE8DA',
    backgroundSelected: '#DDD2BE',
    textSecondary: '#5B4F43',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'EBGaramond_400Regular',
    display: 'EBGaramond_700Bold',
    serif: 'EBGaramond_400Regular',
    rounded: 'EBGaramond_500Medium',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'EBGaramond_400Regular',
    display: 'EBGaramond_700Bold',
    serif: 'EBGaramond_400Regular',
    rounded: 'EBGaramond_500Medium',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-book)',
    display: 'var(--font-book)',
    serif: 'var(--font-book)',
    rounded: 'var(--font-book)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
