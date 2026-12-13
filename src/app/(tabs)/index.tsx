import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookGridCard } from '@/components/book-card';
import { CommunityFeedSidebar } from '@/components/community-feed-sidebar';
import { MobileBookClubStrip } from '@/components/right-home-sidebar';
import { SpiralLoader } from '@/components/spiral-loader';
import { PAGE_MAX_WIDTH, WIDE_BREAKPOINT } from '@/constants/okuboxd-theme';
import { Fonts } from '@/constants/theme';
import { useLibrary } from '@/context/library-context';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';
import { DISCOVER_CATEGORIES, fetchCategoryBooks } from '@/services/book-api';
import { cacheBooks } from '@/services/book-cache';
import { Book } from '@/types/book';
import { triggerLogoSparkle } from '@/utils/logo-sparkle';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

function SectionHeader({
  title,
  subtitle,
  onRefresh,
  refreshing,
}: {
  title: string;
  subtitle?: string;
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  const colors = useOkuboxdTheme();
  const [spinVal] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!refreshing) {
      spinVal.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(spinVal, {
        toValue: 1,
        duration: 700,
        easing: Easing.linear,
        useNativeDriver: USE_NATIVE_DRIVER,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [refreshing, spinVal]);

  const spinRotate = spinVal.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={[styles.sectionHeader, { borderBottomColor: colors.border }]}>
      <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: Fonts?.display }]}>
        {title}
      </Text>
      <View style={styles.sectionRightRow}>
        {subtitle ? (
          <Text style={[styles.sectionSub, { color: colors.textMuted }]}>{subtitle}</Text>
        ) : null}
        {onRefresh ? (
          <Pressable
            onPress={() => {
              triggerLogoSparkle();
              onRefresh();
            }}
            disabled={refreshing}
            hitSlop={8}
            style={({ pressed }) => [styles.refreshBtn, pressed && { opacity: 0.6 }]}
            accessibilityLabel="Yenile">
            <Animated.View style={{ transform: [{ rotate: spinRotate }] }}>
              <Ionicons name="refresh" size={17} color={colors.accent} />
            </Animated.View>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function Rail({
  books,
  cardWidth,
  staggerKey,
}: {
  books: Book[];
  cardWidth: number;
  staggerKey?: string;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.railContent}>
      {books.map((book, idx) => (
        <BookGridCard
          key={staggerKey ? `${staggerKey}-${book.id}` : book.id}
          book={book}
          width={cardWidth}
          entranceDelay={staggerKey ? Math.min(idx, 8) * 35 : undefined}
        />
      ))}
    </ScrollView>
  );
}

export default function HomeScreen() {
  const colors = useOkuboxdTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { logs, stats } = useLibrary();

  const [selectedCategory, setSelectedCategory] = useState(DISCOVER_CATEGORIES[0].id);
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isWide = width >= WIDE_BREAKPOINT;
  const showLeftSidebar = (width - PAGE_MAX_WIDTH) / 2 >= 235;
  const cardWidth = useMemo(() => (isWide ? 148 : 108), [isWide]);
  const gridCardWidth = useMemo(() => {
    const container = Math.min(width, PAGE_MAX_WIDTH) - 32;
    return Math.max(120, Math.floor((container - 14 * 4) / 5));
  }, [width]);

  const recentlyRead = useMemo(
    () =>
      Object.values(logs)
        .filter((l) => l.shelf === 'read')
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 12)
        .map((l) => l.book),
    [logs]
  );
  const readingList = useMemo(
    () =>
      Object.values(logs)
        .filter((l) => l.shelf === 'want_to_read')
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 12)
        .map((l) => l.book),
    [logs]
  );
  const favorites = useMemo(
    () =>
      Object.values(logs)
        .filter((l) => l.isFavorite)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 12)
        .map((l) => l.book),
    [logs]
  );

  const requestId = useRef(0);

  const loadCategory = useCallback(async (categoryId: string, refresh = false) => {
    const category = DISCOVER_CATEGORIES.find((c) => c.id === categoryId) ?? DISCOVER_CATEGORIES[0];
    const current = ++requestId.current;

    if (refresh) {
      setIsRefreshing(true);
      triggerLogoSparkle();
    } else {
      setIsLoading(true);
    }
    setErrorMsg(null);

    try {
      const results = await fetchCategoryBooks(category, { force: refresh });
      if (current !== requestId.current) return;
      cacheBooks(results);
      setBooks(results);
      if (refresh) setRefreshTick((t) => t + 1);
    } catch {
      if (current !== requestId.current) return;
      setBooks([]);
      setErrorMsg('Kitaplar yüklenirken bağlantı hatası oluştu. İnternet bağlantını kontrol et.');
    } finally {
      if (current === requestId.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    const current = ++requestId.current;
    fetchCategoryBooks(DISCOVER_CATEGORIES[0])
      .then((results) => {
        if (current !== requestId.current) return;
        cacheBooks(results);
        setBooks(results);
      })
      .catch(() => {
        if (current !== requestId.current) return;
        setErrorMsg('Kitaplar yüklenirken bağlantı hatası oluştu. İnternet bağlantını kontrol et.');
      })
      .finally(() => {
        if (current === requestId.current) setIsLoading(false);
      });
  }, []);

  const handleSelectCategory = (categoryId: string) => {
    setSelectedCategory(categoryId);
    triggerLogoSparkle();
    void loadCategory(categoryId);
  };

  const hasActivity = stats.totalRead > 0 || stats.totalWantToRead > 0 || stats.totalFavorites > 0;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={[]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void loadCategory(selectedCategory, true)}
            tintColor={colors.accent}
          />
        }>
        {/* Popular / discover rail with category filters */}
        <SectionHeader
          title="Popüler Kitaplar"
          onRefresh={() => void loadCategory(selectedCategory, true)}
          refreshing={isRefreshing}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[
            styles.categoriesContent,
            isWide && styles.categoriesContentWide,
          ]}>
          {DISCOVER_CATEGORIES.map((cat) => {
            const active = cat.id === selectedCategory;
            return (
              <Pressable
                key={cat.id}
                onPress={() => handleSelectCategory(cat.id)}
                style={({ pressed }) => [
                  styles.categoryChip,
                  active && { borderBottomWidth: 2, borderBottomColor: colors.accent },
                  pressed && { opacity: 0.65 },
                ]}>
                <Text
                  style={[
                    styles.categoryText,
                    { color: active ? colors.accent : colors.textSecondary },
                    active && styles.categoryTextActive,
                  ]}>
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {isLoading ? (
          <View style={styles.center}>
            <SpiralLoader size={52} color={colors.accent} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
              Kitaplar getiriliyor...
            </Text>
          </View>
        ) : errorMsg ? (
          <View style={styles.center}>
            <Ionicons name="cloud-offline-outline" size={38} color={colors.textMuted} />
            <Text style={[styles.errorText, { color: colors.textSecondary }]}>{errorMsg}</Text>
            <Pressable
              onPress={() => void loadCategory(selectedCategory, true)}
              style={[styles.retryBtn, { backgroundColor: colors.accent }]}>
              <Text style={[styles.retryText, { color: colors.onAccent }]}>Tekrar Dene</Text>
            </Pressable>
          </View>
        ) : books.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            Bu kategoride kitap bulunamadı.
          </Text>
        ) : isWide ? (
          <View style={styles.wideGrid}>
            {books.map((book, idx) => (
              <BookGridCard
                key={`${selectedCategory}-${refreshTick}-${book.id}`}
                book={book}
                width={gridCardWidth}
                entranceDelay={Math.min(idx, 10) * 35}
              />
            ))}
          </View>
        ) : (
          <Rail
            books={books}
            cardWidth={cardWidth}
            staggerKey={`${selectedCategory}-${refreshTick}`}
          />
        )}

        {/* Personal rails */}
        {recentlyRead.length > 0 ? (
          <>
            <SectionHeader title="Son Okudukların" subtitle={`${stats.totalRead} kitap`} />
            <Rail books={recentlyRead} cardWidth={cardWidth} />
          </>
        ) : null}

        {readingList.length > 0 ? (
          <>
            <SectionHeader title="Okuma Listen" subtitle={`${stats.totalWantToRead} kitap`} />
            <Rail books={readingList} cardWidth={cardWidth} />
          </>
        ) : null}

        {favorites.length > 0 ? (
          <>
            <SectionHeader title="Favorilerin" subtitle={`${stats.totalFavorites} kitap`} />
            <Rail books={favorites} cardWidth={cardWidth} />
          </>
        ) : null}

        {!hasActivity ? (
          <Pressable
            onPress={() => router.push('/(tabs)/search')}
            style={[styles.cta, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="sparkles-outline" size={20} color={colors.accent} />
            <Text style={[styles.ctaText, { color: colors.text }]}>
              İlk kitabını bulmak için ara
            </Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
        {!showLeftSidebar ? (
          <>
            <MobileBookClubStrip />
            <View style={styles.inlineCommunityWrap}>
              <CommunityFeedSidebar />
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  inlineCommunityWrap: {
    marginHorizontal: 16,
    marginTop: 22,
  },
  scrollContent: {
    paddingTop: 12,
    paddingBottom: 32,
    width: '100%',
    maxWidth: PAGE_MAX_WIDTH,
    alignSelf: 'center',
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginTop: 6,
    marginBottom: 10,
    paddingBottom: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', letterSpacing: 0.2 },
  sectionRightRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sectionSub: { fontSize: 13.5, fontWeight: '600' },
  refreshBtn: { alignItems: 'center', justifyContent: 'center', padding: 2 },

  categoriesContent: { paddingHorizontal: 16, paddingBottom: 14, gap: 14 },
  categoriesContentWide: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: 10,
  },
  categoryChip: {
    paddingVertical: 4,
    paddingHorizontal: 1,
  },
  categoryText: { fontSize: 14, fontWeight: '700' },
  categoryTextActive: { fontWeight: '800' },

  railContent: { paddingHorizontal: 16, gap: 10 },
  wideGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 14,
  },

  center: { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  loadingText: { fontSize: 14 },
  errorText: { fontSize: 14, textAlign: 'center' },
  emptyText: { fontSize: 13, paddingHorizontal: 16, fontStyle: 'italic' },
  retryBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
  retryText: { fontWeight: '700', fontSize: 14 },

  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 24,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  ctaText: { flex: 1, fontSize: 14, fontWeight: '700' },
});
