import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { BookCover } from '@/components/book-cover';
import { StarRating } from '@/components/star-rating';
import { PAGE_MAX_WIDTH, WIDE_BREAKPOINT } from '@/constants/okuboxd-theme';
import { Fonts } from '@/constants/theme';
import { resolveAvatarSource } from '@/data/cat-avatars';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';
import { cacheBooks } from '@/services/book-cache';
import { BlogPost, Book, BookLog } from '@/types/book';
import { formatBookTitle } from '@/utils/format-title';

export type ProfileTab =
  | 'profile'
  | 'books'
  | 'diary'
  | 'reviews'
  | 'want'
  | 'blog'
  | 'favorites';

const SUB_TABS: { id: ProfileTab; label: string }[] = [
  { id: 'profile', label: 'Profil' },
  { id: 'books', label: 'Kitaplar' },
  { id: 'diary', label: 'Günlük' },
  { id: 'reviews', label: 'İncelemeler' },
  { id: 'want', label: 'Okuyacağım' },
  { id: 'blog', label: 'Blog' },
  { id: 'favorites', label: 'Beğeniler' },
];

export function Avatar({
  name,
  size = 72,
  uri,
  bgColor,
}: {
  name: string;
  size?: number;
  uri?: string;
  bgColor?: string;
}) {
  const colors = useOkuboxdTheme();
  const resolvedSource = resolveAvatarSource(uri);
  if (resolvedSource) {
    return (
      <Image
        source={resolvedSource}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surfaceElevated,
        }}
        contentFit="cover"
        contentPosition="center"
      />
    );
  }
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bgColor ?? colors.accent,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colors.border,
      }}>
      <Text style={{ color: colors.onAccent, fontSize: size * 0.42, fontWeight: '800' }}>
        {(name.trim().charAt(0) || '?').toUpperCase()}
      </Text>
    </View>
  );
}

export function SectionHeader({
  title,
  right,
  onPressRight,
  noMargin,
}: {
  title: string;
  right?: string;
  onPressRight?: () => void;
  noMargin?: boolean;
}) {
  const colors = useOkuboxdTheme();
  return (
    <View
      style={[
        styles.sectionHeader,
        noMargin && styles.sectionHeaderFlush,
        { borderBottomColor: colors.border },
      ]}>
      <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: Fonts?.display }]}>
        {title}
      </Text>
      {right ? (
        onPressRight ? (
          <Pressable onPress={onPressRight} hitSlop={6}>
            <Text style={[styles.sectionRight, { color: colors.textMuted }]}>{right}</Text>
          </Pressable>
        ) : (
          <Text style={[styles.sectionRight, { color: colors.textMuted }]}>{right}</Text>
        )
      ) : null}
    </View>
  );
}

export function MiniCover({
  book,
  rating,
  width = 84,
  liked,
}: {
  book: Book;
  rating?: number;
  width?: number;
  liked?: boolean;
}) {
  const router = useRouter();
  const colors = useOkuboxdTheme();
  const displayTitle = formatBookTitle(book.title, book.language);
  return (
    <Pressable
      onPress={() => {
        cacheBooks([book]);
        router.push({ pathname: '/book/[id]', params: { id: book.id } });
      }}
      style={({ pressed }) => [{ width }, pressed && { opacity: 0.78 }]}>
      <BookCover
        uri={book.coverUrl}
        title={displayTitle}
        author={book.authors[0]}
        width={width}
        height={Math.round(width * 1.5)}
        borderRadius={5}
      />
      {rating || liked ? (
        <View style={styles.miniMeta}>
          {rating ? <StarRating rating={rating} readonly size={10} /> : null}
          {liked ? <Ionicons name="heart" size={10} color={colors.favorite} /> : null}
        </View>
      ) : null}
    </Pressable>
  );
}

