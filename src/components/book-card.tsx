import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { BookCover } from '@/components/book-cover';
import { useLibrary } from '@/context/library-context';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';
import { cacheBooks } from '@/services/book-cache';
import { Book } from '@/types/book';
import { formatBookTitle } from '@/utils/format-title';

interface BookGridCardProps {
  book: Book;
  width: number;
  entranceDelay?: number;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export function BookGridCard({ book, width, entranceDelay }: BookGridCardProps) {
  const router = useRouter();
  const colors = useOkuboxdTheme();
  const { getLog, setShelf, toggleFavorite } = useLibrary();
  const log = getLog(book.id);
  const displayTitle = formatBookTitle(book.title, book.language);
  const coverHeight = Math.round(width * 1.48);

  const [isHovered, setIsHovered] = useState(false);
  const [hover] = useState(() => new Animated.Value(0));
  const [appear] = useState(() => new Animated.Value(entranceDelay !== undefined ? 0 : 1));

  useEffect(() => {
    if (entranceDelay === undefined) return;
    const anim = Animated.sequence([
      Animated.delay(entranceDelay),
      Animated.timing(appear, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [appear, entranceDelay]);

  const animateHover = (toValue: number) => {
    setIsHovered(toValue > 0.5);
    Animated.spring(hover, {
      toValue,
      friction: 7,
      tension: 160,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const openDetail = () => {
    cacheBooks([book]);
    router.push({ pathname: '/book/[id]', params: { id: book.id } });
  };

  const liftY = hover.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });
  const scale = hover.interpolate({ inputRange: [0, 1], outputRange: [1, 1.025] });
  const rotate = hover.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-1.2deg'] });
  const appearY = appear.interpolate({ inputRange: [0, 1], outputRange: [12, 0] });

  return (
    <Animated.View
      style={[
        { width, opacity: appear, transform: [{ translateY: appearY }] },
      ]}>
      <Pressable
        onPress={openDetail}
        onHoverIn={() => animateHover(1)}
        onHoverOut={() => animateHover(0)}
        onPressIn={() => animateHover(1)}
        onPressOut={() => animateHover(0)}>
        <Animated.View
          style={[
            styles.coverWrapper,
            { transform: [{ translateY: liftY }, { scale }, { rotate }] },
          ]}>
          <BookCover
            uri={book.coverUrl}
            title={displayTitle}
            author={book.authors[0]}
            width={width}
            height={coverHeight}
            borderRadius={8}
          />
          {log?.shelf || log?.isFavorite ? (
            <View style={styles.badges}>
              {log.shelf === 'read' ? (
                <View style={[styles.badge, { backgroundColor: colors.accent }]}>
                  <Ionicons name="checkmark" size={11} color={colors.onAccent} />
                </View>
              ) : null}
              {log.shelf === 'want_to_read' ? (
                <View style={[styles.badge, { backgroundColor: colors.want }]}>
                  <Ionicons name="bookmark" size={10} color={colors.onWant} />
                </View>
              ) : null}
              {log.isFavorite ? (
                <View style={[styles.badge, { backgroundColor: colors.favorite }]}>
                  <Ionicons name="heart" size={10} color={colors.onFavorite} />
                </View>
              ) : null}
            </View>
          ) : null}

          {Platform.OS === 'web' && isHovered ? (
            <View style={styles.quickActionBar}>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  setShelf(book, log?.shelf === 'read' ? undefined : 'read');
                }}
                accessibilityLabel="Okudum"
                style={[
                  styles.quickBtn,
                  log?.shelf === 'read' && { backgroundColor: colors.accent },
                ]}>
                <Ionicons
                  name={log?.shelf === 'read' ? 'eye' : 'eye-outline'}
                  size={13}
                  color="#F7F3EA"
                />
              </Pressable>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  setShelf(book, log?.shelf === 'want_to_read' ? undefined : 'want_to_read');
                }}
                accessibilityLabel="Okuyacağım"
                style={[
                  styles.quickBtn,
                  log?.shelf === 'want_to_read' && { backgroundColor: colors.want },
                ]}>
                <Ionicons
                  name={log?.shelf === 'want_to_read' ? 'bookmark' : 'bookmark-outline'}
                  size={13}
                  color="#F7F3EA"
                />
              </Pressable>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  toggleFavorite(book);
                }}
                accessibilityLabel="Favori"
                style={[
                  styles.quickBtn,
                  log?.isFavorite && { backgroundColor: colors.favorite },
                ]}>
                <Ionicons
                  name={log?.isFavorite ? 'heart' : 'heart-outline'}
                  size={13}
                  color="#F7F3EA"
                />
              </Pressable>
            </View>
          ) : null}
        </Animated.View>

        <Text numberOfLines={2} style={[styles.title, { color: colors.text }]}>
          {displayTitle}
        </Text>
        <Text numberOfLines={1} style={[styles.author, { color: colors.textSecondary }]}>
          {book.authors[0]}
        </Text>
        {log?.rating ? (
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={11} color={colors.star} />
            <Text style={[styles.ratingText, { color: colors.star }]}>{log.rating}/5</Text>
          </View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

interface BookListRowProps {
  book: Book;
  reviewSnippet?: string;
}

export function BookListRow({ book, reviewSnippet }: BookListRowProps) {
  const router = useRouter();
  const colors = useOkuboxdTheme();
  const { getLog } = useLibrary();
  const log = getLog(book.id);
  const displayTitle = formatBookTitle(book.title, book.language);

  const openDetail = () => {
    cacheBooks([book]);
    router.push({ pathname: '/book/[id]', params: { id: book.id } });
  };

  return (
    <Pressable
      onPress={openDetail}
      style={({ pressed }) => [
        styles.listRow,
        { backgroundColor: colors.surface, borderColor: colors.border },
        pressed && styles.pressed,
      ]}>
      <BookCover
        uri={book.coverUrl}
        title={displayTitle}
        author={book.authors[0]}
        width={62}
        height={92}
        borderRadius={6}
      />
      <View style={styles.listContent}>
        <Text numberOfLines={2} style={[styles.listTitle, { color: colors.text }]}>
          {displayTitle}
        </Text>
        <Text numberOfLines={1} style={[styles.listAuthor, { color: colors.textSecondary }]}>
          {book.authors.join(', ')}
          {book.publishYear ? ` · ${book.publishYear}` : ''}
        </Text>

        <View style={styles.metaRow}>
          {log?.shelf === 'read' ? (
            <View style={[styles.pill, { backgroundColor: colors.accentSoft }]}>
              <Text style={[styles.pillText, { color: colors.accent }]}>Okudum</Text>
            </View>
          ) : null}
          {log?.shelf === 'want_to_read' ? (
            <View style={[styles.pill, { backgroundColor: colors.wantSoft }]}>
              <Text style={[styles.pillText, { color: colors.want }]}>Okuyacağım</Text>
            </View>
          ) : null}
          {log?.isFavorite ? (
            <View style={[styles.pill, { backgroundColor: colors.favoriteSoft }]}>
              <Ionicons name="heart" size={11} color={colors.favorite} />
            </View>
          ) : null}
          {log?.rating ? (
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={13} color={colors.star} />
              <Text style={[styles.ratingText, { color: colors.star }]}>{log.rating}</Text>
            </View>
          ) : null}
        </View>

        {reviewSnippet ? (
          <Text numberOfLines={2} style={[styles.snippet, { color: colors.textMuted }]}>
            “{reviewSnippet}”
          </Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.78,
  },
  coverWrapper: {
    position: 'relative',
  },
  badges: {
    position: 'absolute',
    top: 6,
    right: 6,
    flexDirection: 'row',
    gap: 4,
  },
  badge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionBar: {
    position: 'absolute',
    left: 6,
    right: 6,
    bottom: 6,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(24, 17, 14, 0.86)',
  },
  quickBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginTop: 7,
    fontSize: 14.5,
    fontWeight: '700',
    lineHeight: 19,
  },
  author: {
    marginTop: 2,
    fontSize: 12.5,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 3,
  },
  ratingText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  listContent: {
    flex: 1,
    gap: 4,
  },
  listTitle: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  listAuthor: {
    fontSize: 13,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  snippet: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 2,
  },
});
