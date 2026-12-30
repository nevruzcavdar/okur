import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import { BookBackdrop } from '@/components/book-backdrop';
import { BookGridCard } from '@/components/book-card';
import { BookCover } from '@/components/book-cover';
import { StarRating } from '@/components/star-rating';
import { PAGE_MAX_WIDTH } from '@/constants/okur-theme';
import { Fonts } from '@/constants/theme';
import { useLibrary } from '@/context/library-context';
import { useOkurTheme } from '@/hooks/use-okur-theme';
import { getBookDetails, isUsableContentDescription } from '@/services/book-api';
import {
  findBookEditions,
  getGoogleBookById,
  getSimilarBooks,
  isGoogleBookId,
  stripGoogleBookPrefix,
} from '@/services/booksService';
import { cacheBooks, getCachedBook } from '@/services/book-cache';
import {
  hasUntranslatedSubjects,
  mapKnownSubjectsSync,
  translateSubjectsToTurkish,
} from '@/services/subjects-tr';
import { Book, BookQuote, ShelfType } from '@/types/book';
import { formatBookTitle } from '@/utils/format-title';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

let quoteSeq = 0;
const nextQuoteId = () => `quote_${++quoteSeq}`;

function todayFormattedTr(): string {
  return new Date().toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function BookDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useOkurTheme();
  const { width } = useWindowDimensions();
  const isWide = width >= 760;
  const { getLog, setShelf, toggleFavorite, setRating, saveDiaryEntry, removeBook, profileName } =
    useLibrary();

  const existingLog = id ? getLog(id) : undefined;
  const initialBook = existingLog?.book ?? (id ? getCachedBook(id) : undefined);

  const [book, setBook] = useState<Book | undefined>(initialBook);
  const [isLoadingVolume, setIsLoadingVolume] = useState<boolean>(
    Boolean(!initialBook && id && isGoogleBookId(id)),
  );
  const [volumeError, setVolumeError] = useState<string | null>(null);
  const [detailsDoneFor, setDetailsDoneFor] = useState<string | undefined>();
  const [editorOpen, setEditorOpen] = useState(false);
  const [listsOpen, setListsOpen] = useState(false);
  const [editionsOpen, setEditionsOpen] = useState(false);
  const [editionsList, setEditionsList] = useState<Book[]>([]);
  const [isLoadingEditions, setIsLoadingEditions] = useState(false);
  const [editionsLoadedFor, setEditionsLoadedFor] = useState<string | undefined>();
  const [showActivity, setShowActivity] = useState(false);
  const [draftReview, setDraftReview] = useState('');
  const [draftIsRead, setDraftIsRead] = useState(true);
  const [draftReadDate, setDraftReadDate] = useState('');
  const [draftIsReread, setDraftIsReread] = useState(false);
  const [draftTags, setDraftTags] = useState('');
  const [draftRating, setDraftRating] = useState(0);
  const [draftIsFav, setDraftIsFav] = useState(false);
  const [draftQuotes, setDraftQuotes] = useState<BookQuote[]>([]);
  const [quoteComposerOpen, setQuoteComposerOpen] = useState(false);
  const [newQuoteText, setNewQuoteText] = useState('');
  const [newQuotePage, setNewQuotePage] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [similarBooks, setSimilarBooks] = useState<Book[]>([]);
  const [similarDoneFor, setSimilarDoneFor] = useState<string | undefined>();
  const isLoadingSimilar = Boolean(book && similarDoneFor !== book.id);

  const needsDescription = Boolean(id && book && !book.description);
  const needsSubjectsTr = Boolean(id && book && hasUntranslatedSubjects(book.subjects));
  const isLoadingDetails = needsDescription && detailsDoneFor !== id;

  useEffect(() => {
    if (!book) return;
    const controller = new AbortController();
    getSimilarBooks(book, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        cacheBooks(res);
        setSimilarBooks(res);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!controller.signal.aborted) setSimilarDoneFor(book.id);
      });
    return () => controller.abort();
  }, [book?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (book || !id || !isGoogleBookId(id)) return;
    const controller = new AbortController();

    getGoogleBookById(id, controller.signal)
      .then((fetched) => {
        if (controller.signal.aborted) return;
        if (fetched) {
          cacheBooks([fetched]);
          setBook(fetched);
        } else {
          setVolumeError('Kitap Google Books üzerinde bulunamadı.');
        }
      })
      .catch((err) => {
        if ((err as Error).name !== 'AbortError') {
          setVolumeError(
            err instanceof Error ? err.message : 'Kitap detayları yüklenirken bir hata oluştu.',
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingVolume(false);
      });

    return () => controller.abort();
  }, [book, id]);

  useEffect(() => {
    if (!id || !book || detailsDoneFor === id) return;
    if (isGoogleBookId(id)) {
      const controller = new AbortController();
      getBookDetails(id, controller.signal, {
        title: book.title,
        authors: book.authors,
        publishYear: book.publishYear,
        pageCount: book.pageCount,
        subjects: book.subjects,
        publisher: book.publisher,
        description: book.description,
      })
        .then((details) => {
          if (controller.signal.aborted) return;
          setBook((prev) =>
            prev
              ? {
                  ...prev,
                  description: details.description ?? prev.description,
                  descriptionLang: details.descriptionLang ?? prev.descriptionLang,
                  pageCount: prev.pageCount ?? details.pageCount,
                  subjects: prev.subjects?.length ? prev.subjects : details.subjects,
                  publisher: prev.publisher ?? details.publisher,
                  publishedDate: prev.publishedDate ?? details.publishedDate,
                  isbn: prev.isbn ?? details.isbn,
                  coverUrl: details.coverUrl ?? prev.coverUrl,
                }
              : prev,
          );
        })
        .catch(() => undefined)
        .finally(() => {
          if (!controller.signal.aborted) setDetailsDoneFor(id);
        });
      return () => controller.abort();
    }
    if (!isUsableContentDescription(book.description)) {
      const controller = new AbortController();

      getBookDetails(id, controller.signal, {
        editionKey: book.editionKey,
        language: book.language,
        title: book.title,
        authors: book.authors,
        publishYear: book.publishYear,
        pageCount: book.pageCount,
        subjects: book.subjects,
      })
        .then((details) => {
          if (controller.signal.aborted) return;
          setBook((prev) =>
            prev
              ? {
                  ...prev,
                  description: details.description ?? prev.description,
                  descriptionLang: details.descriptionLang ?? prev.descriptionLang,
                  subjects: details.subjects ?? prev.subjects,
                }
              : prev
          );
        })
        .catch(() => {
          // Core metadata is already visible; ignore detail failures.
        })
        .finally(() => {
          if (!controller.signal.aborted) setDetailsDoneFor(id);
        });

      return () => controller.abort();
    }

    if (needsSubjectsTr) {
      const controller = new AbortController();
      translateSubjectsToTurkish(book.subjects, controller.signal, 6)
        .then((subjects) => {
          if (controller.signal.aborted) return;
          setBook((prev) => (prev ? { ...prev, subjects } : prev));
        })
        .catch(() => undefined)
        .finally(() => {
          if (!controller.signal.aborted) setDetailsDoneFor(id);
        });

      return () => controller.abort();
    }
  }, [id, detailsDoneFor, book, needsSubjectsTr]);

  if (!book) {
    if (isLoadingVolume) {
      return (
        <View style={[styles.center, { backgroundColor: colors.background }]}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={[styles.missingText, { color: colors.textSecondary }]}>
            Kitap detayları yükleniyor...
          </Text>
        </View>
      );
    }
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Ionicons
          name={volumeError ? 'alert-circle-outline' : 'book-outline'}
          size={44}
          color={volumeError ? colors.danger : colors.textMuted}
        />
        <Text style={[styles.missingText, { color: colors.textSecondary }]}>
          {volumeError ?? 'Kitap bilgisi bulunamadı.'}
        </Text>
      </View>
    );
  }

  const haptic = () => {
    if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleShelfPress = (target: ShelfType) => {
    haptic();
    setShelf(book, target);
  };

  const openEditor = () => {
    setDraftReview(existingLog?.review ?? '');
    setDraftIsRead(existingLog?.shelf ? existingLog.shelf === 'read' : true);
    setDraftReadDate(existingLog?.readDate || todayFormattedTr());
    setDraftIsReread(Boolean(existingLog?.isReread));
    setDraftTags((existingLog?.tags ?? []).join(', '));
    setDraftRating(existingLog?.rating ?? 0);
    setDraftIsFav(Boolean(existingLog?.isFavorite));
    setDraftQuotes(existingLog?.quotes ?? []);
    setQuoteComposerOpen(false);
    setNewQuoteText('');
    setNewQuotePage('');
    setEditorOpen(true);
  };

  const handleAddDraftQuote = () => {
    const clean = newQuoteText.trim();
    if (!clean) return;
    setDraftQuotes((prev) => [
      ...prev,
      { id: nextQuoteId(), text: clean, page: newQuotePage.trim() || undefined },
    ]);
    setNewQuoteText('');
    setNewQuotePage('');
    setQuoteComposerOpen(false);
  };

  const handleRemoveDraftQuote = (qid: string) => {
    setDraftQuotes((prev) => prev.filter((q) => q.id !== qid));
  };

  const saveReview = () => {
    const parsedTags = draftTags
      .split(',')
      .map((t) => t.trim().replace(/^#+/, ''))
      .filter(Boolean)
      .slice(0, 8);
    const finalQuotes = newQuoteText.trim()
      ? [
          ...draftQuotes,
          { id: nextQuoteId(), text: newQuoteText.trim(), page: newQuotePage.trim() || undefined },
        ]
      : draftQuotes;

    saveDiaryEntry(book, {
      isRead: draftIsRead,
      readDate: draftReadDate.trim() || todayFormattedTr(),
      isReread: draftIsReread,
      review: draftReview,
      tags: parsedTags,
      quotes: finalQuotes,
      rating: draftRating,
      isFavorite: draftIsFav,
    });
    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setEditorOpen(false);
  };

  const handleDeleteDiary = () => {
    removeBook(book.id);
    setEditorOpen(false);
  };

  const displayTitle = formatBookTitle(book.title, book.language);

  const handleShare = () => {
    const url = `https://books.google.com/books?id=${encodeURIComponent(stripGoogleBookPrefix(book.id))}`;
    void Share.share({
      message: `${displayTitle} — ${book.authors.join(', ')}\n${url}`,
      url,
    }).catch(() => undefined);
  };

  const openEditionsPicker = () => {
    setEditionsOpen(true);
    if (editionsLoadedFor === book.id && editionsList.length > 0) return;
    setIsLoadingEditions(true);
    findBookEditions(book)
      .then((editions) => {
        setEditionsList(editions.length > 0 ? editions : [book]);
        setEditionsLoadedFor(book.id);
      })
      .catch(() => {
        setEditionsList([book]);
      })
      .finally(() => {
        setIsLoadingEditions(false);
      });
  };

  const handleSelectEdition = (edition: Book) => {
    setEditionsOpen(false);
    if (edition.id === book.id) return;
    cacheBooks([edition]);
    setBook(edition);
    setEditionsList([]);
    setEditionsLoadedFor(undefined);
    router.replace({ pathname: '/book/[id]', params: { id: edition.id } });
  };

  const encodedQuery = encodeURIComponent(displayTitle);
  const publisherLower = (book.publisher ?? '').toLocaleLowerCase('tr-TR');
  const publisherStore = publisherLower.includes('yapı kredi')
    ? { label: 'Yapı Kredi Yayınları', url: `https://www.yapikrediyayinlari.com.tr/arama?q=${encodedQuery}` }
    : publisherLower.includes('iş bankası')
      ? { label: 'İş Bankası Kültür', url: `https://www.iskultur.com.tr/arama?q=${encodedQuery}` }
      : publisherLower.includes('can yayın')
        ? { label: 'Can Yayınları', url: `https://www.canyayinlari.com/arama?q=${encodedQuery}` }
        : { label: 'D&R', url: `https://www.dr.com.tr/search?q=${encodedQuery}` };

  const buyStores: { label: string; url: string }[] = [
    { label: 'Kitapyurdu', url: `https://www.kitapyurdu.com/index.php?route=product/search&filter_name=${encodedQuery}` },
    { label: 'BKM Kitap', url: `https://www.bkmkitap.com/arama?q=${encodedQuery}` },
    { label: 'İdefix', url: `https://www.idefix.com/arama/?q=${encodedQuery}` },
    publisherStore,
  ];

  const isRead = existingLog?.shelf === 'read';
  const isWant = existingLog?.shelf === 'want_to_read';
  const isFav = Boolean(existingLog?.isFavorite);
  const rating = existingLog?.rating ?? 0;
  const review = existingLog?.review;
  const savedQuotes = existingLog?.quotes ?? [];
  const savedTags = existingLog?.tags ?? [];
  const description = book.description ?? '';
  const longDescription = description.length > 300;

  const mainActions: {
    key: string;
    label: string;
    active: boolean;
    tint: string;
    icon: IconName;
    iconActive: IconName;
    onPress: () => void;
  }[] = [
    {
      key: 'read',
      label: 'Okudum',
      active: isRead,
      tint: colors.accent,
      icon: 'eye-outline',
      iconActive: 'eye',
      onPress: () => handleShelfPress('read'),
    },
    {
      key: 'fav',
      label: 'Beğen',
      active: isFav,
      tint: colors.favorite,
      icon: 'heart-outline',
      iconActive: 'heart',
      onPress: () => {
        haptic();
        toggleFavorite(book);
      },
    },
    {
      key: 'want',
      label: 'Okuyacağım',
      active: isWant,
      tint: colors.want,
      icon: 'time-outline',
      iconActive: 'time',
      onPress: () => handleShelfPress('want_to_read'),
    },
  ];

  /* ---------- Sections ---------- */

  const buyBox = (
    <View style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.boxHeader, { borderBottomColor: colors.border }]}>
        <Text style={[styles.boxTitle, { color: colors.textSecondary }]}>Nereden Satın Alınır</Text>
        <Ionicons name="bag-handle-outline" size={14} color={colors.accent} />
      </View>
      <View style={[styles.sourcesList, !isWide && styles.sourcesGridMobile]}>
        {buyStores.map((store, idx) => (
          <Pressable
            key={store.label}
            onPress={() => void Linking.openURL(store.url)}
            style={({ pressed }) => [
              isWide ? styles.sourceRow : styles.sourceChipMobile,
              isWide &&
                idx < buyStores.length - 1 && {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: colors.border,
                },
              !isWide && { borderColor: colors.border, backgroundColor: colors.background },
              pressed && { opacity: 0.65 },
            ]}>
            <Text style={[styles.sourceLabel, { color: colors.text }]}>{store.label}</Text>
            <Ionicons name="open-outline" size={12} color={colors.accent} />
          </Pressable>
        ))}
      </View>
    </View>
  );

  const posterColumn = (
    <View style={[styles.posterCol, isWide && styles.posterColWide]}>
      <View style={[styles.posterShadow, { borderColor: colors.border }]}>
        <BookCover
          uri={book.coverUrl}
          title={displayTitle}
          author={book.authors[0]}
          width={isWide ? 186 : 112}
          height={isWide ? 278 : 168}
          borderRadius={6}
        />
      </View>

      <View style={styles.miniStats}>
        <View style={styles.miniStat}>
          <Ionicons name="eye" size={13} color={colors.want} />
          <Text style={[styles.miniStatText, { color: colors.textMuted }]}>{isRead ? 1 : 0}</Text>
        </View>
        <View style={styles.miniStat}>
          <Ionicons name="list" size={13} color={colors.accent} />
          <Text style={[styles.miniStatText, { color: colors.textMuted }]}>{isWant ? 1 : 0}</Text>
        </View>
        <View style={styles.miniStat}>
          <Ionicons name="heart" size={13} color={colors.favorite} />
          <Text style={[styles.miniStatText, { color: colors.textMuted }]}>{isFav ? 1 : 0}</Text>
        </View>
      </View>

      {isWide ? buyBox : null}
    </View>
  );

  const titleBlock = (
    <>
      <Text
        style={[
          styles.title,
          !isWide && styles.titleMobile,
          { color: colors.text, fontFamily: Fonts?.display },
        ]}>
        {displayTitle}
      </Text>
      <View style={styles.subRow}>
        {book.publishYear ? (
          <Text style={[styles.yearLink, { color: colors.text, textDecorationColor: colors.textMuted }]}>
            {book.publishYear}
          </Text>
        ) : null}
        <Pressable
          onPress={openEditionsPicker}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="Diğer yayınevi baskılarını seç"
          style={({ pressed }) => [
            styles.publisherBtn,
            pressed && { opacity: 0.65 },
          ]}>
          <Text style={[styles.publisherBtnText, { color: colors.accent }]}>
            {book.publisher || 'Baskı / Yayınevi Seç'}
          </Text>
          <Ionicons name="chevron-down" size={12} color={colors.accent} />
        </Pressable>
        {book.pageCount ? (
          <Text style={[styles.subMuted, { color: colors.textMuted }]}>{book.pageCount} sayfa</Text>
        ) : null}
        <Text style={[styles.subMuted, { color: colors.textMuted }]}>Yazar</Text>
        <Text style={[styles.yearLink, { color: colors.text, textDecorationColor: colors.textMuted }]}>
          {book.authors.join(', ')}
        </Text>
      </View>
    </>
  );

  const bodyBlock = (
    <>
      {isLoadingDetails ? (
        <ActivityIndicator size="small" color={colors.accent} style={styles.loader} />
      ) : description ? (
        <>
          <Text
            numberOfLines={expanded || !longDescription ? undefined : 6}
            style={[styles.description, { color: colors.textSecondary }]}>
            {description}
          </Text>
          {longDescription ? (
            <Pressable onPress={() => setExpanded((v) => !v)} hitSlop={8}>
              <Text style={[styles.moreText, { color: colors.accent }]}>
                {expanded ? 'Daha az göster' : 'Devamını oku'}
              </Text>
            </Pressable>
          ) : null}
          {book.descriptionLang === 'en' && book.language !== 'eng' ? (
            <Text style={[styles.mutedItalic, { color: colors.textMuted }]}>
              Çeviri şu an yapılamadı, özgün metin gösteriliyor.
            </Text>
          ) : null}
        </>
      ) : (
        <Text style={[styles.mutedItalic, { color: colors.textMuted }]}>
          Bu kitap için özet bilgisi bulunamadı.
        </Text>
      )}

      {(() => {
        const displaySubjects = hasUntranslatedSubjects(book.subjects)
          ? mapKnownSubjectsSync(book.subjects, 6)
          : (book.subjects ?? []);
        return displaySubjects.length > 0 ? (
          <View style={styles.subjectsWrap}>
            {displaySubjects.map((sub) => (
              <View
                key={sub}
                style={[styles.subjectChip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.subjectText, { color: colors.textSecondary }]}>{sub}</Text>
              </View>
            ))}
          </View>
        ) : null;
      })()}

      {/* Reviews */}
      <View style={[styles.sectionHeader, { borderBottomColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>İncelemeler</Text>
      </View>
      {review || savedQuotes.length > 0 ? (
        <View style={styles.reviewCard}>
          <View style={[styles.avatar, { backgroundColor: colors.accentSoft }]}>
            <Text style={[styles.avatarLetter, { color: colors.accent }]}>
              {profileName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.reviewBody}>
            <View style={styles.reviewHead}>
              <Text style={[styles.reviewer, { color: colors.text }]}>{profileName}</Text>
              {rating > 0 ? <StarRating rating={rating} readonly size={13} /> : null}
              {isFav ? <Ionicons name="heart" size={13} color={colors.favorite} /> : null}
              {existingLog?.isReread ? (
                <View style={[styles.rereadBadge, { backgroundColor: colors.wantSoft }]}>
                  <Text style={[styles.rereadBadgeText, { color: colors.want }]}>Tekrar Okuma</Text>
                </View>
              ) : null}
            </View>
            {review ? <Text style={[styles.reviewText, { color: colors.text }]}>{review}</Text> : null}
            {savedQuotes.length > 0 ? (
              <View style={styles.savedQuotesList}>
                {savedQuotes.map((q) => (
                  <View
                    key={q.id}
                    style={[
                      styles.savedQuoteCard,
                      {
                        backgroundColor: colors.surface,
                        borderLeftColor: colors.accent,
                        borderColor: colors.border,
                      },
                    ]}>
                    <Text style={[styles.savedQuoteText, { color: colors.text }]}>“{q.text}”</Text>
                    {q.page ? (
                      <Text style={[styles.savedQuotePage, { color: colors.textMuted }]}>
                        — s. {q.page}
                      </Text>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : null}
            {savedTags.length > 0 ? (
              <View style={styles.savedTagsRow}>
                {savedTags.map((t) => (
                  <View
                    key={t}
                    style={[
                      styles.savedTagChip,
                      { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                    ]}>
                    <Text style={[styles.savedTagText, { color: colors.textSecondary }]}>#{t}</Text>
                  </View>
                ))}
              </View>
            ) : null}
            <View style={styles.reviewMeta}>
              <Text style={[styles.reviewDate, { color: colors.textMuted }]}>
                {existingLog?.readDate || formatDate(existingLog?.updatedAt)}
              </Text>
              <Pressable onPress={openEditor} hitSlop={8}>
                <Text style={[styles.moreText, { color: colors.accent }]}>Düzenle</Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : (
        <Pressable onPress={openEditor} style={styles.emptyReview}>
          <Text style={[styles.mutedItalic, { color: colors.textMuted }]}>
            Henüz inceleme veya alıntı yok. Bu kitap hakkında ilk notunu sen ekle.
          </Text>
          <Text style={[styles.moreText, { color: colors.accent }]}>İnceleme veya alıntı ekle</Text>
        </Pressable>
      )}
    </>
  );

  const rows: { key: string; label: string; icon: IconName; onPress: () => void; danger?: boolean }[] = [
    { key: 'activity', label: showActivity ? 'Etkinliğini gizle' : 'Etkinliğini göster', icon: 'pulse-outline', onPress: () => setShowActivity((v) => !v) },
    { key: 'review', label: review ? 'İncelemeni düzenle…' : 'İnceleme yaz veya kaydet…', icon: 'create-outline', onPress: openEditor },
    {
      key: 'blog',
      label: 'Bu kitap hakkında blog yaz…',
      icon: 'newspaper-outline',
      onPress: () => {
        cacheBooks([book]);
        router.push({ pathname: '/(tabs)/blog', params: { composeBookId: book.id } });
      },
    },
    { key: 'lists', label: 'Listelere ekle…', icon: 'albums-outline', onPress: () => setListsOpen(true) },
    { key: 'share', label: 'Paylaş', icon: 'share-outline', onPress: handleShare },
  ];

  const actionPanel = (
    <View style={[styles.sideCol, isWide && styles.sideColWide]}>
      <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.panelActions}>
          {mainActions.map((a, idx) => (
            <React.Fragment key={a.key}>
              {idx > 0 ? <View style={[styles.panelActionDivider, { backgroundColor: colors.border }]} /> : null}
              <Pressable
                onPress={a.onPress}
                style={({ hovered }: any) => [
                  styles.panelAction,
                  hovered && { backgroundColor: colors.surfaceElevated },
                ]}>
                <Ionicons
                  name={a.active ? a.iconActive : a.icon}
                  size={21}
                  color={a.active ? a.tint : colors.textSecondary}
                />
                <Text style={[styles.panelActionLabel, { color: a.active ? a.tint : colors.textSecondary }]}>
                  {a.label}
                </Text>
              </Pressable>
            </React.Fragment>
          ))}
        </View>

        <View style={[styles.rule, { backgroundColor: colors.border }]} />

        <View style={styles.rateBlock}>
          <Text style={[styles.rateLabel, { color: colors.textMuted }]}>
            {rating > 0 ? `Puanın · ${rating} / 5` : 'Puan ver'}
          </Text>
          <StarRating rating={rating} onChange={(v) => setRating(book, v)} size={23} allowHalf />
        </View>

        {showActivity ? (
          <>
            <View style={[styles.rule, { backgroundColor: colors.border }]} />
            <View style={[styles.activityBox, { backgroundColor: colors.background }]}>
              <Text style={[styles.activityLine, { color: colors.text }]}>
                Durum: {isRead ? 'Okudum' : isWant ? 'Okuyacağım' : 'Rafta değil'}
              </Text>
              <Text style={[styles.activityLine, { color: colors.text }]}>
                Puan: {rating > 0 ? `${rating} / 5` : '—'}
              </Text>
              <Text style={[styles.activityLine, { color: colors.text }]}>
                Favori: {isFav ? 'Evet' : 'Hayır'}
              </Text>
              {existingLog ? (
                <Text style={[styles.activityDate, { color: colors.textMuted }]}>
                  Son güncelleme: {formatDate(existingLog.updatedAt)}
                </Text>
              ) : null}
            </View>
          </>
        ) : null}

        {rows.map((r) => (
          <React.Fragment key={r.key}>
            <View style={[styles.rule, { backgroundColor: colors.border }]} />
            <Pressable
              onPress={r.onPress}
              style={({ hovered }: any) => [
                styles.panelRow,
                hovered && { backgroundColor: colors.surfaceElevated },
              ]}>
              <Ionicons name={r.icon} size={14} color={colors.accent} />
              <Text style={[styles.panelRowText, { color: colors.text }]}>{r.label}</Text>
            </Pressable>
          </React.Fragment>
        ))}
      </View>

      {/* Ratings */}
      <View style={[styles.sectionHeader, { borderBottomColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Puanlar</Text>
        <Text style={[styles.sectionSub, { color: colors.textMuted }]}>
          {rating > 0 ? '1 puan' : 'henüz puan yok'}
        </Text>
      </View>
      <View style={styles.histogram}>
        {[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((v) => {
          const active = rating === v;
          return (
            <View key={v} style={styles.histCol}>
              <View
                style={[
                  styles.histBar,
                  {
                    height: active ? 44 : 6,
                    backgroundColor: active ? colors.star : colors.border,
                  },
                ]}
              />
            </View>
          );
        })}
      </View>
      <View style={styles.histFoot}>
        <Ionicons name="star" size={11} color={colors.textMuted} />
        <View style={{ flex: 1 }} />
        <Text style={[styles.histAvg, { color: colors.text }]}>
          {rating > 0 ? rating.toFixed(1) : '—'}
        </Text>
        <View style={{ flex: 1 }} />
        <Ionicons name="star" size={11} color={colors.textMuted} />
        <Ionicons name="star" size={11} color={colors.textMuted} />
        <Ionicons name="star" size={11} color={colors.textMuted} />
        <Ionicons name="star" size={11} color={colors.textMuted} />
        <Ionicons name="star" size={11} color={colors.textMuted} />
      </View>
    </View>
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Backdrop */}
        <BookBackdrop coverUrl={book.coverUrl} height={isWide ? 180 : 128} />

        {isWide ? (
          <View style={styles.wideRow}>
            {posterColumn}
            <View style={styles.infoCol}>
              {titleBlock}
              {bodyBlock}
            </View>
            {actionPanel}
          </View>
        ) : (
          <View style={styles.narrowWrap}>
            <View style={styles.narrowTop}>
              {posterColumn}
              <View style={styles.narrowTitleWrap}>{titleBlock}</View>
            </View>
            <View style={styles.infoCol}>{bodyBlock}</View>
            {buyBox}
            {actionPanel}
          </View>
        )}

        {(() => {
          const simCols = isWide ? 6 : 3;
          const simGap = 12;
          const simInnerWidth = Math.min(width, PAGE_MAX_WIDTH) - 32;
          const simCardWidth = Math.floor((simInnerWidth - simGap * (simCols - 1)) / simCols);
          return (
            <View style={styles.similarSection}>
              <View style={[styles.sectionHeader, { borderBottomColor: colors.border }]}>
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                  Benzer Kitaplar
                </Text>
              </View>
              {isLoadingSimilar && similarBooks.length === 0 ? (
                <View style={styles.editionsLoading}>
                  <ActivityIndicator size="small" color={colors.accent} />
                  <Text style={[styles.subMuted, { color: colors.textSecondary }]}>
                    Benzer kitaplar hazırlanıyor...
                  </Text>
                </View>
              ) : similarBooks.length > 0 ? (
                <View style={styles.similarRail}>
                  {similarBooks.slice(0, 6).map((sim) => (
                    <BookGridCard key={sim.id} book={sim} width={simCardWidth} />
                  ))}
                </View>
              ) : (
                <Text style={[styles.subMuted, { color: colors.textMuted, paddingVertical: 12 }]}>
                  Şu an benzer kitap önerisi yüklenemedi.
                </Text>
              )}
            </View>
          );
        })()}
      </ScrollView>

      {/* Letterboxd-inspired Diary / Review & Quote Editor Modal */}
      <Modal visible={editorOpen} animationType="fade" transparent onRequestClose={() => setEditorOpen(false)}>
        <KeyboardAvoidingView
          style={[styles.diaryModalWrap, !isWide && styles.diaryModalWrapMobile]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={styles.modalBackdrop} onPress={() => setEditorOpen(false)} />
          <View
            style={[
              styles.diaryCard,
              !isWide && styles.diaryCardMobile,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            {/* Modal Header */}
            <View
              style={[
                styles.diaryHeader,
                !isWide && styles.diaryHeaderMobile,
                { borderBottomColor: colors.border },
              ]}>
              <Text style={[styles.diaryHeaderTitle, { color: colors.text }]}>
                {existingLog ? 'Günlük Kaydını Düzenle' : 'Okuma Günlüğüne Kaydet'}
              </Text>
              <Pressable onPress={() => setEditorOpen(false)} hitSlop={8} accessibilityLabel="Kapat">
                <Ionicons name="close" size={20} color={colors.textSecondary} />
              </Pressable>
            </View>

            {/* Two-column body on wide; compact header strip + form on mobile */}
            <ScrollView
              style={styles.diaryScroll}
              contentContainerStyle={[
                styles.diaryScrollContent,
                !isWide && styles.diaryScrollContentMobile,
              ]}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <View style={[styles.diaryColumns, isWide && styles.diaryColumnsWide]}>
                {isWide ? (
                  <View style={styles.diaryCoverCol}>
                    <BookCover
                      uri={book.coverUrl}
                      title={displayTitle}
                      author={book.authors[0]}
                      width={142}
                      height={213}
                      borderRadius={6}
                    />
                  </View>
                ) : (
                  <View style={[styles.diaryMobileBookStrip, { borderBottomColor: colors.border }]}>
                    <BookCover
                      uri={book.coverUrl}
                      title={displayTitle}
                      author={book.authors[0]}
                      width={52}
                      height={78}
                      borderRadius={4}
                    />
                    <View style={styles.diaryMobileBookInfo}>
                      <Text numberOfLines={2} style={[styles.diaryBookTitleMobile, { color: colors.text }]}>
                        {displayTitle}
                      </Text>
                      <Text numberOfLines={1} style={[styles.diaryBookAuthorMobile, { color: colors.textSecondary }]}>
                        {book.authors[0]}
                        {book.publishYear ? ` · ${book.publishYear}` : ''}
                      </Text>
                    </View>
                  </View>
                )}

                {/* Right form */}
                <View style={[styles.diaryFormCol, !isWide && styles.diaryFormColMobile]}>
                  {isWide ? (
                    <View style={styles.diaryTitleRow}>
                      <Text style={[styles.diaryBookTitle, { color: colors.text }]}>
                        {displayTitle}
                      </Text>
                      {book.publishYear ? (
                        <Text style={[styles.diaryBookYear, { color: colors.textMuted }]}>
                          {book.publishYear}
                        </Text>
                      ) : null}
                    </View>
                  ) : null}

                  {/* Checkboxes row: Read on [date] + Read before */}
                  <View style={styles.checkRow}>
                    <Pressable
                      onPress={() => setDraftIsRead((v) => !v)}
                      style={styles.checkItem}
                      hitSlop={6}>
                      <Ionicons
                        name={draftIsRead ? 'checkbox' : 'square-outline'}
                        size={18}
                        color={draftIsRead ? colors.accent : colors.textMuted}
                      />
                      <Text style={[styles.checkLabel, { color: colors.text }]}>Okundu</Text>
                    </Pressable>

                    {draftIsRead ? (
                      <TextInput
                        value={draftReadDate}
                        onChangeText={setDraftReadDate}
                        placeholder="11 Ara 2026"
                        placeholderTextColor={colors.textMuted}
                        style={[
                          styles.dateChipInput,
                          {
                            backgroundColor: colors.surfaceElevated,
                            borderColor: colors.border,
                            color: colors.text,
                          },
                        ]}
                      />
                    ) : null}

                    <Pressable
                      onPress={() => setDraftIsReread((v) => !v)}
                      style={styles.checkItem}
                      hitSlop={6}>
                      <Ionicons
                        name={draftIsReread ? 'checkbox' : 'square-outline'}
                        size={18}
                        color={draftIsReread ? colors.want : colors.textMuted}
                      />
                      <Text style={[styles.checkLabel, { color: colors.textSecondary }]}>
                        Daha önce okudum
                      </Text>
                    </Pressable>
                  </View>

                  {/* Review textarea */}
                  <TextInput
                    value={draftReview}
                    onChangeText={setDraftReview}
                    placeholder="İnceleme ekle…"
                    placeholderTextColor={colors.textMuted}
                    multiline
                    textAlignVertical="top"
                    style={[
                      styles.diaryReviewInput,
                      {
                        color: colors.text,
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  />

                  {/* Quotes ("Alıntı Ekle") section */}
                  <View style={styles.quotesBlock}>
                    <View style={styles.quotesHeadRow}>
                      <Text style={[styles.diaryFieldLabel, { color: colors.textSecondary }]}>
                        Alıntılar {draftQuotes.length > 0 ? `(${draftQuotes.length})` : ''}
                      </Text>
                      <Pressable
                        onPress={() => setQuoteComposerOpen((v) => !v)}
                        style={({ pressed }) => [
                          styles.addQuotePill,
                          {
                            backgroundColor: colors.accentSoft,
                            borderColor: colors.accent,
                          },
                          pressed && { opacity: 0.75 },
                        ]}>
                        <Ionicons
                          name={quoteComposerOpen ? 'remove' : 'add'}
                          size={14}
                          color={colors.accent}
                        />
                        <Text style={[styles.addQuotePillText, { color: colors.accent }]}>
                          Alıntı Ekle
                        </Text>
                      </Pressable>
                    </View>

                    {quoteComposerOpen ? (
                      <View
                        style={[
                          styles.quoteComposerBox,
                          { backgroundColor: colors.background, borderColor: colors.border },
                        ]}>
                        <TextInput
                          value={newQuoteText}
                          onChangeText={setNewQuoteText}
                          placeholder="Kitaptan altını çizdiğin bir cümleyi yaz…"
                          placeholderTextColor={colors.textMuted}
                          multiline
                          textAlignVertical="top"
                          style={[styles.quoteTextInput, { color: colors.text }]}
                        />
                        <View style={styles.quoteComposerFoot}>
                          <TextInput
                            value={newQuotePage}
                            onChangeText={setNewQuotePage}
                            placeholder="Sayfa (ör. 42)"
                            placeholderTextColor={colors.textMuted}
                            style={[
                              styles.quotePageInput,
                              {
                                color: colors.text,
                                backgroundColor: colors.surface,
                                borderColor: colors.border,
                              },
                            ]}
                          />
                          <Pressable
                            onPress={handleAddDraftQuote}
                            disabled={!newQuoteText.trim()}
                            style={[
                              styles.quoteAddBtn,
                              {
                                backgroundColor: newQuoteText.trim()
                                  ? colors.accent
                                  : colors.border,
                              },
                            ]}>
                            <Text
                              style={[
                                styles.quoteAddBtnText,
                                {
                                  color: newQuoteText.trim()
                                    ? colors.onAccent
                                    : colors.textMuted,
                                },
                              ]}>
                              Ekle
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    ) : null}

                    {draftQuotes.map((q) => (
                      <View
                        key={q.id}
                        style={[
                          styles.draftQuoteRow,
                          {
                            backgroundColor: colors.background,
                            borderLeftColor: colors.accent,
                            borderColor: colors.border,
                          },
                        ]}>
                        <View style={styles.draftQuoteTextCol}>
                          <Text style={[styles.draftQuoteText, { color: colors.text }]}>
                            “{q.text}”
                          </Text>
                          {q.page ? (
                            <Text style={[styles.savedQuotePage, { color: colors.textMuted }]}>
                              s. {q.page}
                            </Text>
                          ) : null}
                        </View>
                        <Pressable
                          onPress={() => handleRemoveDraftQuote(q.id)}
                          hitSlop={8}
                          accessibilityLabel="Alıntıyı sil">
                          <Ionicons name="close-circle-outline" size={17} color={colors.textMuted} />
                        </Pressable>
                      </View>
                    ))}
                  </View>

                  {/* Bottom controls row: Tags | Rating | Like */}
                  <View style={[styles.bottomMetaRow, isWide && styles.bottomMetaRowWide]}>
                    <View style={styles.tagsCol}>
                      <View style={styles.labelHintRow}>
                        <Text style={[styles.diaryFieldLabel, { color: colors.textSecondary }]}>
                          Etiketler
                        </Text>
                        <Text style={[styles.labelHint, { color: colors.textMuted }]}>
                          virgülle ayır
                        </Text>
                      </View>
                      <TextInput
                        value={draftTags}
                        onChangeText={setDraftTags}
                        placeholder="ör. klasikler, başucu"
                        placeholderTextColor={colors.textMuted}
                        style={[
                          styles.tagsInput,
                          {
                            color: colors.text,
                            backgroundColor: colors.background,
                            borderColor: colors.border,
                          },
                        ]}
                      />
                    </View>

                    <View style={styles.ratingCol}>
                      <View style={styles.labelHintRow}>
                        <Text style={[styles.diaryFieldLabel, { color: colors.textSecondary }]}>
                          Puan
                        </Text>
                        {draftRating > 0 ? (
                          <Text style={[styles.labelHint, { color: colors.textMuted }]}>
                            {draftRating} / 5
                          </Text>
                        ) : null}
                      </View>
                      <StarRating
                        rating={draftRating}
                        onChange={setDraftRating}
                        size={24}
                        allowHalf
                      />
                    </View>

                    <View style={styles.likeCol}>
                      <Text style={[styles.diaryFieldLabel, { color: colors.textSecondary }]}>
                        Beğen
                      </Text>
                      <Pressable
                        onPress={() => setDraftIsFav((v) => !v)}
                        hitSlop={8}
                        style={styles.likeBtn}>
                        <Ionicons
                          name={draftIsFav ? 'heart' : 'heart-outline'}
                          size={24}
                          color={draftIsFav ? colors.favorite : colors.textMuted}
                        />
                      </Pressable>
                    </View>
                  </View>
                </View>
              </View>
            </ScrollView>

            {/* Modal Footer: Delete & Save */}
            <View style={[styles.diaryFooter, { borderTopColor: colors.border }]}>
              {existingLog ? (
                <Pressable
                  onPress={handleDeleteDiary}
                  style={[
                    styles.diaryDeleteBtn,
                    { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  ]}>
                  <Text style={[styles.diaryDeleteText, { color: colors.textSecondary }]}>
                    Sil
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={() => setEditorOpen(false)}
                  style={[
                    styles.diaryDeleteBtn,
                    { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  ]}>
                  <Text style={[styles.diaryDeleteText, { color: colors.textSecondary }]}>
                    Vazgeç
                  </Text>
                </Pressable>
              )}
              <Pressable
                onPress={saveReview}
                style={({ pressed }) => [
                  styles.diarySaveBtn,
                  { backgroundColor: colors.want },
                  pressed && { opacity: 0.85 },
                ]}>
                <Text style={[styles.diarySaveText, { color: colors.onWant }]}>Kaydet</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Add to lists */}
      <Modal visible={listsOpen} animationType="fade" transparent onRequestClose={() => setListsOpen(false)}>
        <View style={styles.modalWrap}>
          <Pressable style={styles.modalBackdrop} onPress={() => setListsOpen(false)} />
          <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.sheetTopRow}>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>Listelere Ekle</Text>
              <Pressable onPress={() => setListsOpen(false)} hitSlop={8} accessibilityLabel="Kapat">
                <Ionicons name="close" size={20} color={colors.textMuted} />
              </Pressable>
            </View>
            {(
              [
                ['Okuduklarım', isRead, 'checkmark-circle', colors.accent, () => handleShelfPress('read')],
                ['Okuyacağım', isWant, 'time', colors.want, () => handleShelfPress('want_to_read')],
                ['Favorilerim', isFav, 'heart', colors.favorite, () => { haptic(); toggleFavorite(book); }],
              ] as [string, boolean, IconName, string, () => void][]
            ).map(([label, on, icon, tint, onPress]) => (
              <Pressable
                key={label}
                onPress={onPress}
                style={({ hovered }: any) => [
                  styles.listRow,
                  { borderBottomColor: colors.border },
                  hovered && { backgroundColor: colors.surfaceElevated },
                ]}>
                <Ionicons name={icon} size={20} color={on ? tint : colors.textMuted} />
                <Text style={[styles.listRowText, { color: colors.text }]}>{label}</Text>
                <Ionicons
                  name={on ? 'checkbox' : 'square-outline'}
                  size={20}
                  color={on ? tint : colors.textMuted}
                />
              </Pressable>
            ))}
            <Pressable
              onPress={() => setListsOpen(false)}
              style={({ pressed }) => [
                styles.saveBtn,
                styles.doneBtn,
                { backgroundColor: colors.accent },
                pressed && { opacity: 0.85 },
              ]}>
              <Text style={[styles.saveBtnText, { color: colors.onAccent }]}>Tamam</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Publisher / Editions Picker */}
      <Modal
        visible={editionsOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setEditionsOpen(false)}>
        <View style={styles.modalWrap}>
          <Pressable style={styles.modalBackdrop} onPress={() => setEditionsOpen(false)} />
          <View
            style={[
              styles.sheet,
              styles.editionsSheet,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={styles.sheetTopRow}>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>
                Yayınevi ve Baskılar
              </Text>
              <Pressable
                onPress={() => setEditionsOpen(false)}
                hitSlop={8}
                accessibilityLabel="Kapat">
                <Ionicons name="close" size={20} color={colors.textMuted} />
              </Pressable>
            </View>
            {isLoadingEditions ? (
              <View style={styles.editionsLoading}>
                <ActivityIndicator size="small" color={colors.accent} />
                <Text style={[styles.subMuted, { color: colors.textSecondary }]}>
                  Diğer yayınevi baskıları aranıyor...
                </Text>
              </View>
            ) : (
              <ScrollView
                style={styles.editionsScroll}
                showsVerticalScrollIndicator={false}>
                {(editionsList.length > 0 ? editionsList : [book]).map((ed) => {
                  const isCurrent = ed.id === book.id;
                  return (
                    <Pressable
                      key={ed.id}
                      onPress={() => handleSelectEdition(ed)}
                      style={({ pressed, hovered }: any) => [
                        styles.editionRow,
                        { borderBottomColor: colors.border },
                        isCurrent && { backgroundColor: colors.accentSoft },
                        hovered && !isCurrent && { backgroundColor: colors.surfaceElevated },
                        pressed && { opacity: 0.78 },
                      ]}>
                      <BookCover
                        uri={ed.coverUrl}
                        title={ed.title}
                        author={ed.authors[0]}
                        width={42}
                        height={62}
                        borderRadius={4}
                      />
                      <View style={styles.editionMeta}>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.editionPublisher,
                            { color: isCurrent ? colors.accent : colors.text },
                          ]}>
                          {ed.publisher || 'Yayınevi Belirtilmemiş'}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={[styles.editionTitle, { color: colors.textSecondary }]}>
                          {formatBookTitle(ed.title, ed.language)}
                        </Text>
                        <Text style={[styles.editionSub, { color: colors.textMuted }]}>
                          {[
                            ed.publishedDate ?? ed.publishYear,
                            ed.pageCount ? `${ed.pageCount} sayfa` : null,
                            ed.language ? ed.language.toUpperCase() : null,
                          ]
                            .filter(Boolean)
                            .join(' · ') || 'Google Books Baskısı'}
                        </Text>
                      </View>
                      {isCurrent ? (
                        <View style={[styles.editionBadge, { backgroundColor: colors.accent }]}>
                          <Text style={[styles.editionBadgeText, { color: colors.onAccent }]}>
                            Seçili
                          </Text>
                        </View>
                      ) : (
                        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                      )}
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  missingText: { fontSize: 15 },
  content: { paddingBottom: 96 },
  similarSection: {
    width: '100%',
    maxWidth: PAGE_MAX_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: 16,
    marginTop: 28,
  },
  similarRail: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingTop: 10,
  },


  wideRow: {
    flexDirection: 'row',
    gap: 24,
    paddingHorizontal: 16,
    marginTop: -156,
    alignItems: 'flex-start',
    maxWidth: PAGE_MAX_WIDTH,
    width: '100%',
    alignSelf: 'center',
  },
  narrowWrap: {
    paddingHorizontal: 16,
    marginTop: -76,
    gap: 16,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  narrowTop: { flexDirection: 'row', gap: 14, alignItems: 'flex-end' },
  narrowTitleWrap: { flex: 1, paddingBottom: 6, gap: 4 },

  posterCol: { width: 112, gap: 6 },
  posterColWide: { width: 186, gap: 8 },
  sourcesList: { paddingHorizontal: 10 },
  sourcesGridMobile: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    padding: 10,
  },
  sourceChipMobile: {
    width: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderWidth: 1,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  sourceLabel: { fontSize: 12, fontWeight: '600' },
  posterShadow: {
    borderRadius: 0,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 8,
    overflow: 'hidden',
  },
  miniStats: { flexDirection: 'row', justifyContent: 'center', gap: 14 },
  miniStat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  miniStatText: { fontSize: 11, fontWeight: '700' },

  box: { borderWidth: 1, borderRadius: 0, overflow: 'hidden' },
  boxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  boxTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.2 },
  previewBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  previewText: { fontSize: 11, fontWeight: '700' },
  boxBody: { fontSize: 12, paddingHorizontal: 10, paddingVertical: 10 },
  boxFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  boxLink: { fontSize: 11, fontWeight: '700' },
  boxFooterNote: { fontSize: 10, fontWeight: '600' },

  infoCol: { flex: 1, gap: 10 },
  title: { fontSize: 30, fontWeight: '800', lineHeight: 36, letterSpacing: -0.4 },
  titleMobile: { fontSize: 22, lineHeight: 27 },
  subRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 8 },
  yearLink: { fontSize: 14, fontWeight: '600', textDecorationLine: 'underline' },
  subMuted: { fontSize: 13, fontWeight: '500' },
  description: { fontSize: 17, lineHeight: 26, marginTop: 6 },
  mutedItalic: { fontSize: 13, fontStyle: 'italic', lineHeight: 19 },
  moreText: { fontSize: 13, fontWeight: '700' },
  loader: { alignSelf: 'flex-start', marginVertical: 8 },
  subjectsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  subjectChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 0, borderWidth: 1 },
  subjectText: { fontSize: 12, fontWeight: '600' },

  sideCol: { gap: 10 },
  sideColWide: { width: 236 },
  panel: { borderWidth: 1, borderRadius: 0, overflow: 'hidden' },
  panelActions: { flexDirection: 'row', alignItems: 'stretch' },
  panelAction: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 10, paddingHorizontal: 4 },
  panelActionDivider: { width: StyleSheet.hairlineWidth },
  panelActionLabel: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
  rule: { height: StyleSheet.hairlineWidth },
  rateBlock: { alignItems: 'center', gap: 5, paddingVertical: 9 },
  rateLabel: { fontSize: 11, fontWeight: '600', letterSpacing: 0.2 },
  panelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  panelRowText: { fontSize: 12.5, fontWeight: '500' },
  activityBox: { paddingHorizontal: 12, paddingVertical: 10, gap: 3 },
  activityLine: { fontSize: 12, fontWeight: '500' },
  activityDate: { fontSize: 11, marginTop: 2 },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 18,
    paddingBottom: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionTitle: { fontSize: 13, fontWeight: '800', letterSpacing: 0.2 },
  sectionSub: { fontSize: 11, fontWeight: '600' },
  histogram: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 48 },
  histCol: { flex: 1, justifyContent: 'flex-end' },
  histBar: { width: '100%', borderRadius: 2 },
  histFoot: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  histAvg: { fontSize: 20, fontWeight: '800' },

  reviewCard: { flexDirection: 'row', gap: 12, paddingTop: 4 },
  avatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  avatarLetter: { fontSize: 16, fontWeight: '800' },
  reviewBody: { flex: 1, gap: 6 },
  reviewHead: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  reviewer: { fontSize: 14, fontWeight: '800' },
  reviewText: { fontSize: 14, lineHeight: 21 },
  reviewMeta: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  reviewDate: { fontSize: 12 },
  emptyReview: { gap: 6, paddingVertical: 4 },

  modalWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  modalBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    padding: 18,
    gap: 10,
    borderRadius: 0,
    borderWidth: 1,
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
    shadowColor: '#1B1410',
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  sheetTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sheetHeader: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  sheetTitleWrap: { flex: 1, gap: 2 },
  sheetLabel: { fontSize: 12, fontWeight: '800', letterSpacing: 0.2 },
  sheetTitle: { fontSize: 18, fontWeight: '800' },
  sheetRating: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetHeart: { padding: 4 },
  reviewInput: {
    borderWidth: 1,
    borderRadius: 0,
    padding: 12,
    minHeight: 120,
    maxHeight: 220,
    fontSize: 14,
    lineHeight: 20,
  },
  sheetActions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8 },
  cancelBtn: { paddingHorizontal: 14, paddingVertical: 10 },
  cancelText: { fontSize: 14, fontWeight: '700' },
  saveBtn: { paddingHorizontal: 22, paddingVertical: 11, borderRadius: 0 },
  saveBtnText: { fontSize: 14, fontWeight: '800', textAlign: 'center' },
  doneBtn: { marginTop: 4 },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  listRowText: { flex: 1, fontSize: 15, fontWeight: '600' },

  /* Saved quotes & tags on detail page */
  rereadBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 0,
  },
  rereadBadgeText: { fontSize: 10.5, fontWeight: '700' },
  savedQuotesList: { gap: 8, marginTop: 4 },
  savedQuoteCard: {
    borderWidth: 1,
    borderLeftWidth: 3,
    borderRadius: 0,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 4,
  },
  savedQuoteText: { fontSize: 13.5, fontStyle: 'italic', lineHeight: 20 },
  savedQuotePage: { fontSize: 11.5, fontWeight: '600' },
  savedTagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  savedTagChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 0,
    borderWidth: 1,
  },
  savedTagText: { fontSize: 11.5, fontWeight: '600' },

  /* Letterboxd-inspired diary/review modal */
  diaryModalWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  diaryModalWrapMobile: {
    padding: 10,
  },
  diaryCard: {
    width: '100%',
    maxWidth: 680,
    maxHeight: '90%',
    borderRadius: 0,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#1B1716',
    shadowOpacity: 0.35,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  diaryCardMobile: {
    maxHeight: '92%',
  },
  diaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  diaryHeaderMobile: {
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  diaryHeaderTitle: { fontSize: 16, fontWeight: '800' },
  diaryScroll: { flexGrow: 0 },
  diaryScrollContent: { padding: 20 },
  diaryScrollContentMobile: { padding: 14 },
  diaryColumns: { gap: 14 },
  diaryColumnsWide: { flexDirection: 'row', alignItems: 'flex-start', gap: 22 },
  diaryCoverCol: { alignSelf: 'flex-start' },
  diaryMobileBookStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  diaryMobileBookInfo: {
    flex: 1,
    gap: 3,
  },
  diaryBookTitleMobile: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 20,
  },
  diaryBookAuthorMobile: {
    fontSize: 12.5,
  },
  diaryFormCol: { flex: 1, gap: 14 },
  diaryFormColMobile: { gap: 10 },
  diaryTitleRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 },
  diaryBookTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  diaryBookYear: { fontSize: 15, fontWeight: '500' },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  checkItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  checkLabel: { fontSize: 13, fontWeight: '600' },
  dateChipInput: {
    borderWidth: 1,
    borderRadius: 0,
    paddingHorizontal: 9,
    paddingVertical: 4,
    fontSize: 12.5,
    fontWeight: '700',
    minWidth: 96,
  },
  diaryReviewInput: {
    borderWidth: 1,
    borderRadius: 0,
    padding: 12,
    minHeight: 118,
    fontSize: 14,
    lineHeight: 20,
  },
  quotesBlock: { gap: 8 },
  quotesHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  diaryFieldLabel: { fontSize: 12.5, fontWeight: '700' },
  addQuotePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 0,
    borderWidth: 1,
  },
  addQuotePillText: { fontSize: 12, fontWeight: '700' },
  quoteComposerBox: {
    borderWidth: 1,
    borderRadius: 0,
    padding: 10,
    gap: 8,
  },
  quoteTextInput: {
    minHeight: 56,
    fontSize: 13.5,
    lineHeight: 19,
  },
  quoteComposerFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  quotePageInput: {
    borderWidth: 1,
    borderRadius: 0,
    paddingHorizontal: 10,
    paddingVertical: 5,
    fontSize: 12.5,
    width: 120,
  },
  quoteAddBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 0,
  },
  quoteAddBtnText: { fontSize: 12.5, fontWeight: '800' },
  draftQuoteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    borderLeftWidth: 3,
    borderRadius: 0,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  draftQuoteTextCol: { flex: 1, gap: 2 },
  draftQuoteText: { fontSize: 13, fontStyle: 'italic', lineHeight: 18 },
  bottomMetaRow: { gap: 14 },
  bottomMetaRowWide: { flexDirection: 'row', alignItems: 'flex-end', gap: 16 },
  tagsCol: { flex: 1, gap: 6 },
  ratingCol: { gap: 6 },
  likeCol: { alignItems: 'center', gap: 6 },
  likeBtn: { paddingVertical: 2 },
  labelHintRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  labelHint: { fontSize: 11 },
  tagsInput: {
    borderWidth: 1,
    borderRadius: 0,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13,
  },
  diaryFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  diaryDeleteBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 0,
    borderWidth: 1,
  },
  diaryDeleteText: { fontSize: 13, fontWeight: '700' },
  diarySaveBtn: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 0,
  },
  diarySaveText: { fontSize: 13, fontWeight: '800' },
  publisherBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  publisherBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  editionsSheet: {
    maxHeight: '75%',
  },
  editionsScroll: {
    marginTop: 4,
  },
  editionsLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 24,
    justifyContent: 'center',
  },
  editionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  editionMeta: {
    flex: 1,
    gap: 2,
  },
  editionPublisher: {
    fontSize: 14,
    fontWeight: '800',
  },
  editionTitle: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  editionSub: {
    fontSize: 11.5,
  },
  editionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  editionBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
});