/** Right-aligned 5-column inline stats row matching the Letterboxd profile header. */
export function ProfileHeaderStats({
  logs,
  friendCount = 0,
  blogCount = 0,
}: {
  logs: BookLog[];
  friendCount?: number;
  blogCount?: number;
}) {
  const colors = useOkuboxdTheme();
  const stats = useMemo(() => {
    const thisYear = new Date().getFullYear();
    const read = logs.filter((l) => l.shelf === 'read');
    return {
      totalRead: read.length,
      readThisYear: read.filter((l) => new Date(l.updatedAt).getFullYear() === thisYear).length,
      listsCount: blogCount > 0 ? blogCount : logs.filter((l) => l.shelf === 'want_to_read').length,
    };
  }, [logs, blogCount]);

  const items: [string, number][] = [
    ['KİTAP', stats.totalRead],
    ['BU YIL', stats.readThisYear],
    [blogCount > 0 ? 'BLOG' : 'LİSTELER', stats.listsCount],
    ['TAKİP', friendCount],
    ['TAKİPÇİ', friendCount],
  ];

  return (
    <View style={styles.headerStatsRow}>
      {items.map(([label, value], i) => (
        <View
          key={label}
          style={[
            styles.headerStatCell,
            i > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.border },
          ]}>
          <Text style={[styles.headerStatVal, { color: colors.text }]}>{value}</Text>
          <Text style={[styles.headerStatLabel, { color: colors.textMuted }]}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

function WatchlistStack({
  books,
  width,
  onPress,
}: {
  books: Book[];
  width: number;
  onPress: () => void;
}) {
  const colors = useOkuboxdTheme();
  const preview = books.slice(0, 5);

  if (preview.length === 0) {
    return (
      <Pressable
        onPress={onPress}
        style={[
          styles.watchlistEmpty,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}>
        <Text style={[styles.emptyFlush, { color: colors.textMuted }]}>
          Okuyacağım listende henüz kitap yok.
        </Text>
      </Pressable>
    );
  }

  const coverWidth = Math.max(66, Math.round(width * 0.34));
  const coverHeight = Math.round(coverWidth * 1.48);
  const step = preview.length > 1 ? Math.floor((width - coverWidth - 16) / (preview.length - 1)) : 0;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.watchlistBox,
        {
          height: coverHeight + 16,
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        pressed && { opacity: 0.85 },
      ]}>
      <View style={[styles.watchlistInner, { height: coverHeight }]}>
        {preview.map((book, idx) => (
          <View
            key={book.id}
            style={[
              styles.watchlistItem,
              {
                left: idx * step,
                zIndex: preview.length - idx,
                borderColor: colors.surface,
              },
            ]}>
            <BookCover
              uri={book.coverUrl}
              title={formatBookTitle(book.title, book.language)}
              author={book.authors[0]}
              width={coverWidth}
              height={coverHeight}
              borderRadius={4}
            />
          </View>
        ))}
      </View>
    </Pressable>
  );
}

function PosterGrid({
  logs,
  columns,
  containerWidth,
  showRating,
}: {
  logs: BookLog[];
  columns: number;
  containerWidth: number;
  showRating?: boolean;
}) {
  const gap = 10;
  const posterWidth = Math.max(76, Math.floor((containerWidth - gap * (columns - 1)) / columns));

  return (
    <View style={[styles.posterGrid, { gap }]}>
      {logs.map((l) => (
        <MiniCover
          key={l.book.id}
          book={l.book}
          width={posterWidth}
          rating={showRating ? l.rating : undefined}
          liked={showRating ? l.isFavorite : undefined}
        />
      ))}
    </View>
  );
}

interface ProfileLibraryProps {
  logs: BookLog[];
  blogPosts?: BlogPost[];
  favoriteBookIds?: string[];
  showWatchlist?: boolean;
  sidebarExtra?: React.ReactNode;
  mainExtra?: React.ReactNode;
  activeTab?: ProfileTab;
  onTabChange?: (tab: ProfileTab) => void;
}

/** Letterboxd-style two-column profile body: bordered sub-nav, favorites/activity/reviews + watchlist/ratings sidebar. */
export function ProfileLibrary({
  logs,
  blogPosts = [],
  favoriteBookIds,
  showWatchlist = true,
  sidebarExtra,
  mainExtra,
  activeTab,
  onTabChange,
}: ProfileLibraryProps) {
  const colors = useOkuboxdTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE_BREAKPOINT;
  const [internalTab, setInternalTab] = useState<ProfileTab>('profile');

  const currentTab = activeTab ?? internalTab;
  const setTab = (next: ProfileTab) => {
    if (onTabChange) onTabChange(next);
    else setInternalTab(next);
  };

  const pageWidth = Math.min(width, PAGE_MAX_WIDTH) - 32;
  const sidebarWidth = isWide ? 256 : pageWidth;
  const mainWidth = isWide ? pageWidth - sidebarWidth - 28 : pageWidth;

  const data = useMemo(() => {
    const sorted = [...logs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const read = sorted.filter((l) => l.shelf === 'read');
    const rated = sorted.filter((l) => l.rating);
    const buckets: Record<string, number> = {};
    for (let v = 0.5; v <= 5; v += 0.5) buckets[v.toFixed(1)] = 0;
    let sum = 0;
    for (const l of rated) {
      buckets[(l.rating as number).toFixed(1)] += 1;
      sum += l.rating as number;
    }
    const favMap = new Map(sorted.map((l) => [l.book.id, l]));
    const pinnedFavs: BookLog[] = [];
    const seenFav = new Set<string>();
    for (const id of favoriteBookIds ?? []) {
      if (!id || seenFav.has(id)) continue;
      const hit = favMap.get(id);
      if (hit) {
        pinnedFavs.push(hit);
        seenFav.add(id);
      }
    }
    const otherFavs = sorted.filter((l) => l.isFavorite && !seenFav.has(l.book.id));
    const favorites = [...pinnedFavs, ...otherFavs];

    return {
      allSorted: sorted,
      read,
      totalLists: sorted.filter((l) => l.shelf === 'want_to_read').length,
      favorites,
      activity: sorted.slice(0, 12),
      wantToRead: sorted.filter((l) => l.shelf === 'want_to_read'),
      reviews: sorted.filter((l) => l.review && l.review.trim()),
      buckets,
      maxBucket: Math.max(1, ...Object.values(buckets)),
      average: rated.length ? sum / rated.length : 0,
      ratedCount: rated.length,
    };
  }, [logs, favoriteBookIds]);

  const renderReviewsList = (items: BookLog[], emptyMessage: string) =>
    items.length > 0 ? (
      items.map((l) => (
        <View key={l.book.id} style={[styles.reviewRow, { borderBottomColor: colors.border }]}>
          <MiniCover book={l.book} width={54} />
          <View style={styles.reviewBody}>
            <Text numberOfLines={1} style={[styles.reviewTitle, { color: colors.text }]}>
              {formatBookTitle(l.book.title, l.book.language)}
            </Text>
            <View style={styles.reviewMeta}>
              {l.rating ? <StarRating rating={l.rating} readonly size={12} /> : null}
              {l.isFavorite ? <Ionicons name="heart" size={12} color={colors.favorite} /> : null}
            </View>
            <Text numberOfLines={3} style={[styles.reviewText, { color: colors.textSecondary }]}>
              {l.review}
            </Text>
          </View>
        </View>
      ))
    ) : (
      <Text style={[styles.emptyFlush, { color: colors.textMuted }]}>{emptyMessage}</Text>
    );

  const filteredListMap: Record<
    'books' | 'want' | 'favorites',
    { title: string; items: BookLog[] }
  > = {
    books: { title: 'Okuduğum Kitaplar', items: data.read },
    want: { title: 'Okuyacağım Kitaplar', items: data.wantToRead },
    favorites: { title: 'Beğendiğim Kitaplar', items: data.favorites },
  };

  return (
    <View style={styles.container}>
      {/* Full-width Letterboxd-style sub-navigation bar (compact & borderless-box on mobile) */}
      <View
        style={[
          styles.subNav,
          !isWide && styles.subNavMobile,
          {
            backgroundColor: isWide ? colors.surface : 'transparent',
            borderColor: colors.border,
          },
        ]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.subNavContent, isWide && styles.subNavContentWide]}>
          {SUB_TABS.map((t) => {
            const active = currentTab === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => setTab(t.id)}
                style={[
                  styles.subNavBtn,
                  !isWide && styles.subNavBtnMobile,
                  active && { borderBottomColor: colors.want, borderBottomWidth: 2 },
                ]}>
                <Text
                  style={[
                    styles.subNavText,
                    !isWide && styles.subNavTextMobile,
                    { color: active ? colors.text : colors.textSecondary },
                    active && styles.subNavTextActive,
                  ]}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
        {isWide ? (
          <View style={styles.subNavRightIcons}>
            <Pressable
              onPress={() => router.push('/(tabs)/search')}
              hitSlop={8}
              accessibilityLabel="Kitap Ara"
              style={styles.subNavIconBtn}>
              <Ionicons name="search-outline" size={16} color={colors.textMuted} />
            </Pressable>
            <Pressable
              onPress={() => router.push('/(tabs)/blog')}
              hitSlop={8}
              accessibilityLabel="Blog Akışı"
              style={styles.subNavIconBtn}>
              <Ionicons name="newspaper-outline" size={16} color={colors.textMuted} />
            </Pressable>
          </View>
        ) : null}
      </View>

      {currentTab === 'profile' ? (
        <View style={[styles.columns, isWide && styles.columnsWide]}>
          {/* Left Main Column */}
          <View style={[styles.mainCol, isWide && styles.mainColWide]}>
            <SectionHeader
              title="Favori Kitaplar"
              right={data.favorites.length > 4 ? 'Tümü' : undefined}
              onPressRight={data.favorites.length > 4 ? () => setTab('favorites') : undefined}
              noMargin
            />
            {data.favorites.length > 0 ? (
              isWide ? (
                <PosterGrid
                  logs={data.favorites.slice(0, 4)}
                  columns={4}
                  containerWidth={mainWidth}
                />
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.railFlush}>
                  {data.favorites.slice(0, 8).map((l) => (
                    <MiniCover key={l.book.id} book={l.book} width={88} />
                  ))}
                </ScrollView>
              )
            ) : (
              <Text style={[styles.emptyFlush, { color: colors.textMuted }]}>
                Henüz favori kitap yok.
              </Text>
            )}

            <SectionHeader
              title="Son Aktivite"
              right={data.read.length > 0 ? 'Tümü' : undefined}
              onPressRight={data.read.length > 0 ? () => setTab('books') : undefined}
              noMargin
            />
            {data.read.length > 0 ? (
              isWide ? (
                <PosterGrid
                  logs={data.read.slice(0, 4)}
                  columns={4}
                  containerWidth={mainWidth}
                  showRating
                />
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.railFlush}>
                  {data.read.slice(0, 4).map((l) => (
                    <MiniCover
                      key={l.book.id}
                      book={l.book}
                      width={88}
                      rating={l.rating}
                      liked={l.isFavorite}
                    />
                  ))}
                </ScrollView>
              )
            ) : (
              <Text style={[styles.emptyFlush, { color: colors.textMuted }]}>
                Henüz okunan kitap yok.
              </Text>
            )}

            <SectionHeader
              title="Son İncelemeler"
              right={data.reviews.length > 4 ? 'Tümü' : undefined}
              onPressRight={data.reviews.length > 4 ? () => setTab('reviews') : undefined}
              noMargin
            />
            {renderReviewsList(data.reviews.slice(0, 4), 'Henüz inceleme yok.')}

            {mainExtra}
          </View>

          {/* Right Sidebar Column */}
          <View style={[styles.sidebarCol, isWide && styles.sidebarColWide]}>
            {showWatchlist ? (
              <>
                <SectionHeader
                  title="Okuyacağım"
                  right={data.totalLists > 0 ? `${data.totalLists} · Tümü` : `${data.totalLists}`}
                  onPressRight={() => setTab('want')}
                  noMargin
                />
                {isWide ? (
                  <WatchlistStack
                    books={data.wantToRead.map((l) => l.book)}
                    width={sidebarWidth}
                    onPress={() => setTab('want')}
                  />
                ) : data.wantToRead.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.railFlush}>
                    {data.wantToRead.slice(0, 10).map((l) => (
                      <MiniCover key={l.book.id} book={l.book} width={82} />
                    ))}
                  </ScrollView>
                ) : (
                  <Text style={[styles.emptyFlush, { color: colors.textMuted }]}>
                    Okuma listen henüz boş.
                  </Text>
                )}
              </>
            ) : null}

            <SectionHeader
              title="Puanlar"
              right={
                data.ratedCount > 0 ? `${data.ratedCount} · ort. ${data.average.toFixed(1)}` : undefined
              }
              noMargin
            />
            <View style={[styles.histogramCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.histogram}>
                {Object.entries(data.buckets).map(([key, count]) => (
                  <View key={key} style={styles.histCol}>
                    <View
                      style={[
                        styles.histBar,
                        {
                          height: Math.max(4, (count / data.maxBucket) * 52),
                          backgroundColor: count > 0 ? colors.star : colors.border,
                        },
                      ]}
                    />
                  </View>
                ))}
              </View>
              <View style={styles.histFoot}>
                <Ionicons name="star" size={10} color={colors.textMuted} />
                <View style={styles.histFootRight}>
                  <Ionicons name="star" size={10} color={colors.textMuted} />
                  <Ionicons name="star" size={10} color={colors.textMuted} />
                  <Ionicons name="star" size={10} color={colors.textMuted} />
                  <Ionicons name="star" size={10} color={colors.textMuted} />
                  <Ionicons name="star" size={10} color={colors.textMuted} />
                </View>
              </View>
            </View>

            {sidebarExtra}
          </View>
        </View>
      ) : currentTab === 'reviews' ? (
        <View style={styles.tabBody}>
          <SectionHeader title="Tüm İncelemeler" right={`${data.reviews.length}`} noMargin />
          {renderReviewsList(data.reviews, 'Henüz inceleme yok.')}
        </View>
      ) : currentTab === 'diary' ? (
        <View style={styles.tabBody}>
          <SectionHeader title="Okuma Günlüğü" right={`${data.allSorted.length} kayıt`} noMargin />
          {data.allSorted.length > 0 ? (
            data.allSorted.map((l) => {
              const dt = new Date(l.updatedAt);
              const day = Number.isNaN(dt.getTime()) ? '' : dt.getDate().toString().padStart(2, '0');
              const mon = Number.isNaN(dt.getTime())
                ? ''
                : dt.toLocaleDateString('tr-TR', { month: 'short' }).toLocaleUpperCase('tr-TR');
              return (
                <View key={l.book.id} style={[styles.diaryRow, { borderBottomColor: colors.border }]}>
                  <View style={[styles.diaryDateBox, { backgroundColor: colors.surfaceElevated }]}>
                    <Text style={[styles.diaryDay, { color: colors.text }]}>{day}</Text>
                    <Text style={[styles.diaryMon, { color: colors.textMuted }]}>{mon}</Text>
                  </View>
                  <MiniCover book={l.book} width={44} />
                  <View style={styles.reviewBody}>
                    <Text numberOfLines={1} style={[styles.reviewTitle, { color: colors.text }]}>
                      {formatBookTitle(l.book.title, l.book.language)}
                    </Text>
                    <View style={styles.reviewMeta}>
                      <Text style={{ fontSize: 12, color: colors.textMuted }}>
                        {l.shelf === 'read' ? 'Okudum' : l.shelf === 'want_to_read' ? 'Okuyacağım' : 'Kayıt'}
                      </Text>
                      {l.rating ? <StarRating rating={l.rating} readonly size={12} /> : null}
                      {l.isFavorite ? <Ionicons name="heart" size={12} color={colors.favorite} /> : null}
                    </View>
                  </View>
                </View>
              );
            })
          ) : (
            <Text style={[styles.emptyFlush, { color: colors.textMuted }]}>
              Günlüğünde henüz kayıt yok.
            </Text>
          )}
        </View>
      ) : currentTab === 'blog' ? (
        <View style={styles.tabBody}>
          <SectionHeader
            title="Blog Yazılarım"
            right="Bloga Git"
            onPressRight={() => router.push('/(tabs)/blog')}
            noMargin
          />
          {blogPosts.length > 0 ? (
            blogPosts.map((post) => (
              <Pressable
                key={post.id}
                onPress={() => router.push('/(tabs)/blog')}
                style={[styles.reviewRow, { borderBottomColor: colors.border }]}>
                <MiniCover book={post.book} width={50} />
                <View style={styles.reviewBody}>
                  <Text numberOfLines={1} style={[styles.reviewTitle, { color: colors.text }]}>
                    {post.title}
                  </Text>
                  <Text numberOfLines={2} style={[styles.reviewText, { color: colors.textSecondary }]}>
                    {post.body}
                  </Text>
                </View>
              </Pressable>
            ))
          ) : (
            <Text style={[styles.emptyFlush, { color: colors.textMuted }]}>
              Henüz yayınlanmış blog yazın yok.
            </Text>
          )}
        </View>
      ) : (
        <View style={styles.tabBody}>
          <SectionHeader
            title={filteredListMap[currentTab].title}
            right={`${filteredListMap[currentTab].items.length} kitap`}
            noMargin
          />
          {filteredListMap[currentTab].items.length > 0 ? (
            <PosterGrid
              logs={filteredListMap[currentTab].items}
              columns={isWide ? 5 : 3}
              containerWidth={pageWidth}
              showRating
            />
          ) : (
            <Text style={[styles.emptyFlush, { color: colors.textMuted }]}>
              Bu listede henüz kitap yok.
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginTop: 22,
    marginBottom: 10,
    paddingBottom: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionHeaderFlush: {
    marginHorizontal: 0,
  },
  sectionTitle: { fontSize: 13, fontWeight: '800', letterSpacing: 0.2 },
  sectionRight: { fontSize: 12, fontWeight: '600' },

  headerStatsRow: { flexDirection: 'row', alignItems: 'center' },
  headerStatCell: { alignItems: 'center', paddingHorizontal: 13, gap: 2 },
  headerStatVal: { fontSize: 21, fontWeight: '800', letterSpacing: -0.3 },
  headerStatLabel: { fontSize: 9.5, fontWeight: '700', letterSpacing: 0.7 },

  subNav: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 0,
    marginBottom: 14,
    paddingHorizontal: 6,
  },
  subNavMobile: {
    borderWidth: 0,
    borderBottomWidth: 1,
    paddingHorizontal: 0,
    marginBottom: 10,
  },
  subNavContent: { paddingHorizontal: 4 },
  subNavContentWide: { flexGrow: 1, justifyContent: 'center' },
  subNavRightIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingRight: 10,
    paddingLeft: 6,
  },
  subNavIconBtn: {
    padding: 4,
  },
  subNavBtn: {
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  subNavBtnMobile: {
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  subNavText: { fontSize: 13, fontWeight: '600' },
  subNavTextMobile: { fontSize: 12 },
  subNavTextActive: { fontWeight: '800' },

  columns: { gap: 24 },
  columnsWide: { flexDirection: 'row', alignItems: 'flex-start', gap: 28 },
  mainCol: { width: '100%' },
  mainColWide: { flex: 1, minWidth: 0 },
  sidebarCol: { width: '100%' },
  sidebarColWide: { width: 256 },

  posterGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  rail: { paddingHorizontal: 16, gap: 8 },
  railFlush: { gap: 8 },
  miniMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  emptyFlush: { fontSize: 13, fontStyle: 'italic' },

  watchlistEmpty: {
    borderWidth: 1,
    borderRadius: 0,
    padding: 16,
    alignItems: 'center',
  },
  watchlistBox: {
    borderWidth: 1,
    borderRadius: 0,
    padding: 8,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  watchlistInner: { position: 'relative', width: '100%' },
  watchlistItem: {
    position: 'absolute',
    top: 0,
    borderRadius: 0,
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 5,
    shadowOffset: { width: -2, height: 1 },
    elevation: 3,
  },

  histogramCard: {
    borderWidth: 1,
    borderRadius: 0,
    padding: 12,
  },
  histogram: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 56 },
  histCol: { flex: 1, justifyContent: 'flex-end' },
  histBar: { width: '100%', borderRadius: 2 },
  histFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  histFootRight: { flexDirection: 'row', alignItems: 'center', gap: 1 },

  tabBody: { paddingTop: 4 },
  reviewRow: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  reviewBody: { flex: 1, gap: 4 },
  reviewTitle: { fontSize: 15, fontWeight: '800' },
  reviewMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  reviewText: { fontSize: 13, lineHeight: 19 },
  diaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  diaryDateBox: {
    width: 42,
    height: 44,
    borderRadius: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  diaryDay: { fontSize: 15, fontWeight: '800' },
  diaryMon: { fontSize: 9.5, fontWeight: '700', letterSpacing: 0.5 },
  tagCloud: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 4 },
  tagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 0,
    borderWidth: 1,
  },
  tagBadgeText: { fontSize: 12.5, fontWeight: '700' },
  tagBadgeCount: { fontSize: 11.5, fontWeight: '600' },
});
