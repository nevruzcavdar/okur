import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookListRow } from '@/components/book-card';
import { BookSkeletonList } from '@/components/book-skeleton';
import { PAGE_MAX_WIDTH } from '@/constants/okur-theme';
import { Fonts } from '@/constants/theme';
import { useLibrary } from '@/context/library-context';
import { useOkurTheme } from '@/hooks/use-okur-theme';
import { BooksServiceError, searchGoogleBooks } from '@/services/booksService';
import { cacheBooks } from '@/services/book-cache';
import { Book } from '@/types/book';
import { GoogleBooksSearchFilter } from '@/types/google-books';

const SEARCH_FILTERS: { key: GoogleBooksSearchFilter; label: string }[] = [
  { key: 'all', label: 'Tümü' },
  { key: 'title', label: 'Kitap Adı' },
  { key: 'author', label: 'Yazar' },
  { key: 'isbn', label: 'ISBN' },
];

const QUICK_SUGGESTIONS = [
  'Suç ve Ceza',
  'Kürk Mantolu Madonna',
  'Saatleri Ayarlama Enstitüsü',
  'Dune',
  'Sabahattin Ali',
  '1984',
];

const FEATURED_PUBLISHERS = [
  'Yapı Kredi Yayınları',
  'İş Bankası Kültür Yayınları',
  'Can Yayınları',
  'İthaki Yayınları',
  'Metis Yayınları',
];

const FEATURED_AUTHORS = [
  'Oğuz Atay',
  'Ahmet Hamdi Tanpınar',
  'Stefan Zweig',
  'Fyodor Dostoyevski',
  'Ursula K. Le Guin',
];

const SEARCH_THEMES: {
  label: string;
  query: string;
  icon: keyof typeof Ionicons.glyphMap;
  bg: string;
}[] = [
  { label: 'Türk Edebiyatı', query: 'Sabahattin Ali', icon: 'book-outline', bg: '#7A1C2E' },
  { label: 'Dünya Klasikleri', query: 'Dostoyevski', icon: 'library-outline', bg: '#4F5D3B' },
  { label: 'Felsefe & Düşünce', query: 'Albert Camus', icon: 'compass-outline', bg: '#3B5266' },
  { label: 'Bilim Kurgu', query: 'Frank Herbert', icon: 'planet-outline', bg: '#5C3A58' },
  { label: 'Psikoloji', query: 'Irvin Yalom', icon: 'heart-outline', bg: '#8C6229' },
  { label: 'Şiir & Deneme', query: 'Nazım Hikmet', icon: 'create-outline', bg: '#9A3B26' },
];

