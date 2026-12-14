import '@/global.css';

import { EagleLake_400Regular, useFonts } from '@expo-google-fonts/eagle-lake';
import {
  EBGaramond_400Regular,
  EBGaramond_500Medium,
  EBGaramond_600SemiBold,
  EBGaramond_700Bold,
} from '@expo-google-fonts/eb-garamond';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, usePathname, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AiAssistantWidget } from '@/components/ai-assistant';
import { CommunityFeedSidebar } from '@/components/community-feed-sidebar';
import { RightHomeSidebar } from '@/components/right-home-sidebar';
import { TopNav } from '@/components/top-nav';
import { PAGE_MAX_WIDTH } from '@/constants/okuboxd-theme';
import { AuthProvider, useAuth } from '@/context/auth-context';
import { LibraryProvider, useLibrary } from '@/context/library-context';
import { ThemeModeProvider, useThemeMode } from '@/context/theme-context';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';

void SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const colors = useOkuboxdTheme();
  const { isDark } = useThemeMode();
  const { isLoaded } = useLibrary();
  const { configured, isReady, session } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const [fontsLoaded, fontError] = useFonts({
    EagleLake_400Regular,
    EBGaramond_400Regular,
    EBGaramond_500Medium,
    EBGaramond_600SemiBold,
    EBGaramond_700Bold,
  });

  // Protected route guard: when Supabase Auth is configured, `/settings` requires sign-in,
  // and signed-in users visiting `/auth` are redirected to their profile.
  useEffect(() => {
    if (!configured || !isReady) return;
    const isProtected = pathname === '/settings' || pathname.startsWith('/settings/');
    if (isProtected && !session) {
      router.replace('/auth');
    } else if (pathname === '/auth' && session) {
      router.replace('/(tabs)/profile');
    }
  }, [configured, isReady, session, pathname, router]);

  const isHome = pathname === '/' || pathname === '/index';
  const leftMargin = Math.max(0, (width - PAGE_MAX_WIDTH) / 2);
  const showLeftSidebar = isHome && leftMargin >= 235;
  const sidebarWidth = Math.min(264, Math.max(216, Math.floor(leftMargin - 20)));
  const sidebarLeft = Math.max(12, Math.min(20, Math.floor((leftMargin - sidebarWidth) / 2)));

  useEffect(() => {
    if (isLoaded && (fontsLoaded || fontError)) {
      void SplashScreen.hideAsync();
    }
  }, [isLoaded, fontsLoaded, fontError]);

  const baseTheme = isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      primary: colors.accent,
    },
  };

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <TopNav />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
            headerShadowVisible: false,
            gestureEnabled: true,
            animation: 'fade_from_bottom',
            contentStyle: { backgroundColor: colors.background },
          }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="auth" options={{ headerShown: false }} />
          <Stack.Screen name="privacy" options={{ headerShown: false }} />
          <Stack.Screen name="book/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="author/[name]" options={{ headerShown: false }} />
          <Stack.Screen name="movement/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="settings" options={{ headerShown: false }} />
          <Stack.Screen name="user/[username]" options={{ headerShown: false }} />
        </Stack>
        <AiAssistantWidget />
        {showLeftSidebar ? (
          <>
            <View
              style={[
                styles.leftActivityRail,
                { left: sidebarLeft, width: sidebarWidth },
              ]}>
              <CommunityFeedSidebar maxHeight={Math.max(400, height - 100)} />
            </View>
            <View
              style={[
                styles.rightSidebarRail,
                { right: sidebarLeft, width: sidebarWidth },
              ]}>
              <RightHomeSidebar maxHeight={Math.max(400, height - 180)} />
            </View>
          </>
        ) : null}
      </View>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, position: 'relative' },
  leftActivityRail: {
    position: 'absolute',
    top: 84,
    bottom: 16,
    zIndex: 20,
  },
  rightSidebarRail: {
    position: 'absolute',
    top: 84,
    bottom: 96,
    zIndex: 20,
  },
});

export default function RootLayout() {
  return (
    <ThemeModeProvider>
      <AuthProvider>
        <LibraryProvider>
          <RootNavigator />
        </LibraryProvider>
      </AuthProvider>
    </ThemeModeProvider>
  );
}
