import { Ionicons } from '@expo/vector-icons';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Href, usePathname, useRouter } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/logo';
import { WIDE_BREAKPOINT } from '@/constants/okuboxd-theme';
import { useAuth } from '@/context/auth-context';
import { useThemeMode } from '@/context/theme-context';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';
import { triggerLogoSparkle } from '@/utils/logo-sparkle';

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
  const { mode, isDark, toggleMode } = useThemeMode();
  const { configured, session } = useAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const isWide = width >= WIDE_BREAKPOINT;

  // On mobile, show compact centered translucent header on main tab screens; detail/auth screens have their own back bars.
  if (!isWide) {
    if (!TAB_ROUTES.has(pathname)) return null;
    const useNativeGlass = Platform.OS === 'ios' && isLiquidGlassAvailable();
    return (
      <View
        style={[
          styles.mobileHeaderOuter,
          {
            paddingTop: Math.max(insets.top, 4),
            borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(42, 30, 27, 0.08)',
            backgroundColor: useNativeGlass
              ? 'transparent'
              : isDark
                ? 'rgba(28, 20, 16, 0.72)'
                : 'rgba(252, 249, 242, 0.76)',
          },
          Platform.OS === 'web'
            ? ({ backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' } as any)
            : null,
        ]}>
        {useNativeGlass ? (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <GlassView
              style={StyleSheet.absoluteFill}
              glassEffectStyle="regular"
              colorScheme={mode}
            />
          </View>
        ) : null}

        <View style={styles.mobileBar}>
          <View style={styles.mobileCenterLogo} pointerEvents="box-none">
            <Pressable
              onPress={() => {
                triggerLogoSparkle();
                router.push('/(tabs)');
              }}
              hitSlop={6}>
              <Logo size={20} showMark={false} />
            </Pressable>
          </View>

          <View style={styles.mobileRight}>
            {configured && !session ? (
              <Pressable
                onPress={() => router.push('/auth')}
                hitSlop={6}
                style={({ pressed }) => [
                  styles.mobileSignInBtn,
                  {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(42,30,27,0.06)',
                    borderColor: isDark ? 'rgba(255,255,255,0.18)' : colors.border,
                  },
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
                { borderColor: colors.border },
                pressed && { opacity: 0.72 },
              ]}>
              <Ionicons
                name={isDark ? 'sunny-outline' : 'moon-outline'}
                size={16}
                color={colors.textSecondary}
              />
            </Pressable>
          </View>
        </View>
      </View>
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
          <Logo size={24} showMark={false} />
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
              { borderColor: colors.border },
              pressed && { opacity: 0.72 },
            ]}>
            <Ionicons
              name={isDark ? 'sunny-outline' : 'moon-outline'}
              size={17}
              color={colors.textSecondary}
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
  mobileHeaderOuter: {
    width: '100%',
    borderBottomWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  mobileBar: {
    position: 'relative',
    height: 48,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  mobileCenterLogo: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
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
    width: 32,
    height: 32,
    borderRadius: 0,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
