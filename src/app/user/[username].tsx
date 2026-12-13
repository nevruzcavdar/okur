import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COMMUNITY_FOLLOW_KEY } from '@/components/community-feed-sidebar';
import { Avatar, ProfileHeaderStats, ProfileLibrary } from '@/components/profile-view';
import { SpiralLoader } from '@/components/spiral-loader';
import { PAGE_MAX_WIDTH, WIDE_BREAKPOINT } from '@/constants/okuboxd-theme';
import { useAuth } from '@/context/auth-context';
import { useLibrary } from '@/context/library-context';
import {
  CommunityReader,
  getCommunityReaderByUsername,
  MOCK_COMMUNITY_FEED,
} from '@/data/community-feed';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';
import { searchBooks } from '@/services/book-api';
import { cacheBooks } from '@/services/book-cache';
import {
  acceptFriendRequest,
  fetchUserLogs,
  FriendEntry,
  getFriendships,
  getProfileByUsername,
  removeFriendship,
  sendFriendRequest,
  SocialProfile,
} from '@/services/social';
import { BlogPost, BookLog } from '@/types/book';

type RelationState = 'self' | 'accepted' | 'incoming' | 'outgoing' | 'none';

const communityLogsCache = new Map<string, { logs: BookLog[]; blogs: BlogPost[] }>();

/** Hydrates a community reader's favorite/watchlist books with real Open Library covers. */
async function hydrateCommunityReader(
  reader: CommunityReader
): Promise<{ logs: BookLog[]; blogs: BlogPost[] }> {
  const cached = communityLogsCache.get(reader.username);
  if (cached) return cached;

  const readerFeed = MOCK_COMMUNITY_FEED.filter((f) => f.reader.id === reader.id);
  const recentTitles = reader.recentReadBooks.slice(0, 4);
  const favTitles = reader.favoriteBooks.slice(0, 4);
  const wantTitles = reader.wantToReadBooks.slice(0, 4);
  const uniqueTitles = Array.from(new Set([...recentTitles, ...favTitles, ...wantTitles]));

  const resolved = await Promise.all(
    uniqueTitles.map(async (title) => {
      try {
        const res = await searchBooks(title);
        const match = res.find((b) => b.coverUrl) ?? res[0];
        if (match) {
          cacheBooks([match]);
          return { query: title, book: match };
        }
      } catch {
        // ignore network hiccup
      }
      return {
        query: title,
        book: {
          id: `mock_${reader.id}_${title.toLowerCase().replace(/\s+/g, '_')}`,
          title,
          authors: ['Okumeow'],
          language: 'tur',
        },
      };
    })
  );

  const byQuery = new Map(resolved.map((r) => [r.query, r.book]));
  const now = Date.now();
  const logs: BookLog[] = [];
  const blogs: BlogPost[] = [];
  const favSet = new Set(favTitles.map((t) => t.toLowerCase()));

  // Most recent 4 read books appear first in "Son Aktivite"
  recentTitles.forEach((t, idx) => {
    const book = byQuery.get(t);
    if (!book || logs.some((l) => l.book.id === book.id)) return;
    const feedHit = readerFeed.find((f) => f.bookTitle.toLowerCase() === t.toLowerCase());
    logs.push({
      book,
      shelf: 'read',
      isFavorite: favSet.has(t.toLowerCase()),
      rating: feedHit?.rating ?? (idx === 0 ? 5 : idx % 2 === 1 ? 4.5 : 4),
      review: feedHit?.kind === 'review' ? feedHit.text : undefined,
      quotes:
        feedHit?.kind === 'quote'
          ? [{ id: `q_${reader.id}_r_${idx}`, text: feedHit.text, page: feedHit.page }]
          : undefined,
      updatedAt: new Date(now - (idx + 1) * 86400_000).toISOString(),
    });
  });

  favTitles.forEach((t, idx) => {
    const book = byQuery.get(t);
    if (!book) return;
    const feedHit = readerFeed.find((f) => f.bookTitle.toLowerCase() === t.toLowerCase());
    if (!logs.some((l) => l.book.id === book.id)) {
      logs.push({
        book,
        shelf: 'read',
        isFavorite: true,
        rating: feedHit?.rating ?? (idx % 2 === 0 ? 5 : 4.5),
        review: feedHit?.kind === 'review' ? feedHit.text : undefined,
        quotes:
          feedHit?.kind === 'quote'
            ? [{ id: `q_${reader.id}_${idx}`, text: feedHit.text, page: feedHit.page }]
            : undefined,
        updatedAt: new Date(now - (idx + 10) * 86400_000 * 3).toISOString(),
      });
    }

    if (feedHit?.kind === 'blog') {
      blogs.push({
        id: `cblog_${feedHit.id}`,
        book,
        title: feedHit.headline || feedHit.bookTitle,
        body: feedHit.text,
        tags: ['inceleme', 'okuma günlüğü'],
        authorName: reader.name,
        authorUsername: reader.username,
        authorAvatarColor: reader.avatarColor,
        rating: feedHit.rating,
        containsSpoilers: false,
        createdAt: new Date(now - 3600_000 * 4).toISOString(),
        updatedAt: new Date(now - 3600_000 * 4).toISOString(),
      });
    }
  });

  wantTitles.forEach((t, idx) => {
    const book = byQuery.get(t);
    if (!book || logs.some((l) => l.book.id === book.id)) return;
    logs.push({
      book,
      shelf: 'want_to_read',
      isFavorite: false,
      updatedAt: new Date(now - (idx + 25) * 86400_000 * 2).toISOString(),
    });
  });

  const payload = { logs, blogs };
  communityLogsCache.set(reader.username, payload);
  return payload;
}

