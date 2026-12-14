import { Ionicons } from '@expo/vector-icons';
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
import { LITERARY_MOVEMENTS } from '@/data/discover-editorial';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';
import { DISCOVER_CATEGORIES, fetchCategoryBooks, searchBooks } from '@/services/book-api';
import { cacheBooks } from '@/services/book-cache';
import { Book } from '@/types/book';

export default function MovementDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useOkuboxdTheme();
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE_BREAKPOINT;

  const movement =
    LITERARY_MOVEMENTS.find((m) => m.id === id) ?? LITERARY_MOVEMENTS[0];

  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const cat =
      DISCOVER_CATEGORIES.find((c) => c.id === movement.categoryId) ??
      DISCOVER_CATEGORIES[0];

    Promise.all([
      fetchCategoryBooks(cat, { signal: controller.signal }).catch(() => [] as Book[]),
      searchBooks(movement.searchQuery, controller.signal).catch(() => [] as Book[]),
    ])
      .then(([catBooks, queryBooks]) => {
        if (controller.signal.aborted) return;
        const seen = new Set<string>();
        const merged: Book[] = [];
        for (const b of [...queryBooks, ...catBooks]) {
          if (!b.coverUrl || seen.has(b.id)) continue;
          seen.add(b.id);
          merged.push(b);
          if (merged.length >= 18) break;
        }
        cacheBooks(merged);
        setBooks(merged);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [movement.categoryId, movement.searchQuery]);

  const innerWidth = Math.min(width, PAGE_MAX_WIDTH) - 32;
  const cols = isWide ? 5 : 3;
  const gap = 12;
  const cardWidth = Math.floor((innerWidth - gap * (cols - 1)) / cols);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.pageInner}>
          <Pressable onPress={() => router.back()} hitSlop={8} style={styles.backRow}>
            <Ionicons name="arrow-back" size={18} color={colors.accent} />
            <Text style={[styles.backText, { color: colors.accent }]}>Geri</Text>
          </Pressable>

          {/* Editorial Movement Banner */}
          <View style={[styles.heroCard, { borderColor: colors.border, backgroundColor: colors.surface }]}>
            <View style={[styles.heroBanner, { backgroundColor: movement.accentHex }]}>
              <Text style={styles.heroTag}>{movement.tag}</Text>
              <Text style={[styles.heroTitle, { fontFamily: Fonts?.display }]}>
                {movement.title}
              </Text>
              <Text style={styles.heroLead}>{movement.description}</Text>
            </View>

            <View style={styles.heroBody}>
              <Text style={[styles.summaryText, { color: colors.textSecondary }]}>
                {movement.summary}
              </Text>

              {movement.keyAuthors.length > 0 ? (
                <View style={styles.authorsWrap}>
                  <Text style={[styles.authorsLabel, { color: colors.textMuted }]}>
                    Öne Çıkan Yazarlar:
                  </Text>
                  <View style={styles.authorChips}>
                    {movement.keyAuthors.map((authorName) => (
                      <Pressable
                        key={authorName}
                        onPress={() =>
                          router.push({
                            pathname: '/author/[name]',
                            params: { name: encodeURIComponent(authorName) },
                          })
                        }
                        style={({ pressed }) => [
                          styles.authorChip,
                          { borderColor: colors.border, backgroundColor: colors.background },
                          pressed && { opacity: 0.7 },
                        ]}>
                        <Text style={[styles.authorChipText, { color: colors.accent }]}>
                          {authorName}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
          </View>

          <View style={[styles.sectionHead, { borderBottomColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Bu Akıma Dahil Kitaplar
            </Text>
            <Text style={[styles.sectionCount, { color: colors.textMuted }]}>
              {books.length > 0 ? `${books.length} kitap` : ''}
            </Text>
          </View>

          {loading ? (
            <BookSkeletonRail cardWidth={cardWidth} count={cols} />
          ) : books.length === 0 ? (
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              Bu akım için şu an kitap yüklenemedi.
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
  heroCard: {
    borderWidth: 1,
    borderRadius: 0,
    overflow: 'hidden',
  },
  heroBanner: {
    padding: 18,
    gap: 6,
  },
  heroTag: {
    color: 'rgba(250, 246, 238, 0.82)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: '#FAF6EE',
    fontSize: 26,
    fontWeight: '800',
  },
  heroLead: {
    color: 'rgba(250, 246, 238, 0.92)',
    fontSize: 14,
    lineHeight: 20,
  },
  heroBody: {
    padding: 16,
    gap: 14,
  },
  summaryText: {
    fontSize: 14.5,
    lineHeight: 22,
  },
  authorsWrap: {
    gap: 8,
  },
  authorsLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  authorChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  authorChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderRadius: 0,
  },
  authorChipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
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
