import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookListRow } from '@/components/book-card';
import { PAGE_MAX_WIDTH } from '@/constants/okuboxd-theme';
import { Fonts } from '@/constants/theme';
import { useLibrary } from '@/context/library-context';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';
import { searchBooks } from '@/services/book-api';
import { cacheBooks } from '@/services/book-cache';
import { Book } from '@/types/book';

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

export default function SearchScreen() {
  const colors = useOkuboxdTheme();
  const { recentSearches, addRecentSearch, clearRecentSearches } = useLibrary();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Book[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const executeSearch = useCallback(
    async (text: string, saveHistory = false) => {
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
        const books = await searchBooks(clean, controller.signal);
        if (!controller.signal.aborted) {
          cacheBooks(books);
          setResults(books);
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setErrorMsg('Arama sırasında bir hata oluştu. İnternet bağlantını kontrol et.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    },
    [addRecentSearch]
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
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => void executeSearch(query, true)}
            placeholder="Kitap adı veya yazar ara..."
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
      </View>

      {isSearching ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={[styles.helperText, { color: colors.textSecondary }]}>Aranıyor...</Text>
        </View>
      ) : errorMsg ? (
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={36} color={colors.danger} />
          <Text style={[styles.helperText, { color: colors.textSecondary }]}>{errorMsg}</Text>
        </View>
      ) : !hasSearched ? (
        <View style={styles.emptySection}>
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
                    <Ionicons name="time-outline" size={13} color={colors.textMuted} />
                    <Text style={[styles.chipText, { color: colors.text }]}>{term}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.block}>
            <Text style={[styles.blockTitle, { color: colors.text }]}>Popüler Aramalar</Text>
            <View style={styles.chipsWrap}>
              {QUICK_SUGGESTIONS.map((term) => (
                <Pressable
                  key={term}
                  onPress={() => handleQuickPick(term)}
                  style={[
                    styles.chip,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}>
                  <Ionicons name="sparkles-outline" size={13} color={colors.accent} />
                  <Text style={[styles.chipText, { color: colors.text }]}>{term}</Text>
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
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}>
                  <Ionicons name="library-outline" size={13} color={colors.want} />
                  <Text style={[styles.chipText, { color: colors.text }]}>{pub}</Text>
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
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}>
                  <Ionicons name="create-outline" size={13} color={colors.star} />
                  <Text style={[styles.chipText, { color: colors.text }]}>{author}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      ) : results.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="book-outline" size={40} color={colors.textMuted} />
          <Text style={[styles.helperText, { color: colors.textSecondary }]}>
            “{query}” için sonuç bulunamadı.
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
    borderRadius: 12,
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
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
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
});
