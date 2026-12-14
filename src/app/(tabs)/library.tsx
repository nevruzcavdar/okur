import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookGridCard } from '@/components/book-card';
import { PAGE_MAX_WIDTH, WIDE_BREAKPOINT } from '@/constants/okuboxd-theme';
import { Fonts } from '@/constants/theme';
import { useLibrary } from '@/context/library-context';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';

type LibraryFilter = 'all' | 'read' | 'want_to_read' | 'favorites';

const FILTERS: { id: LibraryFilter; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'read', label: 'Okudum' },
  { id: 'want_to_read', label: 'Okuyacağım' },
  { id: 'favorites', label: 'Favoriler' },
];

export default function LibraryScreen() {
  const colors = useOkuboxdTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE_BREAKPOINT;
  const { logs } = useLibrary();
  const [filter, setFilter] = useState<LibraryFilter>('all');

  const cols = isWide ? 6 : 3;
  const gap = isWide ? 14 : 12;
  const innerWidth = Math.min(width, PAGE_MAX_WIDTH) - 32;
  const cardWidth = Math.floor((innerWidth - gap * (cols - 1)) / cols);

  const items = useMemo(() => {
    const all = Object.values(logs).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    switch (filter) {
      case 'read':
        return all.filter((l) => l.shelf === 'read');
      case 'want_to_read':
        return all.filter((l) => l.shelf === 'want_to_read');
      case 'favorites':
        return all.filter((l) => l.isFavorite);
      default:
        return all;
    }
  }, [logs, filter]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={[]}>
      <View style={styles.pageInner}>
        <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text, fontFamily: Fonts?.display }]}>Kitaplığım</Text>
        <Text style={[styles.countText, { color: colors.textSecondary }]}>
          {items.length} kitap
        </Text>
      </View>

      <View style={[styles.tabsRow, { borderBottomColor: colors.border }]}>
        {FILTERS.map((tab) => {
          const active = tab.id === filter;
          return (
            <Pressable
              key={tab.id}
              onPress={() => setFilter(tab.id)}
              style={({ pressed }) => [
                styles.tabBtn,
                active && { borderBottomWidth: 2, borderBottomColor: colors.accent },
                pressed && { opacity: 0.65 },
              ]}>
              <Text
                style={[
                  styles.tabText,
                  { color: active ? colors.accent : colors.textSecondary },
                  active && styles.tabTextActive,
                ]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {items.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="library-outline" size={44} color={colors.textMuted} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            Bu rafta henüz kitap yok
          </Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Kitap arayıp Okudum, Okuyacağım veya Favoriler listene ekleyebilirsin.
          </Text>
          <Pressable
            onPress={() => router.push('/(tabs)/search')}
            style={[styles.ctaBtn, { backgroundColor: colors.accent }]}>
            <Ionicons name="search" size={16} color={colors.onAccent} />
            <Text style={[styles.ctaText, { color: colors.onAccent }]}>Kitap Ara</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.gridContent, { gap }]}>
          {items.map((item, idx) => (
            <BookGridCard
              key={item.book.id}
              book={item.book}
              width={cardWidth}
              entranceDelay={Math.min(idx, 12) * 25}
            />
          ))}
        </ScrollView>
      )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  pageInner: {
    flex: 1,
    width: '100%',
    maxWidth: PAGE_MAX_WIDTH,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
  },
  countText: {
    fontSize: 13,
    fontWeight: '600',
  },
  tabsRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 14,
    paddingBottom: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 18,
    flexWrap: 'wrap',
  },
  tabBtn: {
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  tabText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  tabTextActive: {
    fontWeight: '800',
  },
  gridContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 104,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '700',
  },
  emptySubtitle: {
    fontSize: 14.5,
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 320,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 0,
  },
  ctaText: {
    fontWeight: '700',
    fontSize: 14,
  },
});
