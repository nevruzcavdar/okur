import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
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
import { BookSkeletonRail } from '@/components/book-skeleton';
import { CommunityFeedSidebar } from '@/components/community-feed-sidebar';
import { MobileBookClubStrip } from '@/components/right-home-sidebar';
import { PAGE_MAX_WIDTH, WIDE_BREAKPOINT } from '@/constants/okur-theme';
import { Fonts } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useLibrary } from '@/context/library-context';
import {
  FEATURED_AUTHORS,
  fetchAuthorSummary,
  LITERARY_MOVEMENTS,
} from '@/data/discover-editorial';
import { useOkurTheme } from '@/hooks/use-okur-theme';
import { DISCOVER_CATEGORIES, fetchCategoryBooks } from '@/services/book-api';
import { cacheBooks } from '@/services/book-cache';
import { friendsPicks, LogEvent, Work } from '@/services/kitap-kesfet';
import { fetchFriendsActivity, FriendActivity, getFriendships } from '@/services/social';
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
  const colors = useOkurTheme();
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
  const colors = useOkurTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { userId } = useAuth();
  const { logs } = useLibrary();

  const [selectedCategory, setSelectedCategory] = useState(DISCOVER_CATEGORIES[0].id);
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [authorImages, setAuthorImages] = useState<Record<string, string>>({});
  const [movementIdx, setMovementIdx] = useState(0);
  const [friendsActivity, setFriendsActivity] = useState<FriendActivity[]>([]);
  const [mountNow] = useState(() => Date.now());

  const isWide = width >= WIDE_BREAKPOINT;
  const showLeftSidebar = (width - PAGE_MAX_WIDTH) / 2 >= 235;
  const cardWidth = useMemo(() => (isWide ? 132 : 98), [isWide]);
  const gridCardWidth = useMemo(() => {
    const container = Math.min(width, PAGE_MAX_WIDTH) - 32;
    return Math.max(112, Math.floor((container - 12 * 5) / 6));
  }, [width]);

  const friendsRecentBooks = useMemo(() => {
    const readItems = friendsActivity
      .filter((item) => item.log.shelf === 'read' && item.log.book?.coverUrl)
      .sort((a, b) => b.log.updatedAt.localeCompare(a.log.updatedAt));
    const seen = new Set<string>();
    const out: Book[] = [];
    for (const item of readItems) {
      if (seen.has(item.log.book.id)) continue;
      seen.add(item.log.book.id);
      out.push(item.log.book);
      if (out.length >= 12) break;
    }
    return out;
  }, [friendsActivity]);

  const friendsPopularBooks = useMemo(() => {
    if (friendsActivity.length === 0) return [];
    const byId = new Map<string, Book>();
    const works: Work[] = [];
    const events: LogEvent[] = [];
    const friendIds = new Set<string>();

    for (const item of friendsActivity) {
      const fid = item.profile.id;
      const b = item.log.book;
      if (!b?.id) continue;
      friendIds.add(fid);
      if (!byId.has(b.id)) {
        byId.set(b.id, b);
        works.push({
          id: b.id,
          title: b.title,
          authors: b.authors,
          firstPublishDate: b.publishYear ? String(b.publishYear) : undefined,
          subjects: b.subjects ?? [],
          language: b.language,
          ratingSum: 0,
          ratingCount: 0,
          logCount: 1,
          editions: [],
        });
      }
      events.push({
        userId: fid,
        workId: b.id,
        type: item.log.isFavorite ? 'like' : item.log.shelf === 'read' ? 'read' : 'want',
        rating: item.log.rating,
        at: Date.parse(item.log.updatedAt) || mountNow,
      });
    }

    for (const myLog of Object.values(logs)) {
      if (myLog.shelf === 'read') {
        events.push({
          userId: userId ?? 'me',
          workId: myLog.book.id,
          type: 'read',
          rating: myLog.rating,
          at: Date.parse(myLog.updatedAt) || mountNow,
        });
      }
    }

    const picks = friendsPicks({ works, events, now: mountNow, userId: userId ?? 'me', friendIds }, { limit: 12 });
    return picks
      .map((p) => byId.get(p.work.id))
      .filter((b): b is Book => Boolean(b));
  }, [friendsActivity, logs, mountNow, userId]);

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
    } catch (err) {
      if (current !== requestId.current) return;
      console.error('Discover load error:', err);
      setBooks([]);
      setErrorMsg('Kitaplar şu anda yüklenemedi. Lütfen birazdan tekrar dene.');
    } finally {
      if (current === requestId.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
    return () => {
      // Unmount cleanup not needed for initial mount
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all(
      FEATURED_AUTHORS.map(async (author) => {
        const res = await fetchAuthorSummary(author.wikiTitle, controller.signal);
        return [author.name, res.imageUrl] as const;
      })
    )
      .then((entries) => {
        if (controller.signal.aborted) return;
        const map: Record<string, string> = {};
        for (const [name, url] of entries) {
          if (url) map[name] = url;
        }
        setAuthorImages(map);
      })
      .catch(() => {
        // Ignore portrait fetch failures; monogram fallback is shown
      });
    return () => controller.abort();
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
    return () => {
      // Unmount cleanup not needed for initial mount
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all(
      FEATURED_AUTHORS.map(async (author) => {
        const res = await fetchAuthorSummary(author.wikiTitle, controller.signal);
        return [author.name, res.imageUrl] as const;
      })
    )
      .then((entries) => {
        if (controller.signal.aborted) return;
        const map: Record<string, string> = {};
        for (const [name, url] of entries) {
          if (url) map[name] = url;
        }
        setAuthorImages(map);
      })
      .catch(() => {
        // Ignore portrait fetch failures; monogram fallback is shown
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    getFriendships(userId)
      .then((friendships) => {
        const accepted = friendships
          .filter((f) => f.status === 'accepted')
          .map((f) => f.profile);
        if (accepted.length === 0) return [];
        return fetchFriendsActivity(accepted, 40);
      })
      .then((items) => {
        if (!active) return;
        cacheBooks(items.map((i) => i.log.book));
        setFriendsActivity(items);
      })
      .catch(() => {
        // Ignore transient network errors
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const handleSelectCategory = (categoryId: string) => {
    setSelectedCategory(categoryId);
    triggerLogoSparkle();
    void loadCategory(categoryId);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={[]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, !isWide && styles.scrollContentMobile]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void loadCategory(selectedCategory, true)}
            tintColor={colors.accent}
            colors={[colors.accent]}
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
          <BookSkeletonRail cardWidth={isWide ? gridCardWidth : 104} count={isWide ? 5 : 4} />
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
            {books.slice(0, 12).map((book, idx) => (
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

        {/* Önerilen Yazarlar (Yuvarlak Portreler) */}
        <SectionHeader title="Önerilen Yazarlar" subtitle="Portreye dokun" />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.authorsRail}>
          {FEATURED_AUTHORS.map((author) => {
            const img = authorImages[author.name];
            return (
              <Pressable
                key={author.name}
                onPress={() =>
                  router.push({
                    pathname: '/author/[name]',
                    params: { name: encodeURIComponent(author.name) },
                  })
                }
                style={({ pressed }) => [
                  styles.authorItem,
                  isWide && styles.authorItemWide,
                  pressed && { opacity: 0.72 },
                ]}>
                {img ? (
                  <Image
                    source={{ uri: img }}
                    style={[
                      styles.authorCircle,
                      isWide && styles.authorCircleWide,
                      { borderColor: colors.border, backgroundColor: colors.surfaceElevated },
                    ]}
                    contentFit="cover"
                    transition={220}
                  />
                ) : (
                  <View
                    style={[
                      styles.authorCircle,
                      isWide && styles.authorCircleWide,
                      styles.authorFallback,
                      { borderColor: colors.border, backgroundColor: colors.surfaceElevated },
                    ]}>
                    <Text style={[styles.authorInitial, { color: colors.accent, fontFamily: Fonts?.display }]}>
                      {author.name.charAt(0)}
                    </Text>
                  </View>
                )}
                <Text numberOfLines={1} style={[styles.authorName, { color: colors.text }]}>
                  {author.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Akımları & Koleksiyonları Keşfedin */}
        <SectionHeader title="Akımları Keşfedin" />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => {
            const cardW = isWide ? 290 : Math.min(286, width - 48);
            const idx = Math.round(e.nativeEvent.contentOffset.x / (cardW + 12));
            setMovementIdx(Math.max(0, Math.min(LITERARY_MOVEMENTS.length - 1, idx)));
          }}
          contentContainerStyle={styles.movementsRail}>
          {LITERARY_MOVEMENTS.map((mv, idx) => (
            <Pressable
              key={mv.id}
              onPress={() => {
                setMovementIdx(idx);
                router.push({ pathname: '/movement/[id]', params: { id: mv.id } });
              }}
              style={({ pressed }) => [
                styles.movementCard,
                {
                  width: isWide ? 290 : Math.min(286, width - 48),
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
                pressed && { opacity: 0.85 },
              ]}>
              <View style={[styles.movementBanner, { backgroundColor: mv.accentHex }]}>
                <Text style={styles.movementTag}>{mv.tag}</Text>
                <Text style={[styles.movementTitle, { fontFamily: Fonts?.display }]}>
                  {mv.title}
                </Text>
              </View>
              <Text numberOfLines={2} style={[styles.movementDesc, { color: colors.textSecondary }]}>
                {mv.description}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.dotsRow}>
          {LITERARY_MOVEMENTS.map((mv, idx) => (
            <View
              key={mv.id}
              style={[
                styles.dot,
                {
                  backgroundColor: idx === movementIdx ? colors.accent : colors.border,
                  width: idx === movementIdx ? 16 : 6,
                },
              ]}
            />
          ))}
        </View>

        {/* Social rails: Arkadaşlarımın Son Okudukları (by date) + Arkadaşlarım Arasında Popüler (friendsPicks) */}
        <SectionHeader
          title="Arkadaşlarımın Son Okudukları"
          subtitle={friendsRecentBooks.length > 0 ? 'Tarihe göre' : 'Topluluk seçkisi'}
        />
        {friendsRecentBooks.length > 0 ? (
          <Rail books={friendsRecentBooks} cardWidth={cardWidth} />
        ) : books.length > 12 ? (
          <>
            <Rail books={books.slice(12, 22)} cardWidth={cardWidth} />
            <Pressable
              onPress={() => router.push('/(tabs)/profile')}
              style={[styles.cta, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Ionicons name="people-outline" size={18} color={colors.accent} />
              <Text style={[styles.ctaText, { color: colors.text }]}>
                {userId
                  ? 'Arkadaş ekle, kendi arkadaşlarının son okudukları burada görünsün'
                  : 'Arkadaşlarının son okuduklarını görmek için giriş yap'}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </Pressable>
          </>
        ) : (
          <Pressable
            onPress={() => router.push('/(tabs)/profile')}
            style={[styles.cta, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="people-outline" size={20} color={colors.accent} />
            <Text style={[styles.ctaText, { color: colors.text }]}>
              {userId
                ? 'Arkadaş ekle, son okudukları burada tarih sırasıyla görünsün'
                : 'Arkadaşlarının son okuduklarını görmek için giriş yap'}
            </Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        )}

        {friendsPopularBooks.length > 0 ? (
          <>
            <SectionHeader title="Arkadaşlarım Arasında Popüler" subtitle="Algoritma seçkisi" />
            <Rail books={friendsPopularBooks} cardWidth={cardWidth} />
          </>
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
  scrollContentMobile: {
    paddingBottom: 104,
  },
  authorsRail: {
    paddingLeft: 16,
    paddingRight: 24,
    paddingBottom: 10,
    gap: 16,
  },
  authorItem: {
    width: 68,
    alignItems: 'center',
    gap: 6,
  },
  authorItemWide: {
    width: 78,
  },
  authorCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1.5,
  },
  authorCircleWide: {
    width: 66,
    height: 66,
    borderRadius: 33,
  },
  authorFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorInitial: {
    fontSize: 21,
    fontWeight: '800',
  },
  authorName: {
    fontSize: 11.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  movementsRail: {
    paddingLeft: 16,
    paddingRight: 24,
    gap: 16,
  },
  movementCard: {
    borderWidth: 1,
    borderRadius: 0,
    overflow: 'hidden',
  },
  movementBanner: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 4,
  },
  movementTag: {
    color: 'rgba(250, 246, 238, 0.8)',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  movementTitle: {
    color: '#FAF6EE',
    fontSize: 19,
    fontWeight: '800',
  },
  movementDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
    marginBottom: 8,
  },
  dot: {
    height: 6,
    borderRadius: 3,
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

  railContent: { paddingLeft: 16, paddingRight: 24, gap: 15 },
  wideGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 12,
  },

  center: { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  loadingText: { fontSize: 14 },
  errorText: { fontSize: 14, textAlign: 'center' },
  emptyText: { fontSize: 13, paddingHorizontal: 16, fontStyle: 'italic' },
  retryBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 0 },
  retryText: { fontWeight: '700', fontSize: 14 },

  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 24,
    padding: 14,
    borderRadius: 0,
    borderWidth: 1,
  },
  ctaText: { flex: 1, fontSize: 14, fontWeight: '700' },
});
