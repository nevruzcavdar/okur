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
  const [floatVal] = useState(() => new Animated.Value(0));
  const [driftVal] = useState(() => new Animated.Value(0));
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

  useEffect(() => {
    if (!isHovered) {
      floatVal.setValue(0);
      driftVal.setValue(0);
      return;
    }

    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatVal, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(floatVal, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );

    const driftLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(driftVal, {
          toValue: 1,
          duration: 2100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(driftVal, {
          toValue: 0,
          duration: 2100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );

    floatLoop.start();
    driftLoop.start();
    return () => {
      floatLoop.stop();
      driftLoop.stop();
    };
  }, [driftVal, floatVal, isHovered]);

  const animateHover = (toValue: number) => {
    setIsHovered(toValue > 0.5);
    Animated.spring(hover, {
      toValue,
      friction: 6,
      tension: 120,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const openDetail = () => {
    cacheBooks([book]);
    router.push({ pathname: '/book/[id]', params: { id: book.id } });
  };

  const baseLiftY = hover.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });
  const magicFloatY = floatVal.interpolate({ inputRange: [0, 1], outputRange: [1.5, -4.5] });
  const liftY = Animated.add(baseLiftY, magicFloatY);
  const driftX = driftVal.interpolate({ inputRange: [0, 1], outputRange: [-1.8, 1.8] });
  const scale = hover.interpolate({ inputRange: [0, 1], outputRange: [1, 1.032] });
  const rotate = driftVal.interpolate({ inputRange: [0, 1], outputRange: ['-1.6deg', '1.4deg'] });
  const restingRotate = hover.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-0.4deg'] });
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
            {
              transform: [
                { translateX: isHovered ? driftX : 0 },
                { translateY: liftY },
                { scale },
                { rotate: isHovered ? rotate : restingRotate },
              ],
            },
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
                style={({ hovered }: any) => [
                  styles.quickBtn,
                  hovered && styles.quickBtnHovered,
                ]}>
                <Ionicons
                  name={log?.shelf === 'read' ? 'eye' : 'eye-outline'}
                  size={16}
                  color={log?.shelf === 'read' ? colors.accent : '#FAF6EE'}
                  style={log?.shelf === 'read' ? styles.quickIconActive : styles.quickIconShadow}
                />
              </Pressable>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  setShelf(book, log?.shelf === 'want_to_read' ? undefined : 'want_to_read');
                }}
                accessibilityLabel="Okuyacağım"
                style={({ hovered }: any) => [
                  styles.quickBtn,
                  hovered && styles.quickBtnHovered,
                ]}>
                <Ionicons
                  name={log?.shelf === 'want_to_read' ? 'bookmark' : 'bookmark-outline'}
                  size={16}
                  color={log?.shelf === 'want_to_read' ? colors.want : '#FAF6EE'}
                  style={log?.shelf === 'want_to_read' ? styles.quickIconActive : styles.quickIconShadow}
                />
              </Pressable>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  toggleFavorite(book);
                }}
                accessibilityLabel="Favori"
                style={({ hovered }: any) => [
                  styles.quickBtn,
                  hovered && styles.quickBtnHovered,
                ]}>
                <Ionicons
                  name={log?.isFavorite ? 'heart' : 'heart-outline'}
                  size={16}
                  color={log?.isFavorite ? colors.favorite : '#FAF6EE'}
                  style={log?.isFavorite ? styles.quickIconActive : styles.quickIconShadow}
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
    backgroundColor: 'transparent',
    paddingVertical: 2,
  },
  quickBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickBtnHovered: {
    transform: [{ scale: 1.18 }],
  },
  quickIconShadow: {
    textShadowColor: 'rgba(20, 14, 10, 0.78)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 5,
  },
  quickIconActive: {
    textShadowColor: 'rgba(250, 246, 238, 0.92)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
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
    borderRadius: 0,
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
    borderRadius: 0,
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
