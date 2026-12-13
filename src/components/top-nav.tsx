import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Href, usePathname, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Logo } from '@/components/logo';
import { WIDE_BREAKPOINT } from '@/constants/okuboxd-theme';
import { useAuth } from '@/context/auth-context';
import { useThemeMode } from '@/context/theme-context';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';
import { triggerLogoSparkle } from '@/utils/logo-sparkle';

const THEME_SUN_ICON = require('../../assets/images/theme-sun.png');
const THEME_MOON_ICON = require('../../assets/images/theme-moon.png');

const NAV_ITEMS: { key: string; label: string; href: Href; match: (p: string) => boolean }[] = [
  { key: 'discover', label: 'Keşfet', href: '/(tabs)', match: (p) => p === '/' || p === '/index' },
  { key: 'library', label: 'Kitaplığım', href: '/(tabs)/library', match: (p) => p.startsWith('/library') },
  { key: 'blog', label: 'Blog', href: '/(tabs)/blog', match: (p) => p.startsWith('/blog') },
  { key: 'profile', label: 'Profil', href: '/(tabs)/profile', match: (p) => p.startsWith('/profile') },
];

const TAB_ROUTES = new Set(['/', '/index', '/library', '/blog', '/profile', '/search']);

export function TopNav() {
  const { width } = useWindowDimensions();
  const colors = useOkuboxdTheme();
  const { isDark, toggleMode } = useThemeMode();
  const { configured, session } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const isWide = width >= WIDE_BREAKPOINT;

  // On mobile, show compact branded header on main tab screens; detail/auth screens have their own back bars.
  if (!isWide) {
    if (!TAB_ROUTES.has(pathname)) return null;
    return (
      <SafeAreaView
        edges={['top']}
        style={[
          styles.mobileSafe,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}>
        <View style={styles.mobileBar}>
          <Pressable
            onPress={() => {
              triggerLogoSparkle();
              router.push('/(tabs)');
            }}
            hitSlop={6}>
            <Logo size={20} />
          </Pressable>

          <View style={styles.mobileRight}>
            {configured && !session ? (
              <Pressable
                onPress={() => router.push('/auth')}
                hitSlop={6}
                style={({ pressed }) => [
                  styles.mobileSignInBtn,
                  { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  pressed && { opacity: 0.75 },
                ]}>
                <Ionicons name="log-in-outline" size={14} color={colors.text} />
                <Text style={[styles.mobileSignInText, { color: colors.text }]}>Giriş</Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={toggleMode}
              hitSlop={8}
              accessibilityLabel={isDark ? 'Açık krem temaya geç' : 'Koyu kahve temaya geç'}
              style={({ pressed }) => [
                styles.themeBtn,
                pressed && { opacity: 0.75, transform: [{ scale: 0.94 }] },
              ]}>
              <Image
                source={isDark ? THEME_MOON_ICON : THEME_SUN_ICON}
                style={styles.themeIcon}
                contentFit="contain"
              />
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: colors.surface, borderBottomColor: colors.border },
      ]}>
      <View style={styles.inner}>
        <Pressable
          onPress={() => {
            triggerLogoSparkle();
            router.push('/(tabs)');
          }}
          onHoverIn={() => triggerLogoSparkle()}
          hitSlop={6}>
          <Logo size={24} />
        </Pressable>

        <View style={styles.centerNav} pointerEvents="box-none">
          <View style={styles.centerLinks}>
            {NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              return (
                <Pressable
                  key={item.key}
                  onPress={() => router.push(item.href)}
                  style={styles.navLink}
                  hitSlop={6}>
                  <Text
                    style={[
                      styles.navText,
                      { color: active ? colors.accent : colors.textSecondary },
                      active && styles.navTextActive,
                    ]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.right}>
          <Pressable
            onPress={() => router.push('/(tabs)/search')}
            hitSlop={8}
            accessibilityLabel="Kitap Ara"
            style={styles.iconBtn}>
            <Ionicons
              name="search"
              size={18}
              color={pathname.startsWith('/search') ? colors.accent : colors.textSecondary}
            />
          </Pressable>

          <Pressable
            onPress={toggleMode}
            hitSlop={8}
            accessibilityLabel={isDark ? 'Açık krem temaya geç' : 'Koyu kahve temaya geç'}
            style={({ pressed }) => [
              styles.themeBtn,
              pressed && { opacity: 0.75, transform: [{ scale: 0.94 }] },
            ]}>
            <Image
              source={isDark ? THEME_MOON_ICON : THEME_SUN_ICON}
              style={styles.themeIcon}
              contentFit="contain"
            />
          </Pressable>

          {configured && !session ? (
            <Pressable
              onPress={() => router.push('/auth')}
              style={({ pressed }) => [
                styles.logBtn,
                { backgroundColor: colors.surfaceElevated, borderWidth: 1, borderColor: colors.border },
                pressed && { opacity: 0.8 },
              ]}>
              <Ionicons name="log-in-outline" size={15} color={colors.text} />
              <Text style={[styles.logBtnText, { color: colors.text }]}>Giriş</Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => router.push('/(tabs)/search')}
            style={({ pressed }) => [
              styles.logBtn,
              { backgroundColor: colors.accent },
              pressed && { opacity: 0.85 },
            ]}>
            <Ionicons name="add" size={16} color={colors.onAccent} />
            <Text style={[styles.logBtnText, { color: colors.onAccent }]}>Kaydet</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mobileSafe: {
    borderBottomWidth: 1,
  },
  mobileBar: {
    height: 52,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mobileRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mobileSignInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 0,
    borderWidth: 1,
  },
  mobileSignInText: {
    fontSize: 13,
    fontWeight: '700',
  },

  bar: {
    width: '100%',
    height: 64,
    borderBottomWidth: 1,
    justifyContent: 'center',
  },
  inner: {
    width: '100%',
    height: '100%',
    position: 'relative',
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  centerNav: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 28,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  navLink: {
    paddingVertical: 6,
  },
  navText: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  navTextActive: {
    fontWeight: '800',
  },
  iconBtn: {
    padding: 4,
  },
  themeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeIcon: {
    width: 34,
    height: 34,
  },
  logBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 0,
  },
  logBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
});