async function fetchUserPageData(targetUsername: string, currentUserId: string | null) {
  const community = getCommunityReaderByUsername(targetUsername);
  if (community) {
    const { logs, blogs } = await hydrateCommunityReader(community);
    return {
      community,
      found: null as SocialProfile | null,
      matchedFriendship: null as FriendEntry | null,
      fetchedLogs: logs,
      fetchedBlogs: blogs,
    };
  }

  const found = await getProfileByUsername(targetUsername);
  if (!found) {
    return {
      community: null as CommunityReader | null,
      found: null,
      matchedFriendship: null,
      fetchedLogs: [] as BookLog[],
      fetchedBlogs: [] as BlogPost[],
    };
  }

  const isSelf = currentUserId === found.id;
  let matchedFriendship: FriendEntry | null = null;
  if (currentUserId && !isSelf) {
    const list = await getFriendships(currentUserId);
    matchedFriendship = list.find((f) => f.profile.id === found.id) ?? null;
  }

  const fetchedLogs =
    isSelf || matchedFriendship?.status === 'accepted' ? await fetchUserLogs(found.id) : [];

  return {
    community: null as CommunityReader | null,
    found,
    matchedFriendship,
    fetchedLogs,
    fetchedBlogs: [] as BlogPost[],
  };
}

