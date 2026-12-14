import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookGridCard } from '@/components/book-card';
import { BookSkeletonRail } from '@/components/book-skeleton';
import { PAGE_MAX_WIDTH, WIDE_BREAKPOINT } from '@/constants/okuboxd-theme';
import { Fonts } from '@/constants/theme';
import {
  AuthorProfileSummary,
  FEATURED_AUTHORS,
  fetchAuthorSummary,
} from '@/data/discover-editorial';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';
import { searchBooks } from '@/services/book-api';
import { cacheBooks } from '@/services/book-cache';
import { Book } from '@/types/book';

export default function AuthorDetailScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const router = useRouter();
  const colors = useOkuboxdTheme();
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE_BREAKPOINT;

  const decodedName = decodeURIComponent(name ?? '');
  const meta = FEATURED_AUTHORS.find((a) => a.name === decodedName);
  const wikiTitle = meta?.wikiTitle ?? decodedName.replace(/\s+/g, '_');
  const searchQuery = meta?.query ?? decodedName;

  const [summary, setSummary] = useState<AuthorProfileSummary>({});
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!decodedName) return;
    const controller = new AbortController();

    Promise.all([
      fetchAuthorSummary(wikiTitle, controller.signal),
      searchBooks(searchQuery, controller.signal).catch(() => [] as Book[]),
    ])
      .then(([sum, found]) => {
        if (controller.signal.aborted) return;
        setSummary(sum);
        const filtered = found.filter((b) => b.coverUrl).slice(0, 18);
        cacheBooks(filtered);
        setBooks(filtered);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [decodedName, searchQuery, wikiTitle]);

  const innerWidth = Math.min(width, PAGE_MAX_WIDTH) - 32;
  const cols = isWide ? 5 : 3;
  const gap = 12;
  const cardWidth = Math.floor((innerWidth - gap * (cols - 1)) / cols);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <View style={styles.pageInner}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            style={styles.backRow}>
            <Ionicons name="arrow-back" size={18} color={colors.accent} />
            <Text style={[styles.backText, { color: colors.accent }]}>Geri</Text>
          </Pressable>

          <View style={[styles.hero, { borderBottomColor: colors.border }]}>
            {summary.imageUrl ? (
              <Image
                source={{ uri: summary.imageUrl }}
                style={[styles.portrait, { borderColor: colors.border, backgroundColor: colors.surfaceElevated }]}
                contentFit="cover"
                transition={220}
              />
            ) : (
              <View style={[styles.portraitFallback, { borderColor: colors.border, backgroundColor: colors.surfaceElevated }]}>
                <Text style={[styles.portraitInitial, { color: colors.accent, fontFamily: Fonts?.display }]}>
                  {decodedName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}

            <View style={styles.heroInfo}>
              <Text style={[styles.authorName, { color: colors.text, fontFamily: Fonts?.display }]}>
                {decodedName}
              </Text>
              {meta?.era ? (
                <Text style={[styles.authorEra, { color: colors.accent }]}>{meta.era}</Text>
              ) : null}
              {summary.bio ? (
                <Text style={[styles.authorBio, { color: colors.textSecondary }]} numberOfLines={5}>
                  {summary.bio}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={[styles.sectionHead, { borderBottomColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Eserleri</Text>
            <Text style={[styles.sectionCount, { color: colors.textMuted }]}>
              {books.length > 0 ? `${books.length} kitap` : ''}
            </Text>
          </View>

          {loading ? (
            <BookSkeletonRail cardWidth={cardWidth} count={cols} />
          ) : books.length === 0 ? (
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              Bu yazar için Türkçe basım bulunamadı.
            </Text>
          ) : (
            <View style={styles.grid}>
              {books.map((book) => (
                <BookGridCard key={book.id} book={book} width={cardWidth} />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: { paddingBottom: 48 },
  pageInner: {
    width: '100%',
    maxWidth: PAGE_MAX_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 18,
  },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  backText: { fontSize: 14, fontWeight: '700' },
  hero: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
    paddingBottom: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  portrait: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 1.5,
  },
  portraitFallback: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  portraitInitial: { fontSize: 32, fontWeight: '800' },
  heroInfo: { flex: 1, gap: 4 },
  authorName: { fontSize: 24, fontWeight: '800', letterSpacing: -0.3 },
  authorEra: { fontSize: 12.5, fontWeight: '700' },
  authorBio: { fontSize: 13.5, lineHeight: 20, marginTop: 2 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingBottom: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800' },
  sectionCount: { fontSize: 12.5, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  emptyText: { fontSize: 13.5, fontStyle: 'italic' },
});
