import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useLibrary } from '@/context/library-context';
import {
  CommunityEntryKind,
  CommunityFeedItem,
  CommunityReader,
  MOCK_COMMUNITY_FEED,
} from '@/data/community-feed';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';
import { formatBookTitle } from '@/utils/format-title';

export const COMMUNITY_FOLLOW_KEY = '@okuboxd/followed_community_v1';

type FeedFilter = 'all' | CommunityEntryKind;

function renderInlineStars(rating?: number): string {
  if (!rating || rating <= 0) return '';
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  return `${'★'.repeat(full)}${half ? '½' : ''}`;
}

function verbForKind(kind: CommunityEntryKind): string {
  switch (kind) {
    case 'quote':
      return 'alıntı ekledi';
    case 'blog':
      return 'blog yazdı';
    default:
      return 'okudu ve inceledi';
  }
}

interface CommunityFeedSidebarProps {
  maxHeight?: number;
}

/**
 * Minimal Letterboxd-inspired vertical timeline activity stream:
 * transparent background, uppercase tracked header, vertical hairline spine with
 * dots, inline half-star glyphs, and clickable reader profiles to discover & follow.
 */
export function CommunityFeedSidebar({ maxHeight }: CommunityFeedSidebarProps) {
  const colors = useOkuboxdTheme();
  const router = useRouter();
  const { logs, blogPosts, profileName, profileSettings } = useLibrary();

  const [filter, setFilter] = useState<FeedFilter>('all');
  const [followedIds, setFollowedIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(COMMUNITY_FOLLOW_KEY).then((raw) => {
      if (!active || !raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setFollowedIds(parsed as string[]);
      } catch {
        // ignore
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleFollow = (readerId: string) => {
    setFollowedIds((prev) => {
      const next = prev.includes(readerId)
        ? prev.filter((id) => id !== readerId)
        : [...prev, readerId];
      void AsyncStorage.setItem(COMMUNITY_FOLLOW_KEY, JSON.stringify(next));
      return next;
    });
  };

  const openReaderProfile = (reader: CommunityReader) => {
    if (reader.id === 'me') {
      router.push('/(tabs)/profile');
      return;
    }
    router.push({ pathname: '/user/[username]', params: { username: reader.username } });
  };

  // Merge user's own published blog posts & logged quotes/reviews at the top
  const combinedFeed = useMemo<CommunityFeedItem[]>(() => {
    const me: CommunityReader = {
      id: 'me',
      name: profileName || 'Okuyucu',
      username: profileSettings.username || 'okuyucu',
      city: profileSettings.location || 'Türkiye',
      avatarColor: colors.accent,
      bio: profileSettings.bio || 'Okumeow okuru.',
      booksRead: Object.values(logs).filter((l) => l.shelf === 'read').length,
      followingCount: followedIds.length,
      followersCount: 0,
      favoriteBooks: Object.values(logs)
        .filter((l) => l.isFavorite)
        .slice(0, 3)
        .map((l) => formatBookTitle(l.book.title, l.book.language)),
      recentReadBooks: Object.values(logs)
        .filter((l) => l.shelf === 'read')
        .slice(0, 4)
        .map((l) => formatBookTitle(l.book.title, l.book.language)),
      wantToReadBooks: [],
    };

    const mine: CommunityFeedItem[] = [];
    for (const p of blogPosts.slice(0, 3)) {
      mine.push({
        id: `my_blog_${p.id}`,
        kind: 'blog',
        reader: me,
        bookTitle: formatBookTitle(p.book.title, p.book.language),
        bookAuthor: p.book.authors[0] ?? '',
        rating: p.rating,
        headline: p.title,
        text: p.body,
        timeAgo: 'şimdi',
        likes: 1,
      });
    }
    for (const l of Object.values(logs)) {
      if (l.quotes && l.quotes.length > 0) {
        const q = l.quotes[0];
        mine.push({
          id: `my_quote_${l.book.id}_${q.id}`,
          kind: 'quote',
          reader: me,
          bookTitle: formatBookTitle(l.book.title, l.book.language),
          bookAuthor: l.book.authors[0] ?? '',
          rating: l.rating,
          text: q.text,
          page: q.page,
          timeAgo: 'sen',
          likes: 1,
        });
      } else if (l.review && l.review.trim()) {
        mine.push({
          id: `my_rev_${l.book.id}`,
          kind: 'review',
          reader: me,
          bookTitle: formatBookTitle(l.book.title, l.book.language),
          bookAuthor: l.book.authors[0] ?? '',
          rating: l.rating,
          text: l.review.trim(),
          timeAgo: 'sen',
          likes: 1,
        });
      }
    }

    return [...mine.slice(0, 4), ...MOCK_COMMUNITY_FEED];
  }, [blogPosts, colors.accent, followedIds.length, logs, profileName, profileSettings]);

  const visibleItems = useMemo(
    () => (filter === 'all' ? combinedFeed : combinedFeed.filter((i) => i.kind === filter)),
    [combinedFeed, filter]
  );

  return (
    <View style={[styles.wrap, maxHeight ? { maxHeight } : undefined]}>
      {/* Letterboxd-style tracked uppercase header + hairline rule */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.textSecondary }]}>Satır Arası</Text>
        <View style={styles.filterRow}>
          {(
            [
              ['all', 'Tümü'],
              ['quote', 'Alıntı'],
              ['review', 'İnceleme'],
              ['blog', 'Blog'],
            ] as [FeedFilter, string][]
          ).map(([id, label]) => {
            const active = filter === id;
            return (
              <Pressable key={id} onPress={() => setFilter(id)} hitSlop={4}>
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? colors.accent : colors.textMuted },
                    active && styles.filterTextActive,
                  ]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Vertical timeline list */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.timelineList}>
        {visibleItems.map((item, idx) => {
          const isLast = idx === visibleItems.length - 1;
          const isMe = item.reader.id === 'me';
          const isFollowing = followedIds.includes(item.reader.id);
          const stars = renderInlineStars(item.rating);

          return (
            <View key={item.id} style={styles.timelineRow}>
              {/* Left timeline dot + vertical connecting spine */}
              <View style={styles.spineCol}>
                <View
                  style={[
                    styles.dot,
                    {
                      backgroundColor:
                        item.kind === 'quote'
                          ? colors.accent
                          : item.kind === 'blog'
                            ? colors.want
                            : colors.textMuted,
                    },
                  ]}
                />
                {!isLast ? (
                  <View style={[styles.spineLine, { backgroundColor: colors.border }]} />
                ) : null}
              </View>

              {/* Right natural-language activity sentence + subtle snippet */}
              <View style={styles.entryBody}>
                <Text style={[styles.sentence, { color: colors.textMuted }]}>
                  <Text
                    onPress={() => openReaderProfile(item.reader)}
                    style={[styles.userInline, { color: colors.textSecondary }]}>
                    {item.reader.username}
                  </Text>
                  {` ${verbForKind(item.kind)} `}
                  <Text style={[styles.bookInline, { color: colors.text }]}>
                    {item.bookTitle}
                  </Text>
                  {stars ? (
                    <Text style={[styles.starsInline, { color: colors.star }]}>{` ${stars}`}</Text>
                  ) : null}
                  <Text style={[styles.timeInline, { color: colors.textMuted }]}>
                    {` · ${item.timeAgo}`}
                  </Text>
                </Text>

                {item.kind === 'quote' ? (
                  <Text
                    numberOfLines={2}
                    style={[styles.quoteSnippet, { color: colors.textSecondary }]}>
                    “{item.text}”{item.page ? ` (s. ${item.page})` : ''}
                  </Text>
                ) : item.kind === 'blog' ? (
                  <Text
                    numberOfLines={2}
                    style={[styles.blogSnippet, { color: colors.textSecondary }]}>
                    {item.headline ? `${item.headline} — ` : ''}
                    {item.text}
                  </Text>
                ) : (
                  <Text
                    numberOfLines={2}
                    style={[styles.reviewSnippet, { color: colors.textMuted }]}>
                    {item.text}
                  </Text>
                )}

                {!isMe ? (
                  <View style={styles.microActions}>
                    <Pressable onPress={() => openReaderProfile(item.reader)} hitSlop={4}>
                      <Text style={[styles.microLink, { color: colors.textMuted }]}>Profili gör</Text>
                    </Pressable>
                    <Text style={[styles.microDot, { color: colors.border }]}>·</Text>
                    <Pressable onPress={() => toggleFollow(item.reader.id)} hitSlop={4}>
                      <Text
                        style={[
                          styles.microLink,
                          { color: isFollowing ? colors.want : colors.accent },
                        ]}>
                        {isFollowing ? 'Takip ediliyor ✓' : '+ Ekle'}
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 4,
  },
  header: {
    paddingBottom: 8,
    marginBottom: 12,
    borderBottomWidth: 1,
    gap: 6,
  },
  headerTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 10,
  },
  filterText: {
    fontSize: 11,
    fontWeight: '600',
  },
  filterTextActive: {
    fontWeight: '800',
  },

  timelineList: {
    paddingBottom: 16,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  spineCol: {
    width: 12,
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 5,
  },
  spineLine: {
    width: 1,
    flex: 1,
    marginTop: 3,
    marginBottom: -4,
  },

  entryBody: {
    flex: 1,
    paddingBottom: 15,
    gap: 4,
  },
  sentence: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  userInline: {
    fontWeight: '700',
  },
  bookInline: {
    fontWeight: '800',
  },
  starsInline: {
    fontSize: 12,
    letterSpacing: 0.5,
  },
  timeInline: {
    fontSize: 11.5,
  },
  quoteSnippet: {
    fontSize: 11.5,
    fontStyle: 'italic',
    lineHeight: 16,
  },
  blogSnippet: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  reviewSnippet: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  microActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 1,
  },
  microLink: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  microDot: {
    fontSize: 10.5,
  },
});