export default function UserProfileScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const router = useRouter();
  const colors = useOkuboxdTheme();
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE_BREAKPOINT;
  const { userId } = useAuth();
  const { logs: myLogs } = useLibrary();

  const requestKey = `${username ?? ''}:${userId ?? ''}`;
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [communityReader, setCommunityReader] = useState<CommunityReader | null>(null);
  const [targetProfile, setTargetProfile] = useState<SocialProfile | null>(null);
  const [friendship, setFriendship] = useState<FriendEntry | null>(null);
  const [userLogs, setUserLogs] = useState<BookLog[]>([]);
  const [userBlogs, setUserBlogs] = useState<BlogPost[]>([]);
  const [followedCommunityIds, setFollowedCommunityIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const isLoading = loadedKey !== requestKey;

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(COMMUNITY_FOLLOW_KEY).then((raw) => {
      if (!active || !raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setFollowedCommunityIds(parsed as string[]);
      } catch {
        // ignore
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleCommunityFollow = (readerId: string) => {
    setFollowedCommunityIds((prev) => {
      const next = prev.includes(readerId)
        ? prev.filter((id) => id !== readerId)
        : [...prev, readerId];
      void AsyncStorage.setItem(COMMUNITY_FOLLOW_KEY, JSON.stringify(next));
      return next;
    });
  };

  const applyData = useCallback(
    (res: {
      community: CommunityReader | null;
      found: SocialProfile | null;
      matchedFriendship: FriendEntry | null;
      fetchedLogs: BookLog[];
      fetchedBlogs: BlogPost[];
    }) => {
      setCommunityReader(res.community);
      setTargetProfile(res.found);
      setFriendship(res.matchedFriendship);
      setUserLogs(res.fetchedLogs);
      setUserBlogs(res.fetchedBlogs);
    },
    []
  );

  useEffect(() => {
    if (!username) return;
    let active = true;
    fetchUserPageData(username, userId)
      .then((res) => {
        if (active) applyData(res);
      })
      .catch(() => {
        if (active) {
          applyData({
            community: null,
            found: null,
            matchedFriendship: null,
            fetchedLogs: [],
            fetchedBlogs: [],
          });
        }
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey);
      });
    return () => {
      active = false;
    };
  }, [username, userId, requestKey, applyData]);

  const relation: RelationState =
    targetProfile && userId === targetProfile.id
      ? 'self'
      : friendship?.status === 'accepted'
        ? 'accepted'
        : friendship?.status === 'pending'
          ? friendship.direction
          : 'none';

  const handleAction = async (action: 'add' | 'accept' | 'remove') => {
    if (!userId || !targetProfile || !username) return;
    setBusy(true);
    try {
      if (action === 'add') {
        await sendFriendRequest(userId, targetProfile.id);
      } else if (action === 'accept' && friendship) {
        await acceptFriendRequest(friendship.friendshipId);
      } else if (action === 'remove' && friendship) {
        await removeFriendship(friendship.friendshipId);
      }
      const res = await fetchUserPageData(username, userId);
      applyData(res);
    } catch {
      // Ignore transient errors
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <SpiralLoader size={52} color={colors.accent} />
      </SafeAreaView>
    );
  }

  if (!communityReader && !targetProfile) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <Ionicons name="person-outline" size={44} color={colors.textMuted} />
        <Text style={[styles.missingText, { color: colors.textSecondary }]}>
          Kullanıcı bulunamadı.
        </Text>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Ionicons name="arrow-back" size={14} color={colors.text} />
          <Text style={[styles.backBtnText, { color: colors.text }]}>Geri Dön</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const displayName =
    communityReader?.name || targetProfile?.display_name || targetProfile?.username || 'Okuyucu';
  const shownUsername = communityReader?.username || targetProfile?.username || '';
  const shownBio = communityReader?.bio || targetProfile?.bio || '';
  const shownCity = communityReader?.city;
  const avatarColor = communityReader?.avatarColor;
  const isFollowingCommunity = communityReader
    ? followedCommunityIds.includes(communityReader.id)
    : false;
  const displayedLogs = relation === 'self' ? Object.values(myLogs) : userLogs;

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: colors.background }]} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {!isWide ? (
          <View style={styles.mobileTopBar}>
            <Pressable onPress={() => router.back()} hitSlop={8} style={styles.mobileBack}>
              <Ionicons name="arrow-back" size={20} color={colors.text} />
              <Text style={[styles.mobileBackText, { color: colors.text }]}>Geri</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Letterboxd-style friend profile header */}
        <View style={[styles.headerRow, isWide && styles.headerRowWide]}>
          <View style={styles.headerBlock}>
            <Avatar name={displayName} size={isWide ? 96 : 74} bgColor={avatarColor} />
            <View style={styles.headerText}>
              <View style={styles.nameActionRow}>
                <Text style={[styles.displayName, { color: colors.text }]}>{displayName}</Text>

                {communityReader ? (
                  <>
                    <Pressable
                      onPress={() => toggleCommunityFollow(communityReader.id)}
                      style={({ pressed }) => [
                        styles.followPill,
                        {
                          backgroundColor: isFollowingCommunity ? colors.want : colors.accent,
                        },
                        pressed && { opacity: 0.85 },
                      ]}>
                      <Text style={[styles.followPillText, { color: colors.onAccent }]}>
                        {isFollowingCommunity ? 'TAKİP EDİLİYOR' : 'TAKİP ET'}
                      </Text>
                    </Pressable>
                    {communityReader.followsYou ? (
                      <Text style={[styles.followsYouText, { color: colors.textMuted }]}>
                        Seni takip ediyor
                      </Text>
                    ) : null}
                  </>
                ) : userId && relation !== 'self' ? (
                  relation === 'none' ? (
                    <Pressable
                      onPress={() => void handleAction('add')}
                      disabled={busy}
                      style={[styles.followPill, { backgroundColor: colors.accent }]}>
                      <Text style={[styles.followPillText, { color: colors.onAccent }]}>
                        TAKİP ET
                      </Text>
                    </Pressable>
                  ) : relation === 'accepted' ? (
                    <Pressable
                      onPress={() => void handleAction('remove')}
                      disabled={busy}
                      style={[styles.followPill, { backgroundColor: colors.want }]}>
                      <Text style={[styles.followPillText, { color: colors.onWant }]}>
                        TAKİP EDİLİYOR
                      </Text>
                    </Pressable>
                  ) : relation === 'incoming' ? (
                    <Pressable
                      onPress={() => void handleAction('accept')}
                      disabled={busy}
                      style={[styles.followPill, { backgroundColor: colors.accent }]}>
                      <Text style={[styles.followPillText, { color: colors.onAccent }]}>
                        İSTEĞİ KABUL ET
                      </Text>
                    </Pressable>
                  ) : (
                    <View
                      style={[
                        styles.followPill,
                        { backgroundColor: colors.surfaceElevated },
                      ]}>
                      <Text style={[styles.followPillText, { color: colors.textSecondary }]}>
                        İSTEK GÖNDERİLDİ
                      </Text>
                    </View>
                  )
                ) : null}
              </View>

              {shownBio ? (
                <Text style={[styles.bio, { color: colors.textSecondary }]}>{shownBio}</Text>
              ) : null}

              <View style={styles.metaLine}>
                {shownCity ? (
                  <View style={styles.metaChip}>
                    <Ionicons name="location-outline" size={13} color={colors.textMuted} />
                    <Text style={[styles.metaText, { color: colors.textMuted }]}>{shownCity}</Text>
                  </View>
                ) : null}
                <Text style={[styles.metaText, { color: colors.textMuted }]}>@{shownUsername}</Text>
              </View>
            </View>
          </View>

          <ProfileHeaderStats
            logs={displayedLogs}
            friendCount={communityReader ? communityReader.followersCount : 0}
            blogCount={userBlogs.length}
          />
        </View>

        {communityReader || relation === 'self' || relation === 'accepted' ? (
          <ProfileLibrary logs={displayedLogs} blogPosts={userBlogs} />
        ) : (
          <View
            style={[
              styles.lockedBox,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <Ionicons name="lock-closed-outline" size={26} color={colors.textMuted} />
            <Text style={[styles.lockedTitle, { color: colors.text }]}>
              Kitaplık yalnızca arkadaşlara açık
            </Text>
            <Text style={[styles.lockedDesc, { color: colors.textSecondary }]}>
              {displayName} kullanıcısının okuduğu kitapları, puanlarını ve incelemelerini görmek
              için arkadaşlık isteği gönder.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  missingText: { fontSize: 15 },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
  },
  backBtnText: { fontSize: 13, fontWeight: '700' },

  mobileTopBar: {
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  mobileBack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mobileBackText: {
    fontSize: 14,
    fontWeight: '700',
  },

  content: {
    paddingBottom: 48,
    paddingTop: 22,
    width: '100%',
    maxWidth: PAGE_MAX_WIDTH,
    alignSelf: 'center',
  },
  headerRow: { paddingHorizontal: 16, paddingBottom: 20, gap: 16 },
  headerRowWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 24,
  },
  headerBlock: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 16 },
  headerText: { flex: 1, gap: 6 },
  nameActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  displayName: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  followPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 4,
  },
  followPillText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  followsYouText: {
    fontSize: 12,
    fontWeight: '500',
  },
  bio: { fontSize: 13.5, lineHeight: 19 },
  metaLine: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  metaChip: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  metaText: { fontSize: 12.5, fontWeight: '500' },

  lockedBox: {
    margin: 16,
    padding: 24,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  lockedTitle: { fontSize: 15, fontWeight: '800' },
  lockedDesc: { fontSize: 13, lineHeight: 19, textAlign: 'center', maxWidth: 360 },
});
