import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookCover } from '@/components/book-cover';
import { ProUpgradeModal } from '@/components/pro-upgrade-modal';
import { Avatar } from '@/components/profile-view';
import { StarRating } from '@/components/star-rating';
import { PAGE_MAX_WIDTH, WIDE_BREAKPOINT } from '@/constants/okuboxd-theme';
import { useAuth } from '@/context/auth-context';
import { useLibrary } from '@/context/library-context';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';
import { cacheBooks } from '@/services/book-cache';
import { BlogPost, BookLog } from '@/types/book';
import { formatBookTitle } from '@/utils/format-title';

type BlogFilter = 'all' | 'no_spoilers';

function formatDateTr(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function estimateReadMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

function parseTags(raw: string): string[] {
  return raw
    .split(',')
    .map((t) => t.trim().replace(/^#+/, ''))
    .filter(Boolean)
    .slice(0, 6);
}

export default function BlogScreen() {
  const colors = useOkuboxdTheme();
  const router = useRouter();
  const { composeBookId } = useLocalSearchParams<{ composeBookId?: string }>();
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE_BREAKPOINT;

  const { configured, userId, profile } = useAuth();
  const {
    isPro,
    logs,
    blogPosts,
    profileName,
    profileSettings,
    publishBlogPost,
    updateBlogPost,
    deleteBlogPost,
  } = useLibrary();

  // Signed-in check: required when Supabase auth is configured; local profile works when unconfigured.
  const canPublishAccount = !configured || Boolean(userId);
  const authorDisplayName = (userId && profile?.display_name) || profileName || 'Okuyucu';
  const authorUsername = (userId && profile?.username) || profileSettings.username || undefined;

  const readLogs = useMemo<BookLog[]>(
    () =>
      Object.values(logs)
        .filter((l) => l.shelf === 'read')
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [logs]
  );

  const [filter, setFilter] = useState<BlogFilter>('all');
  const [selectedBookFilter, setSelectedBookFilter] = useState<string | null>(null);

  // Pro upgrade modal state
  const [proModalOpen, setProModalOpen] = useState(false);

  // Composer modal state
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [pickedBookId, setPickedBookId] = useState<string | null>(null);
  const [titleInput, setTitleInput] = useState('');
  const [bodyInput, setBodyInput] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [containsSpoilers, setContainsSpoilers] = useState(false);

  // Reader modal state
  const [activePost, setActivePost] = useState<BlogPost | null>(null);
  const [spoilerRevealed, setSpoilerRevealed] = useState(false);

  useEffect(() => {
    if (!composeBookId) return;
    const timer = setTimeout(() => {
      if (!isPro) {
        setProModalOpen(true);
        return;
      }
      if (readLogs.some((l) => l.book.id === composeBookId)) {
        setEditingPostId(null);
        setPickedBookId(composeBookId);
        setComposerOpen(true);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [composeBookId, isPro, readLogs]);

  const visiblePosts = useMemo(() => {
    return blogPosts.filter((p) => {
      if (filter === 'no_spoilers' && p.containsSpoilers) return false;
      if (selectedBookFilter && p.book.id !== selectedBookFilter) return false;
      return true;
    });
  }, [blogPosts, filter, selectedBookFilter]);

  const booksWithPosts = useMemo(() => {
    const map = new Map<string, BlogPost['book']>();
    for (const p of blogPosts) {
      if (!map.has(p.book.id)) map.set(p.book.id, p.book);
    }
    return Array.from(map.values());
  }, [blogPosts]);

  const openNewComposer = (preselectBookId?: string, bypassProCheck = false) => {
    if (!isPro && !bypassProCheck) {
      setProModalOpen(true);
      return;
    }
    setEditingPostId(null);
    setPickedBookId(preselectBookId ?? readLogs[0]?.book.id ?? null);
    setTitleInput('');
    setBodyInput('');
    setTagsInput('');
    setContainsSpoilers(false);
    setComposerOpen(true);
  };

  const openEditComposer = (post: BlogPost) => {
    if (!isPro) {
      setActivePost(null);
      setProModalOpen(true);
      return;
    }
    setActivePost(null);
    setEditingPostId(post.id);
    setPickedBookId(post.book.id);
    setTitleInput(post.title);
    setBodyInput(post.body);
    setTagsInput(post.tags.join(', '));
    setContainsSpoilers(post.containsSpoilers);
    setComposerOpen(true);
  };

  const openReader = (post: BlogPost) => {
    setSpoilerRevealed(!post.containsSpoilers);
    setActivePost(post);
  };

  const openBookDetail = (book: BlogPost['book']) => {
    cacheBooks([book]);
    setActivePost(null);
    router.push({ pathname: '/book/[id]', params: { id: book.id } });
  };

  const pickedReadLog = useMemo(
    () => readLogs.find((l) => l.book.id === pickedBookId) ?? null,
    [readLogs, pickedBookId]
  );

  const canSubmit =
    Boolean(titleInput.trim()) &&
    bodyInput.trim().length >= 10 &&
    (editingPostId !== null || Boolean(pickedReadLog));

  const handlePublish = () => {
    if (!canSubmit) return;
    const tags = parseTags(tagsInput);

    if (editingPostId) {
      updateBlogPost(editingPostId, {
        title: titleInput,
        body: bodyInput,
        tags,
        containsSpoilers,
      });
    } else if (pickedReadLog) {
      publishBlogPost({
        book: pickedReadLog.book,
        title: titleInput,
        body: bodyInput,
        tags,
        containsSpoilers,
        authorName: authorDisplayName,
        authorUsername,
        authorAvatarUri: profileSettings.avatarUri,
        authorAvatarColor: profileSettings.avatarColor,
        rating: pickedReadLog.rating,
      });
    }

    setComposerOpen(false);
  };

  const handleDelete = (postId: string) => {
    deleteBlogPost(postId);
    setActivePost(null);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={[]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <View style={styles.pageInner}>
          {/* Editorial Page Header */}
          <View style={[styles.headerRow, isWide && styles.headerRowWide]}>
            <View style={[styles.headerText, isWide && styles.headerTextWide]}>
              <View style={styles.titleBadgeRow}>
                <Text style={[styles.pageTitle, { color: colors.text }]}>Okuma Blogu</Text>
                <Pressable
                  onPress={() => setProModalOpen(true)}
                  style={[styles.proTag, { backgroundColor: colors.star }]}>
                  <Text style={styles.proTagText}>{isPro ? 'PRO AKTİF' : 'PRO'}</Text>
                </Pressable>
              </View>
              <Text style={[styles.pageSub, { color: colors.textSecondary }]}>
                Okuduğun kitaplar üzerine uzun notlar, incelemeler ve okuma denemeleri.
              </Text>
            </View>

            {canPublishAccount ? (
              <Pressable
                onPress={() => openNewComposer()}
                style={({ pressed }) => [
                  styles.writeBtn,
                  { backgroundColor: isPro ? colors.accent : colors.star },
                  pressed && { opacity: 0.85 },
                ]}>
                <Ionicons
                  name={isPro ? 'create-outline' : 'lock-closed-outline'}
                  size={16}
                  color={isPro ? colors.onAccent : '#1C1410'}
                />
                <Text
                  style={[
                    styles.writeBtnText,
                    { color: isPro ? colors.onAccent : '#1C1410' },
                  ]}>
                  {isPro ? 'Yazı Yaz' : 'Pro ile Yaz'}
                </Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={() => router.push('/(tabs)/profile')}
                style={({ pressed }) => [
                  styles.writeBtn,
                  { backgroundColor: colors.accent },
                  pressed && { opacity: 0.85 },
                ]}>
                <Ionicons name="log-in-outline" size={17} color={colors.onAccent} />
                <Text style={[styles.writeBtnText, { color: colors.onAccent }]}>
                  Yazmak İçin Giriş Yap
                </Text>
              </Pressable>
            )}
          </View>

          {/* Pro gate banner when user is on free plan; read-book requirement when Pro */}
          {!isPro ? (
            <View
              style={[
                styles.ruleBanner,
                { backgroundColor: colors.surface, borderColor: colors.star },
              ]}>
              <Ionicons name="sparkles" size={16} color={colors.star} />
              <Text style={[styles.ruleBannerText, { color: colors.textSecondary }]}>
                <Text style={{ fontWeight: '800', color: colors.text }}>
                  Kitap loglamak ve alıntı eklemek ücretsizdir.
                </Text>{' '}
                Blog yazısı yayınlamak için{' '}
                <Text style={{ fontWeight: '800', color: colors.accent }}>Okumeow Pro</Text>’ya
                yükseltebilirsin.
              </Text>
              <Pressable
                onPress={() => setProModalOpen(true)}
                style={[styles.ruleCta, { borderColor: colors.accent, backgroundColor: colors.accent }]}>
                <Text style={[styles.ruleCtaText, { color: colors.onAccent }]}>Pro’ya Yükselt</Text>
              </Pressable>
            </View>
          ) : (
            <View
              style={[
                styles.ruleBanner,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <Ionicons name="book-outline" size={16} color={colors.want} />
              <Text style={[styles.ruleBannerText, { color: colors.textSecondary }]}>
                {readLogs.length === 0 ? (
                  <>
                    Blog yazısı yayınlamak için önce ilgili kitabı{' '}
                    <Text style={{ fontWeight: '700', color: colors.text }}>Okudum</Text> olarak
                    kaydetmelisin.
                  </>
                ) : (
                  <>
                    <Text style={{ fontWeight: '700', color: colors.text }}>
                      {readLogs.length} okunmuş kitabın
                    </Text>{' '}
                    var — yalnızca Okudum rafındaki kitaplar hakkında blog yazısı yayınlayabilirsin.
                  </>
                )}
              </Text>
              {readLogs.length === 0 ? (
                <Pressable
                  onPress={() => router.push('/(tabs)/search')}
                  style={[styles.ruleCta, { borderColor: colors.want, backgroundColor: colors.wantSoft }]}>
                  <Text style={[styles.ruleCtaText, { color: colors.want }]}>Kitap Kaydet</Text>
                </Pressable>
              ) : null}
            </View>
          )}

          {/* Filter bar */}
          <View style={[styles.filterBar, { borderBottomColor: colors.border }]}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterPills}>
              <Pressable
                onPress={() => {
                  setFilter('all');
                  setSelectedBookFilter(null);
                }}
                style={({ pressed }) => [
                  styles.filterChip,
                  filter === 'all' &&
                    !selectedBookFilter && {
                      borderBottomWidth: 2,
                      borderBottomColor: colors.accent,
                    },
                  pressed && { opacity: 0.65 },
                ]}>
                <Text
                  style={[
                    styles.filterChipText,
                    {
                      color:
                        filter === 'all' && !selectedBookFilter
                          ? colors.accent
                          : colors.textSecondary,
                    },
                    filter === 'all' && !selectedBookFilter && styles.filterChipActive,
                  ]}>
                  Tümü ({blogPosts.length})
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setFilter((f) => (f === 'no_spoilers' ? 'all' : 'no_spoilers'))}
                style={({ pressed }) => [
                  styles.filterChip,
                  filter === 'no_spoilers' && {
                    borderBottomWidth: 2,
                    borderBottomColor: colors.want,
                  },
                  pressed && { opacity: 0.65 },
                ]}>
                <Text
                  style={[
                    styles.filterChipText,
                    {
                      color: filter === 'no_spoilers' ? colors.want : colors.textSecondary,
                    },
                    filter === 'no_spoilers' && styles.filterChipActive,
                  ]}>
                  Spoilersız
                </Text>
              </Pressable>

              {booksWithPosts.map((b) => {
                const active = selectedBookFilter === b.id;
                return (
                  <Pressable
                    key={b.id}
                    onPress={() => setSelectedBookFilter(active ? null : b.id)}
                    style={({ pressed }) => [
                      styles.filterChip,
                      active && {
                        borderBottomWidth: 2,
                        borderBottomColor: colors.accent,
                      },
                      pressed && { opacity: 0.65 },
                    ]}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.filterChipText,
                        { color: active ? colors.accent : colors.textSecondary, maxWidth: 160 },
                        active && styles.filterChipActive,
                      ]}>
                      {formatBookTitle(b.title, b.language)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Feed or Empty State */}
          {visiblePosts.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <Image
                source={require('../../../assets/images/blog-stars.png')}
                style={styles.emptyArt}
                contentFit="contain"
              />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {blogPosts.length === 0
                  ? 'Henüz Yayınlanmış Bir Blog Yazısı Yok'
                  : 'Bu Filtreye Uygun Yazı Bulunamadı'}
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                {blogPosts.length === 0
                  ? readLogs.length > 0
                    ? 'Okuduğun kitaplardan birini seçip ilk blog yazını hemen yayınlayabilirsin.'
                    : 'İlk blog yazını paylaşmak için önce Keşfet veya Ara sekmesinden bir kitabı Okudum olarak kaydet.'
                  : 'Filtreyi temizleyerek tüm yazıları görebilirsin.'}
              </Text>
              <View style={styles.emptyActions}>
                {readLogs.length > 0 && canPublishAccount ? (
                  <Pressable
                    onPress={() => openNewComposer()}
                    style={[styles.emptyPrimaryBtn, { backgroundColor: colors.accent }]}>
                    <Ionicons name="create-outline" size={16} color={colors.onAccent} />
                    <Text style={[styles.emptyPrimaryText, { color: colors.onAccent }]}>
                      İlk Yazını Yayınla
                    </Text>
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={() => router.push('/(tabs)/search')}
                    style={[styles.emptyPrimaryBtn, { backgroundColor: colors.accent }]}>
                    <Ionicons name="search" size={16} color={colors.onAccent} />
                    <Text style={[styles.emptyPrimaryText, { color: colors.onAccent }]}>
                      Kitap Ara ve Okudum İşaretle
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          ) : (
            <View style={styles.feedList}>
              {visiblePosts.map((post) => {
                const displayBookTitle = formatBookTitle(post.book.title, post.book.language);
                const mins = estimateReadMinutes(post.body);
                return (
                  <Pressable
                    key={post.id}
                    onPress={() => openReader(post)}
                    style={({ pressed }) => [
                      styles.postCard,
                      isWide && styles.postCardWide,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                      pressed && { opacity: 0.92 },
                    ]}>
                    {/* Book cover column */}
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        openBookDetail(post.book);
                      }}
                      style={styles.postCoverCol}>
                      <BookCover
                        uri={post.book.coverUrl}
                        title={displayBookTitle}
                        author={post.book.authors[0]}
                        width={isWide ? 96 : 74}
                        height={isWide ? 144 : 111}
                        borderRadius={5}
                      />
                    </Pressable>

                    {/* Editorial content column */}
                    <View style={styles.postContentCol}>
                      <View style={styles.postMetaTop}>
                        <Avatar
                          name={post.authorName}
                          size={22}
                          uri={post.authorAvatarUri}
                          bgColor={post.authorAvatarColor}
                        />
                        <Text style={[styles.postAuthor, { color: colors.text }]}>
                          {post.authorName}
                        </Text>
                        <Text style={[styles.metaDot, { color: colors.textMuted }]}>·</Text>
                        <Text style={[styles.postDate, { color: colors.textMuted }]}>
                          {formatDateTr(post.createdAt)}
                        </Text>
                        <Text style={[styles.metaDot, { color: colors.textMuted }]}>·</Text>
                        <Text style={[styles.postDate, { color: colors.textMuted }]}>
                          {mins} dk okuma
                        </Text>
                      </View>

                      <View style={styles.bookBadgeRow}>
                        <Text
                          numberOfLines={1}
                          style={[styles.postBookRef, { color: colors.want }]}>
                          {displayBookTitle}
                        </Text>
                        {post.rating ? (
                          <StarRating rating={post.rating} readonly size={12} />
                        ) : null}
                        {post.containsSpoilers ? (
                          <View
                            style={[
                              styles.spoilerPill,
                              { backgroundColor: colors.accentSoft, borderColor: colors.accent },
                            ]}>
                            <Text style={[styles.spoilerPillText, { color: colors.accent }]}>
                              Spoiler
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      <Text style={[styles.postTitle, { color: colors.text }]}>{post.title}</Text>

                      {post.containsSpoilers ? (
                        <Text style={[styles.spoilerNotice, { color: colors.textMuted }]}>
                          Bu yazı spoiler içeriyor — okumak için tıklayıp açabilirsin.
                        </Text>
                      ) : (
                        <Text
                          numberOfLines={3}
                          style={[styles.postExcerpt, { color: colors.textSecondary }]}>
                          {post.body}
                        </Text>
                      )}

                      <View style={styles.postFooter}>
                        <View style={styles.tagRow}>
                          {post.tags.map((tag) => (
                            <View
                              key={tag}
                              style={[
                                styles.tagChip,
                                {
                                  backgroundColor: colors.surfaceElevated,
                                  borderColor: colors.border,
                                },
                              ]}>
                              <Text style={[styles.tagChipText, { color: colors.textSecondary }]}>
                                #{tag}
                              </Text>
                            </View>
                          ))}
                        </View>

                        <View style={styles.readMoreRow}>
                          <Text style={[styles.readMoreText, { color: colors.accent }]}>
                            Yazıyı Oku
                          </Text>
                          <Ionicons name="arrow-forward" size={13} color={colors.accent} />
                        </View>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* ==================== COMPOSER MODAL ==================== */}
      <Modal
        visible={composerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setComposerOpen(false)}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setComposerOpen(false)} />
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {editingPostId ? 'Blog Yazısını Düzenle' : 'Yeni Blog Yazısı'}
              </Text>
              <Pressable onPress={() => setComposerOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>

            {!editingPostId && readLogs.length === 0 ? (
              <View style={styles.gateBody}>
                <View style={[styles.emptyIconWrap, { backgroundColor: colors.wantSoft }]}>
                  <Ionicons name="checkmark-done-circle-outline" size={30} color={colors.want} />
                </View>
                <Text style={[styles.gateTitle, { color: colors.text }]}>
                  Önce Bir Kitabı Okudum Olarak Kaydet
                </Text>
                <Text style={[styles.gateDesc, { color: colors.textSecondary }]}>
                  Okumeow Blog’da yalnızca okuyup logladığın kitaplar hakkında yazı yayınlayabilirsin.
                  Bir kitabın detay sayfasına girip “Okudum” butonuna tıklaman yeterli.
                </Text>
                <View style={styles.gateActions}>
                  <Pressable
                    onPress={() => {
                      setComposerOpen(false);
                      router.push('/(tabs)/search');
                    }}
                    style={[styles.emptyPrimaryBtn, { backgroundColor: colors.accent }]}>
                    <Ionicons name="search" size={15} color={colors.onAccent} />
                    <Text style={[styles.emptyPrimaryText, { color: colors.onAccent }]}>
                      Kitap Ara
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setComposerOpen(false);
                      router.push('/(tabs)');
                    }}
                    style={[
                      styles.gateSecondaryBtn,
                      { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                    ]}>
                    <Text style={[styles.gateSecondaryText, { color: colors.text }]}>
                      Keşfet’e Git
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <ScrollView
                style={styles.modalScroll}
                contentContainerStyle={styles.modalScrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}>
                {/* Step 1: Pick a read book */}
                {!editingPostId ? (
                  <View style={styles.fieldBlock}>
                    <View style={styles.fieldLabelRow}>
                      <Text style={[styles.fieldLabel, { color: colors.text }]}>
                        Okuduğun Kitabı Seç
                      </Text>
                      <Pressable
                        onPress={() => {
                          setComposerOpen(false);
                          router.push('/(tabs)/search');
                        }}>
                        <Text style={[styles.fieldActionLink, { color: colors.accent }]}>
                          + Başka Kitap Logla
                        </Text>
                      </Pressable>
                    </View>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.bookPickerRow}>
                      {readLogs.map((log) => {
                        const selected = log.book.id === pickedBookId;
                        const label = formatBookTitle(log.book.title, log.book.language);
                        return (
                          <Pressable
                            key={log.book.id}
                            onPress={() => setPickedBookId(log.book.id)}
                            style={[
                              styles.pickBookCard,
                              {
                                backgroundColor: selected
                                  ? colors.accentSoft
                                  : colors.background,
                                borderColor: selected ? colors.accent : colors.border,
                              },
                            ]}>
                            <BookCover
                              uri={log.book.coverUrl}
                              title={label}
                              author={log.book.authors[0]}
                              width={42}
                              height={63}
                              borderRadius={4}
                            />
                            <View style={styles.pickBookInfo}>
                              <Text
                                numberOfLines={2}
                                style={[styles.pickBookTitle, { color: colors.text }]}>
                                {label}
                              </Text>
                              <Text
                                numberOfLines={1}
                                style={[styles.pickBookAuthor, { color: colors.textMuted }]}>
                                {log.book.authors[0]}
                              </Text>
                              {log.rating ? (
                                <StarRating rating={log.rating} readonly size={10} />
                              ) : null}
                            </View>
                            {selected ? (
                              <Ionicons
                                name="checkmark-circle"
                                size={18}
                                color={colors.accent}
                              />
                            ) : null}
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  </View>
                ) : null}

                {/* Step 2: Blog title */}
                <View style={styles.fieldBlock}>
                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Yazı Başlığı</Text>
                  <TextInput
                    value={titleInput}
                    onChangeText={setTitleInput}
                    placeholder="Örn: Kürk Mantolu Madonna’da Yalnızlığın Sessiz Müziği"
                    placeholderTextColor={colors.textMuted}
                    style={[
                      styles.textInput,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                  />
                </View>

                {/* Step 3: Blog body */}
                <View style={styles.fieldBlock}>
                  <View style={styles.fieldLabelRow}>
                    <Text style={[styles.fieldLabel, { color: colors.text }]}>Blog Metni</Text>
                    <Text style={[styles.charHint, { color: colors.textMuted }]}>
                      {bodyInput.trim().length} karakter
                    </Text>
                  </View>
                  <TextInput
                    value={bodyInput}
                    onChangeText={setBodyInput}
                    placeholder="Kitap sende hangi hisleri uyandırdı? Altını çizdiğin cümleleri ve düşüncelerini yaz..."
                    placeholderTextColor={colors.textMuted}
                    multiline
                    textAlignVertical="top"
                    style={[
                      styles.textArea,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                  />
                </View>

                {/* Step 4: Tags */}
                <View style={styles.fieldBlock}>
                  <Text style={[styles.fieldLabel, { color: colors.text }]}>
                    Etiketler (virgülle ayır)
                  </Text>
                  <TextInput
                    value={tagsInput}
                    onChangeText={setTagsInput}
                    placeholder="inceleme, klasikler, alıntılar"
                    placeholderTextColor={colors.textMuted}
                    style={[
                      styles.textInput,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                  />
                </View>

                {/* Spoiler toggle */}
                <View
                  style={[
                    styles.spoilerRow,
                    { backgroundColor: colors.background, borderColor: colors.border },
                  ]}>
                  <View style={styles.spoilerRowText}>
                    <Text style={[styles.spoilerLabel, { color: colors.text }]}>
                      Spoiler İçerir
                    </Text>
                    <Text style={[styles.spoilerHint, { color: colors.textMuted }]}>
                      Kitabın sonu veya önemli sürprizlerinden bahsediyorsan işaretle.
                    </Text>
                  </View>
                  <Switch
                    value={containsSpoilers}
                    onValueChange={setContainsSpoilers}
                    trackColor={{ false: colors.border, true: colors.accent }}
                    thumbColor={colors.surface}
                  />
                </View>
              </ScrollView>
            )}

            {editingPostId || readLogs.length > 0 ? (
              <View style={[styles.modalFooter, { borderTopColor: colors.border }]}>
                <Pressable
                  onPress={() => setComposerOpen(false)}
                  style={[
                    styles.cancelBtn,
                    { borderColor: colors.border, backgroundColor: colors.background },
                  ]}>
                  <Text style={[styles.cancelBtnText, { color: colors.textSecondary }]}>
                    Vazgeç
                  </Text>
                </Pressable>
                <Pressable
                  onPress={handlePublish}
                  disabled={!canSubmit}
                  style={[
                    styles.publishBtn,
                    {
                      backgroundColor: canSubmit ? colors.accent : colors.border,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.publishBtnText,
                      { color: canSubmit ? colors.onAccent : colors.textMuted },
                    ]}>
                    {editingPostId ? 'Değişiklikleri Kaydet' : 'Blog Yazısını Yayınla'}
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ==================== READER MODAL ==================== */}
      <Modal
        visible={Boolean(activePost)}
        transparent
        animationType="fade"
        onRequestClose={() => setActivePost(null)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setActivePost(null)} />
          {activePost ? (
            <View
              style={[
                styles.modalCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                <View style={styles.readerHeaderMeta}>
                  <Avatar
                    name={activePost.authorName}
                    size={26}
                    uri={activePost.authorAvatarUri}
                    bgColor={activePost.authorAvatarColor}
                  />
                  <View>
                    <Text style={[styles.readerAuthor, { color: colors.text }]}>
                      {activePost.authorName}
                    </Text>
                    <Text style={[styles.readerDate, { color: colors.textMuted }]}>
                      {formatDateTr(activePost.createdAt)} ·{' '}
                      {estimateReadMinutes(activePost.body)} dk okuma
                    </Text>
                  </View>
                </View>
                <Pressable onPress={() => setActivePost(null)} hitSlop={8}>
                  <Ionicons name="close" size={22} color={colors.textSecondary} />
                </Pressable>
              </View>

              <ScrollView
                style={styles.modalScroll}
                contentContainerStyle={styles.modalScrollContent}
                showsVerticalScrollIndicator={false}>
                {/* Linked book banner */}
                <Pressable
                  onPress={() => openBookDetail(activePost.book)}
                  style={[
                    styles.readerBookCard,
                    { backgroundColor: colors.background, borderColor: colors.border },
                  ]}>
                  <BookCover
                    uri={activePost.book.coverUrl}
                    title={formatBookTitle(activePost.book.title, activePost.book.language)}
                    author={activePost.book.authors[0]}
                    width={46}
                    height={69}
                    borderRadius={4}
                  />
                  <View style={styles.readerBookInfo}>
                    <Text style={[styles.readerBookTitle, { color: colors.text }]}>
                      {formatBookTitle(activePost.book.title, activePost.book.language)}
                    </Text>
                    <Text style={[styles.readerBookAuthor, { color: colors.textSecondary }]}>
                      {activePost.book.authors.join(', ')}
                    </Text>
                    {activePost.rating ? (
                      <StarRating rating={activePost.rating} readonly size={12} />
                    ) : null}
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </Pressable>

                <Text style={[styles.readerTitle, { color: colors.text }]}>
                  {activePost.title}
                </Text>

                {activePost.tags.length > 0 ? (
                  <View style={styles.tagRow}>
                    {activePost.tags.map((tag) => (
                      <View
                        key={tag}
                        style={[
                          styles.tagChip,
                          {
                            backgroundColor: colors.surfaceElevated,
                            borderColor: colors.border,
                          },
                        ]}>
                        <Text style={[styles.tagChipText, { color: colors.textSecondary }]}>
                          #{tag}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                {activePost.containsSpoilers && !spoilerRevealed ? (
                  <View
                    style={[
                      styles.spoilerGateBox,
                      { backgroundColor: colors.accentSoft, borderColor: colors.accent },
                    ]}>
                    <Ionicons name="eye-off-outline" size={24} color={colors.accent} />
                    <Text style={[styles.spoilerGateTitle, { color: colors.accent }]}>
                      Bu Yazı Spoiler İçeriyor
                    </Text>
                    <Pressable
                      onPress={() => setSpoilerRevealed(true)}
                      style={[styles.spoilerRevealBtn, { backgroundColor: colors.accent }]}>
                      <Text style={[styles.spoilerRevealText, { color: colors.onAccent }]}>
                        Spoilerı Göster
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  <Text style={[styles.readerBody, { color: colors.text }]}>
                    {activePost.body}
                  </Text>
                )}
              </ScrollView>

              <View style={[styles.modalFooter, { borderTopColor: colors.border }]}>
                <Pressable
                  onPress={() => handleDelete(activePost.id)}
                  style={[
                    styles.deleteBtn,
                    { borderColor: colors.border, backgroundColor: colors.background },
                  ]}>
                  <Ionicons name="trash-outline" size={15} color={colors.danger} />
                  <Text style={[styles.deleteBtnText, { color: colors.danger }]}>Sil</Text>
                </Pressable>
                <Pressable
                  onPress={() => openEditComposer(activePost)}
                  style={[styles.publishBtn, { backgroundColor: colors.want }]}>
                  <Ionicons name="pencil-outline" size={15} color={colors.onWant} />
                  <Text style={[styles.publishBtnText, { color: colors.onWant }]}>Düzenle</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </Modal>

      <ProUpgradeModal
        visible={proModalOpen}
        onClose={() => setProModalOpen(false)}
        onUpgraded={() => openNewComposer(undefined, true)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 104,
  },
  pageInner: {
    width: '100%',
    maxWidth: PAGE_MAX_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 12,
  },

  headerRow: {
    flexDirection: 'column',
    gap: 10,
  },
  headerRowWide: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 16,
  },
  headerText: {
    gap: 4,
  },
  headerTextWide: {
    flex: 1,
  },
  titleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  proTag: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 0,
  },
  proTagText: {
    color: '#1C1410',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  pageSub: {
    fontSize: 14,
    lineHeight: 20,
  },
  writeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 0,
  },
  writeBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
  },

  ruleBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 0,
    borderWidth: 1,
  },
  ruleBannerText: {
    flex: 1,
    minWidth: 200,
    fontSize: 12.5,
    lineHeight: 18,
  },
  ruleCta: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 0,
    borderWidth: 1,
  },
  ruleCtaText: {
    fontSize: 12,
    fontWeight: '700',
  },

  filterBar: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 6,
  },
  filterPills: {
    gap: 18,
  },
  filterChip: {
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  filterChipText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  filterChipActive: {
    fontWeight: '800',
  },

  emptyCard: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 42,
    borderRadius: 0,
    borderWidth: 1,
    gap: 10,
  },
  emptyArt: {
    width: 112,
    height: 150,
    marginBottom: 4,
  },
  emptyIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 420,
  },
  emptyActions: {
    marginTop: 8,
    flexDirection: 'row',
    gap: 10,
  },
  emptyPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 0,
  },
  emptyPrimaryText: {
    fontSize: 13.5,
    fontWeight: '800',
  },

  feedList: {
    gap: 14,
  },
  postCard: {
    flexDirection: 'row',
    gap: 14,
    padding: 14,
    borderRadius: 0,
    borderWidth: 1,
  },
  postCardWide: {
    padding: 18,
    gap: 18,
  },
  postCoverCol: {
    alignSelf: 'flex-start',
  },
  postContentCol: {
    flex: 1,
    gap: 6,
  },
  postMetaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  postAuthor: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  metaDot: {
    fontSize: 12,
  },
  postDate: {
    fontSize: 12,
  },
  bookBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  postBookRef: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  spoilerPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 0,
    borderWidth: 1,
  },
  spoilerPillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  postTitle: {
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 24,
    letterSpacing: -0.2,
  },
  postExcerpt: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  spoilerNotice: {
    fontSize: 13,
    fontStyle: 'italic',
  },
  postFooter: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 0,
    borderWidth: 1,
  },
  tagChipText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  readMoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  readMoreText: {
    fontSize: 12.5,
    fontWeight: '700',
  },

  /* Modals */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 18, 15, 0.52)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 620,
    maxHeight: '88%',
    borderRadius: 0,
    borderWidth: 1,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  modalScroll: {
    flexGrow: 0,
  },
  modalScrollContent: {
    padding: 18,
    gap: 16,
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderTopWidth: 1,
  },

  gateBody: {
    alignItems: 'center',
    padding: 28,
    gap: 10,
  },
  gateTitle: {
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  gateDesc: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 400,
  },
  gateActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  gateSecondaryBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 0,
    borderWidth: 1,
  },
  gateSecondaryText: {
    fontSize: 13.5,
    fontWeight: '700',
  },

  fieldBlock: {
    gap: 7,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  fieldActionLink: {
    fontSize: 12,
    fontWeight: '700',
  },
  charHint: {
    fontSize: 11.5,
  },
  bookPickerRow: {
    gap: 10,
    paddingVertical: 2,
  },
  pickBookCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    borderRadius: 0,
    borderWidth: 1.5,
    width: 224,
  },
  pickBookInfo: {
    flex: 1,
    gap: 2,
  },
  pickBookTitle: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  pickBookAuthor: {
    fontSize: 11,
  },

  textInput: {
    borderWidth: 1,
    borderRadius: 0,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 0,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    minHeight: 160,
    lineHeight: 21,
  },
  spoilerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 12,
    borderRadius: 0,
    borderWidth: 1,
  },
  spoilerRowText: {
    flex: 1,
    gap: 2,
  },
  spoilerLabel: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  spoilerHint: {
    fontSize: 12,
  },

  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 0,
    borderWidth: 1,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  publishBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 0,
  },
  publishBtnText: {
    fontSize: 13,
    fontWeight: '800',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 0,
    borderWidth: 1,
    marginRight: 'auto',
  },
  deleteBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },

  /* Reader modal */
  readerHeaderMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  readerAuthor: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  readerDate: {
    fontSize: 11.5,
  },
  readerBookCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 0,
    borderWidth: 1,
  },
  readerBookInfo: {
    flex: 1,
    gap: 3,
  },
  readerBookTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  readerBookAuthor: {
    fontSize: 12,
  },
  readerTitle: {
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 29,
    letterSpacing: -0.3,
  },
  readerBody: {
    fontSize: 15,
    lineHeight: 24,
  },
  spoilerGateBox: {
    alignItems: 'center',
    padding: 24,
    borderRadius: 0,
    borderWidth: 1,
    gap: 10,
  },
  spoilerGateTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  spoilerRevealBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 0,
  },
  spoilerRevealText: {
    fontSize: 13,
    fontWeight: '800',
  },
});