export default function SearchScreen() {
  const colors = useOkurTheme();
  const { recentSearches, addRecentSearch, clearRecentSearches } = useLibrary();

  const [query, setQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState<GoogleBooksSearchFilter>('all');
  const [results, setResults] = useState<Book[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const executeSearch = useCallback(
    async (text: string, saveHistory = false, filterOverride?: GoogleBooksSearchFilter) => {
      const clean = text.trim();
      if (!clean) {
        setResults([]);
        setHasSearched(false);
        setErrorMsg(null);
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsSearching(true);
      setErrorMsg(null);
      setHasSearched(true);
      if (saveHistory) addRecentSearch(clean);

      try {
        const books = await searchGoogleBooks(clean, controller.signal, {
          filter: filterOverride ?? searchFilter,
        });
        if (!controller.signal.aborted) {
          cacheBooks(books);
          setResults(books);
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          if (err instanceof BooksServiceError && err.code === 'MISSING_API_KEY') {
            setErrorMsg(err.message);
          } else {
            setErrorMsg('Arama şu anda yoğun. Lütfen birkaç saniye sonra tekrar dene.');
          }
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    },
    [addRecentSearch, searchFilter]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.trim().length >= 2) {
        void executeSearch(query, false);
      } else if (!query.trim()) {
        setResults([]);
        setHasSearched(false);
        setErrorMsg(null);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [query, executeSearch]);

  const handleQuickPick = (term: string) => {
    setQuery(term);
    void executeSearch(term, true);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={[]}>
      <View style={styles.pageInner}>
        <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text, fontFamily: Fonts?.display }]}>Kitap Ara</Text>
      </View>

      <View style={styles.searchBarWrap}>
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderLeftColor: colors.accent,
              borderLeftWidth: 3,
            },
          ]}>
          <Ionicons name="search" size={18} color={colors.accent} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => void executeSearch(query, true)}
            placeholder="Kitap adı, yazar veya ISBN ara..."
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
            autoCorrect={false}
            style={[styles.input, { color: colors.text }]}
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
        <View style={styles.filterRow}>
          {SEARCH_FILTERS.map((f) => {
            const active = searchFilter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => {
                  setSearchFilter(f.key);
                  if (query.trim().length >= 2) {
                    void executeSearch(query, false, f.key);
                  }
                }}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active ? colors.accent : colors.surface,
                    borderColor: active ? colors.accent : colors.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.filterPillText,
                    { color: active ? colors.onAccent : colors.textSecondary },
                  ]}>
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {isSearching ? (
        <BookSkeletonList count={5} />
      ) : errorMsg ? (
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={36} color={colors.danger} />
          <Text style={[styles.helperText, { color: colors.textSecondary }]}>{errorMsg}</Text>
          <Pressable
            onPress={() => void executeSearch(query, false)}
            style={[styles.retryBtn, { backgroundColor: colors.accent }]}>
            <Text style={[styles.retryBtnText, { color: colors.onAccent }]}>Tekrar Dene</Text>
          </Pressable>
        </View>
      ) : !hasSearched ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.emptySection}>
          {recentSearches.length > 0 ? (
            <View style={styles.block}>
              <View style={styles.blockHeader}>
                <Text style={[styles.blockTitle, { color: colors.text }]}>Son Aramalar</Text>
                <Pressable onPress={clearRecentSearches}>
                  <Text style={[styles.clearText, { color: colors.textMuted }]}>Temizle</Text>
                </Pressable>
              </View>
              <View style={styles.chipsWrap}>
                {recentSearches.map((term) => (
                  <Pressable
                    key={term}
                    onPress={() => handleQuickPick(term)}
                    style={[
                      styles.chip,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}>
                    <Text style={[styles.chipText, { color: colors.text }]}>{term}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.block}>
            <Text style={[styles.blockTitle, { color: colors.text }]}>Türlere Göre Keşfet</Text>
            <View style={styles.themeGrid}>
              {SEARCH_THEMES.map((item) => (
                <Pressable
                  key={item.label}
                  onPress={() => handleQuickPick(item.query)}
                  style={({ pressed }) => [
                    styles.themeCard,
                    { backgroundColor: item.bg },
                    pressed && { opacity: 0.85 },
                  ]}>
                  <Ionicons name={item.icon} size={18} color="#FAF6EE" />
                  <Text numberOfLines={1} style={styles.themeCardText}>
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.block}>
            <Text style={[styles.blockTitle, { color: colors.text }]}>Popüler Aramalar</Text>
            <View style={styles.chipsWrap}>
              {QUICK_SUGGESTIONS.map((term) => (
                <Pressable
                  key={term}
                  onPress={() => handleQuickPick(term)}
                  style={[
                    styles.chip,
                    { backgroundColor: colors.accentSoft, borderColor: 'transparent' },
                  ]}>
                  <Text style={[styles.chipText, { color: colors.accent }]}>{term}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.block}>
            <Text style={[styles.blockTitle, { color: colors.text }]}>Öne Çıkan Yayınevleri</Text>
            <View style={styles.chipsWrap}>
              {FEATURED_PUBLISHERS.map((pub) => (
                <Pressable
                  key={pub}
                  onPress={() => handleQuickPick(pub)}
                  style={[
                    styles.chip,
                    { backgroundColor: colors.wantSoft, borderColor: 'transparent' },
                  ]}>
                  <Text style={[styles.chipText, { color: colors.want }]}>{pub}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.block}>
            <Text style={[styles.blockTitle, { color: colors.text }]}>Sevilen Yazarlar</Text>
            <View style={styles.chipsWrap}>
              {FEATURED_AUTHORS.map((author) => (
                <Pressable
                  key={author}
                  onPress={() => handleQuickPick(author)}
                  style={[
                    styles.chip,
                    { backgroundColor: 'rgba(212, 155, 42, 0.14)', borderColor: colors.border },
                  ]}>
                  <Text style={[styles.chipText, { color: colors.text }]}>{author}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </ScrollView>
      ) : results.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="book-outline" size={40} color={colors.textMuted} />
          <Text style={[styles.helperText, { color: colors.textSecondary }]}>
            “{query}” için sonuç bulunamadı.
          </Text>
          <Text style={[styles.helperSubText, { color: colors.textMuted }]}>
            Farklı bir kitap adı, yazar veya ISBN numarası deneyebilirsin.
          </Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => <BookListRow book={item} />}
        />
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
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
  },
  searchBarWrap: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 0,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
  },
  emptySection: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 104,
    gap: 24,
  },
  block: {
    gap: 10,
  },
  blockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  blockTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  clearText: {
    fontSize: 13,
    fontWeight: '600',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  themeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  themeCard: {
    width: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 0,
  },
  themeCardText: {
    color: '#FAF6EE',
    fontSize: 13.5,
    fontWeight: '800',
    flex: 1,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 0,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 104,
    gap: 10,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  helperText: {
    fontSize: 14,
    textAlign: 'center',
  },
  helperSubText: {
    fontSize: 12.5,
    textAlign: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
  },
  filterPillText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  retryBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  retryBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});
