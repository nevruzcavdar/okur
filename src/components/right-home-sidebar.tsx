import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ProUpgradeModal } from '@/components/pro-upgrade-modal';
import { useLibrary } from '@/context/library-context';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';

const AD_CAT_ART = require('../../assets/images/ad-library-cat.jpg');
const BOOK_CLUBS_STORAGE_KEY = '@okuboxd/book_clubs_v1';
const BOOK_CLUB_COMMENTS_KEY = '@okuboxd/book_club_comments_v1';
const CUSTOM_BOOK_CLUBS_KEY = '@okuboxd/custom_book_clubs_v1';

interface ClubComment {
  id: string;
  author: string;
  text: string;
  timeAgo: string;
}

export interface BookClubItem {
  id: string;
  name: string;
  currentBook: string;
  author: string;
  schedule: string;
  members: number;
  tag: string;
  description: string;
  discussionQuestion: string;
  initialComments: ClubComment[];
}

export const BOOK_CLUBS: BookClubItem[] = [
  {
    id: 'club_gece',
    name: 'Gece Yarısı Okurları',
    currentBook: 'Saatleri Ayarlama Enstitüsü',
    author: 'Ahmet Hamdi Tanpınar',
    schedule: 'Cuma 21:00',
    members: 148,
    tag: 'Ayın Seçkisi',
    description:
      'Her cuma akşamı Türk ve dünya edebiyatının zamansız klasikleri üzerine çay eşliğinde konuşuyoruz.',
    discussionQuestion:
      'Hayri İrdal’ın zaman ve saat takıntısı sence modern insanın hangi telaşını yansıtıyor?',
    initialComments: [
      {
        id: 'c1',
        author: 'Defne Karaca',
        text: 'Halit Ayarcı sahneye girdiği an romanın temposu bambaşka bir yere taşınıyor.',
        timeAgo: '2 sa',
      },
      {
        id: 'c2',
        author: 'Kerem Yıldırım',
        text: 'İkinci okuyuşumda ince ironileri çok daha net yakaladım, Cuma akşamını bekliyorum.',
        timeAgo: '45 dk',
      },
    ],
  },
  {
    id: 'club_bilimkurgu',
    name: 'Yörünge Bilim Kurgu',
    currentBook: 'Dune',
    author: 'Frank Herbert',
    schedule: 'Pazar 20:30',
    members: 96,
    tag: 'Haftalık',
    description:
      'Evren inşası, ekoloji, yapay zeka ve uzak gelecek üzerine haftalık bölüm okumaları.',
    discussionQuestion:
      'Arrakis’te su ve ekoloji dengesi karakterlerin kaderini nasıl şekillendiriyor?',
    initialComments: [
      {
        id: 'c3',
        author: 'Zeynep Aksoy',
        text: 'İlk 150 sayfada bile çöle dair kurulan dünya inanılmaz gerçekçi.',
        timeAgo: '3 sa',
      },
    ],
  },
  {
    id: 'club_turk',
    name: 'Türk Edebiyatı Masası',
    currentBook: 'Kürk Mantolu Madonna',
    author: 'Sabahattin Ali',
    schedule: 'Çarşamba 21:30',
    members: 124,
    tag: 'Klasikler',
    description:
      'Sabahattin Ali’den Oğuz Atay’a, özenle seçilmiş yerli roman ve öykü okumaları.',
    discussionQuestion:
      'Raif Efendi’nin defterini bu kadar sarsıcı kılan şey sence suskunluğu mu, pişmanlığı mı?',
    initialComments: [
      {
        id: 'c4',
        author: 'Selin Öztürk',
        text: 'Her okuyuşta Maria Puder’in yalnızlığı insanın içinde ayrı bir iz bırakıyor.',
        timeAgo: '1 sa',
      },
    ],
  },
];

let clubCommentSeq = 0;

function useBookClubState() {
  const [joinedIds, setJoinedIds] = useState<string[]>(['club_gece']);
  const [customClubs, setCustomClubs] = useState<BookClubItem[]>([]);
  const [commentsByClub, setCommentsByClub] = useState<Record<string, ClubComment[]>>({});

  useEffect(() => {
    let active = true;
    void Promise.all([
      AsyncStorage.getItem(BOOK_CLUBS_STORAGE_KEY),
      AsyncStorage.getItem(BOOK_CLUB_COMMENTS_KEY),
      AsyncStorage.getItem(CUSTOM_BOOK_CLUBS_KEY),
    ]).then(([rawClubs, rawComments, rawCustom]) => {
      if (!active) return;
      if (rawClubs) {
        try {
          const parsed = JSON.parse(rawClubs);
          if (Array.isArray(parsed)) setJoinedIds(parsed as string[]);
        } catch {
          // ignore
        }
      }
      if (rawComments) {
        try {
          const parsed = JSON.parse(rawComments);
          if (parsed && typeof parsed === 'object') {
            setCommentsByClub(parsed as Record<string, ClubComment[]>);
          }
        } catch {
          // ignore
        }
      }
      if (rawCustom) {
        try {
          const parsed = JSON.parse(rawCustom);
          if (Array.isArray(parsed)) setCustomClubs(parsed as BookClubItem[]);
        } catch {
          // ignore
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const clubs = [...customClubs, ...BOOK_CLUBS];

  const toggleJoin = (clubId: string) => {
    setJoinedIds((prev) => {
      const next = prev.includes(clubId)
        ? prev.filter((id) => id !== clubId)
        : [...prev, clubId];
      void AsyncStorage.setItem(BOOK_CLUBS_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const createClub = (input: {
    name: string;
    currentBook: string;
    author: string;
    schedule: string;
    tag: string;
    description: string;
    discussionQuestion: string;
  }): BookClubItem => {
    const newClub: BookClubItem = {
      id: `club_${Date.now().toString(36)}`,
      name: input.name.trim(),
      currentBook: input.currentBook.trim(),
      author: input.author.trim() || 'Belirtilmedi',
      schedule: input.schedule.trim() || 'Pazar 21:00',
      members: 1,
      tag: input.tag.trim() || 'Yeni Kulüp',
      description:
        input.description.trim() ||
        `${input.currentBook.trim()} üzerine haftalık okuma ve sohbet buluşmaları.`,
      discussionQuestion:
        input.discussionQuestion.trim() ||
        'Bu kitapta seni en çok etkileyen bölüm veya karakter hangisiydi?',
      initialComments: [],
    };
    setCustomClubs((prev) => {
      const next = [newClub, ...prev];
      void AsyncStorage.setItem(CUSTOM_BOOK_CLUBS_KEY, JSON.stringify(next));
      return next;
    });
    setJoinedIds((prev) => {
      const next = prev.includes(newClub.id) ? prev : [newClub.id, ...prev];
      void AsyncStorage.setItem(BOOK_CLUBS_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
    return newClub;
  };

  const addComment = (clubId: string, author: string, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const entry: ClubComment = {
      id: `uc_${++clubCommentSeq}`,
      author,
      text: clean,
      timeAgo: 'şimdi',
    };
    setCommentsByClub((prev) => {
      const next = {
        ...prev,
        [clubId]: [entry, ...(prev[clubId] ?? [])],
      };
      void AsyncStorage.setItem(BOOK_CLUB_COMMENTS_KEY, JSON.stringify(next));
      return next;
    });
  };

  return { clubs, joinedIds, commentsByClub, toggleJoin, createClub, addComment };
}

const CLUB_TAGS = ['Klasikler', 'Türk Edebiyatı', 'Bilim Kurgu', 'Felsefe', 'Fantastik', 'Öykü'];

function CreateBookClubModal({
  visible,
  onClose,
  onCreate,
}: {
  visible: boolean;
  onClose: () => void;
  onCreate: (input: {
    name: string;
    currentBook: string;
    author: string;
    schedule: string;
    tag: string;
    description: string;
    discussionQuestion: string;
  }) => void;
}) {
  const colors = useOkuboxdTheme();
  const [name, setName] = useState('');
  const [currentBook, setCurrentBook] = useState('');
  const [author, setAuthor] = useState('');
  const [schedule, setSchedule] = useState('Pazar 21:00');
  const [tag, setTag] = useState('Klasikler');
  const [description, setDescription] = useState('');
  const [question, setQuestion] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!visible) return null;

  const handleSubmit = () => {
    if (!name.trim() || !currentBook.trim()) {
      setError('Kulüp adı ve okunacak kitap zorunludur.');
      return;
    }
    setError(null);
    onCreate({
      name,
      currentBook,
      author,
      schedule,
      tag,
      description,
      discussionQuestion: question,
    });
    setName('');
    setCurrentBook('');
    setAuthor('');
    setSchedule('Pazar 21:00');
    setDescription('');
    setQuestion('');
  };

  return (
    <Modal visible animationType="fade" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalWrap}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.modalBackdrop} onPress={onClose} />
        <View
          style={[
            styles.modalCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.modalTag, { color: colors.accent }]}>YENİ OKUMA GRUBU</Text>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Kitap Kulübü Oluştur</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.modalBody}>
            <View style={styles.formField}>
              <Text style={[styles.formLabel, { color: colors.textSecondary }]}>Kulüp Adı *</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Örn: Pazar Kahvesi Okurları"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.formInput,
                  { color: colors.text, backgroundColor: colors.background, borderColor: colors.border },
                ]}
              />
            </View>

            <View style={styles.formRow2}>
              <View style={[styles.formField, { flex: 1 }]}>
                <Text style={[styles.formLabel, { color: colors.textSecondary }]}>İlk Kitap *</Text>
                <TextInput
                  value={currentBook}
                  onChangeText={setCurrentBook}
                  placeholder="Örn: Tutunamayanlar"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.formInput,
                    { color: colors.text, backgroundColor: colors.background, borderColor: colors.border },
                  ]}
                />
              </View>
              <View style={[styles.formField, { flex: 1 }]}>
                <Text style={[styles.formLabel, { color: colors.textSecondary }]}>Yazar</Text>
                <TextInput
                  value={author}
                  onChangeText={setAuthor}
                  placeholder="Örn: Oğuz Atay"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.formInput,
                    { color: colors.text, backgroundColor: colors.background, borderColor: colors.border },
                  ]}
                />
              </View>
            </View>

            <View style={styles.formField}>
              <Text style={[styles.formLabel, { color: colors.textSecondary }]}>Buluşma Günü & Saati</Text>
              <TextInput
                value={schedule}
                onChangeText={setSchedule}
                placeholder="Örn: Çarşamba 21:00"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.formInput,
                  { color: colors.text, backgroundColor: colors.background, borderColor: colors.border },
                ]}
              />
            </View>

            <View style={styles.formField}>
              <Text style={[styles.formLabel, { color: colors.textSecondary }]}>Tür / Etiket</Text>
              <View style={styles.tagPickerRow}>
                {CLUB_TAGS.map((t) => {
                  const active = tag === t;
                  return (
                    <Pressable
                      key={t}
                      onPress={() => setTag(t)}
                      style={[
                        styles.tagPickerChip,
                        {
                          borderColor: active ? colors.accent : colors.border,
                          backgroundColor: active ? colors.accent : colors.background,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.tagPickerText,
                          { color: active ? colors.onAccent : colors.textSecondary },
                        ]}>
                        {t}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.formField}>
              <Text style={[styles.formLabel, { color: colors.textSecondary }]}>Kulüp Açıklaması</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Okuma temposu ve kulüp ruhu hakkında kısa not..."
                placeholderTextColor={colors.textMuted}
                multiline
                style={[
                  styles.formInput,
                  styles.formTextarea,
                  { color: colors.text, backgroundColor: colors.background, borderColor: colors.border },
                ]}
              />
            </View>

            <View style={styles.formField}>
              <Text style={[styles.formLabel, { color: colors.textSecondary }]}>İlk Tartışma Sorusu</Text>
              <TextInput
                value={question}
                onChangeText={setQuestion}
                placeholder="Üyelere sormak istediğin ilk soru..."
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.formInput,
                  { color: colors.text, backgroundColor: colors.background, borderColor: colors.border },
                ]}
              />
            </View>

            {error ? (
              <Text style={[styles.formError, { color: colors.danger }]}>{error}</Text>
            ) : null}

            <Pressable
              onPress={handleSubmit}
              style={({ pressed }) => [
                styles.createSubmitBtn,
                { backgroundColor: colors.accent },
                pressed && { opacity: 0.85 },
              ]}>
              <Text style={[styles.createSubmitText, { color: colors.onAccent }]}>
                Kulübü Oluştur ve Katıl
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function BookClubModal({
  club,
  joined,
  comments,
  onToggleJoin,
  onAddComment,
  onClose,
}: {
  club: BookClubItem | null;
  joined: boolean;
  comments: ClubComment[];
  onToggleJoin: (clubId: string) => void;
  onAddComment: (clubId: string, text: string) => void;
  onClose: () => void;
}) {
  const colors = useOkuboxdTheme();
  const [draft, setDraft] = useState('');

  if (!club) return null;

  const allComments = [...comments, ...club.initialComments];
  const memberCount = club.members + (joined ? 1 : 0);

  const handleSend = () => {
    if (!draft.trim()) return;
    onAddComment(club.id, draft);
    setDraft('');
  };

  return (
    <Modal visible animationType="fade" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalWrap}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.modalBackdrop} onPress={onClose} />
        <View
          style={[
            styles.modalCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.modalTag, { color: colors.accent }]}>{club.tag}</Text>
              <Text style={[styles.modalTitle, { color: colors.text }]}>{club.name}</Text>
              <Text style={[styles.modalMeta, { color: colors.textMuted }]}>
                {club.schedule} · {memberCount} okur
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalBody}>
            <Text style={[styles.modalDesc, { color: colors.textSecondary }]}>
              {club.description}
            </Text>

            <View
              style={[
                styles.modalBookCard,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}>
              <Ionicons name="book-outline" size={20} color={colors.accent} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalBookLabel, { color: colors.textMuted }]}>
                  ŞU AN OKUNAN KİTAP
                </Text>
                <Text style={[styles.modalBookTitle, { color: colors.text }]}>
                  {club.currentBook}
                </Text>
                <Text style={[styles.modalBookAuthor, { color: colors.textSecondary }]}>
                  {club.author}
                </Text>
              </View>
              <Pressable
                onPress={() => onToggleJoin(club.id)}
                style={[
                  styles.modalJoinBtn,
                  {
                    backgroundColor: joined ? colors.wantSoft : colors.accent,
                    borderColor: joined ? colors.want : colors.accent,
                  },
                ]}>
                <Text
                  style={[
                    styles.modalJoinText,
                    { color: joined ? colors.want : colors.onAccent },
                  ]}>
                  {joined ? 'Üyesin ✓' : '+ Katıl'}
                </Text>
              </Pressable>
            </View>

            <View
              style={[
                styles.questionBox,
                { backgroundColor: colors.accentSoft, borderColor: colors.border },
              ]}>
              <Text style={[styles.questionLabel, { color: colors.accent }]}>
                TARTIŞMA SORUSU
              </Text>
              <Text style={[styles.questionText, { color: colors.text }]}>
                {club.discussionQuestion}
              </Text>
            </View>

            <Text style={[styles.commentsHeading, { color: colors.textSecondary }]}>
              Kulüp Notları ({allComments.length})
            </Text>

            {allComments.map((c) => (
              <View
                key={c.id}
                style={[styles.commentRow, { borderBottomColor: colors.border }]}>
                <View style={styles.commentTop}>
                  <Text style={[styles.commentAuthor, { color: colors.text }]}>{c.author}</Text>
                  <Text style={[styles.commentTime, { color: colors.textMuted }]}>
                    {c.timeAgo}
                  </Text>
                </View>
                <Text style={[styles.commentText, { color: colors.textSecondary }]}>
                  {c.text}
                </Text>
              </View>
            ))}
          </ScrollView>

          <View style={[styles.commentBar, { borderTopColor: colors.border }]}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Kulübe bir not bırak..."
              placeholderTextColor={colors.textMuted}
              onSubmitEditing={handleSend}
              style={[
                styles.commentInput,
                {
                  color: colors.text,
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            />
            <Pressable
              onPress={handleSend}
              style={[styles.commentSendBtn, { backgroundColor: colors.accent }]}>
              <Ionicons name="send" size={15} color={colors.onAccent} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

interface RightHomeSidebarProps {
  maxHeight?: number;
}

/**
 * Right-hand editorial rail on wide desktop screens, cleanly split into two halves:
 * - Top half: Kitap Kulübü (interactive reading clubs with detail modal)
 * - Bottom half: Full-bleed illustrated Letterboxd-style Okumeow Pro card
 */
export function RightHomeSidebar({ maxHeight }: RightHomeSidebarProps) {
  const colors = useOkuboxdTheme();
  const { isPro, profileName } = useLibrary();
  const { clubs, joinedIds, commentsByClub, toggleJoin, createClub, addComment } = useBookClubState();
  const [proModalOpen, setProModalOpen] = useState(false);
  const [createClubOpen, setCreateClubOpen] = useState(false);
  const [selectedClub, setSelectedClub] = useState<BookClubItem | null>(null);

  return (
    <View style={[styles.wrap, maxHeight ? { maxHeight } : undefined]}>
      {/* TOP HALF — Kitap Kulübü */}
      <View style={styles.halfSection}>
        <View style={[styles.sectionHead, { borderBottomColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Kitap Kulübü</Text>
          <Pressable onPress={() => setCreateClubOpen(true)} hitSlop={6}>
            <Text style={[styles.createHeaderLink, { color: colors.accent }]}>+ Kulüp Kur</Text>
          </Pressable>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.clubList}>
          {clubs.map((club, idx) => {
            const joined = joinedIds.includes(club.id);
            const memberCount = club.members + (joined ? 1 : 0);
            return (
              <Pressable
                key={club.id}
                onPress={() => setSelectedClub(club)}
                style={({ pressed }) => [
                  styles.clubItem,
                  idx < clubs.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: colors.border,
                  },
                  pressed && { opacity: 0.72 },
                ]}>
                <View style={styles.clubTopRow}>
                  <Text style={[styles.clubName, { color: colors.text }]} numberOfLines={1}>
                    {club.name}
                  </Text>
                  <Text style={[styles.clubTag, { color: colors.accent }]}>{club.tag}</Text>
                </View>

                <View style={styles.clubBookRow}>
                  <Ionicons name="book-outline" size={12} color={colors.textMuted} />
                  <Text
                    style={[styles.clubBookText, { color: colors.textSecondary }]}
                    numberOfLines={1}>
                    {club.currentBook}
                  </Text>
                </View>

                <View style={styles.clubFooter}>
                  <Text style={[styles.clubSchedule, { color: colors.textMuted }]}>
                    {club.schedule} · {memberCount} okur
                  </Text>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      toggleJoin(club.id);
                    }}
                    hitSlop={6}
                    style={({ pressed }) => [pressed && { opacity: 0.65 }]}>
                    <Text
                      style={[
                        styles.joinLink,
                        { color: joined ? colors.want : colors.accent },
                      ]}>
                      {joined ? 'Üyesin ✓' : '+ Katıl'}
                    </Text>
                  </Pressable>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* BOTTOM HALF — Letterboxd-style Illustrated Pro Ad Card */}
      <View style={styles.halfSection}>
        <Pressable
          onPress={() => setProModalOpen(true)}
          accessibilityLabel={isPro ? 'Okumeow Pro Üyeliği' : 'Okumeow Pro’ya Geç'}
          style={({ pressed }) => [
            styles.adCard,
            { borderColor: colors.border },
            pressed && { opacity: 0.92 },
          ]}>
          <Image
            source={AD_CAT_ART}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            contentPosition="center"
          />

          <LinearGradient
            colors={[
              'rgba(18, 12, 10, 0.78)',
              'rgba(18, 12, 10, 0.16)',
              'rgba(18, 12, 10, 0.14)',
              'rgba(18, 12, 10, 0.88)',
            ]}
            locations={[0, 0.34, 0.58, 1]}
            style={StyleSheet.absoluteFill}
          />

          <View style={styles.adContent}>
            <View style={styles.adTopBlock}>
              <Text style={styles.adHeadline}>
                {isPro ? 'OKUMEOW PRO\nAKTİF ✦' : 'OKUDUKLARINI\nKALICI KIL'}
              </Text>
            </View>

            <View style={styles.adBottomRow}>
              <Text style={styles.adCopy} numberOfLines={3}>
                {isPro
                  ? 'Okuma blogun, istatistiklerin ve tüm Pro ayrıcalıkların açık.'
                  : 'Kendi okuma blogunu yaz, notlarını paylaş ve istatistiklerini gör.'}
              </Text>
              <View style={styles.adProRow}>
                {!isPro ? <Text style={styles.adGetText}>GEÇ</Text> : null}
                <View style={[styles.adProBadge, { backgroundColor: colors.star }]}>
                  <Text style={styles.adProBadgeText}>PRO</Text>
                </View>
              </View>
            </View>
          </View>
        </Pressable>
      </View>

      <ProUpgradeModal visible={proModalOpen} onClose={() => setProModalOpen(false)} />
      <CreateBookClubModal
        visible={createClubOpen}
        onClose={() => setCreateClubOpen(false)}
        onCreate={(input) => {
          const created = createClub(input);
          setCreateClubOpen(false);
          setSelectedClub(created);
        }}
      />
      <BookClubModal
        club={selectedClub}
        joined={selectedClub ? joinedIds.includes(selectedClub.id) : false}
        comments={selectedClub ? commentsByClub[selectedClub.id] ?? [] : []}
        onToggleJoin={toggleJoin}
        onAddComment={(clubId, text) => addComment(clubId, profileName || 'Okuyucu', text)}
        onClose={() => setSelectedClub(null)}
      />
    </View>
  );
}

/** Compact horizontal Book Club strip for narrow/mobile home screens. */
export function MobileBookClubStrip() {
  const colors = useOkuboxdTheme();
  const { profileName } = useLibrary();
  const { clubs, joinedIds, commentsByClub, toggleJoin, createClub, addComment } = useBookClubState();
  const [selectedClub, setSelectedClub] = useState<BookClubItem | null>(null);
  const [createClubOpen, setCreateClubOpen] = useState(false);

  return (
    <View style={styles.mobileStripWrap}>
      <View style={[styles.sectionHead, { borderBottomColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Kitap Kulübü</Text>
        <Pressable onPress={() => setCreateClubOpen(true)} hitSlop={6}>
          <Text style={[styles.createHeaderLink, { color: colors.accent }]}>+ Kulüp Kur</Text>
        </Pressable>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.mobileClubScroll}>
        {clubs.map((club) => {
          const joined = joinedIds.includes(club.id);
          return (
            <Pressable
              key={club.id}
              onPress={() => setSelectedClub(club)}
              style={({ pressed }) => [
                styles.mobileClubCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
                pressed && { opacity: 0.8 },
              ]}>
              <Text style={[styles.clubTag, { color: colors.accent }]}>{club.tag}</Text>
              <Text style={[styles.clubName, { color: colors.text }]} numberOfLines={1}>
                {club.name}
              </Text>
              <Text
                style={[styles.clubBookText, { color: colors.textSecondary }]}
                numberOfLines={1}>
                {club.currentBook}
              </Text>
              <View style={styles.clubFooter}>
                <Text style={[styles.clubSchedule, { color: colors.textMuted }]}>
                  {club.schedule}
                </Text>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    toggleJoin(club.id);
                  }}
                  hitSlop={6}>
                  <Text style={[styles.joinLink, { color: joined ? colors.want : colors.accent }]}>
                    {joined ? 'Üyesin ✓' : '+ Katıl'}
                  </Text>
                </Pressable>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <CreateBookClubModal
        visible={createClubOpen}
        onClose={() => setCreateClubOpen(false)}
        onCreate={(input) => {
          const created = createClub(input);
          setCreateClubOpen(false);
          setSelectedClub(created);
        }}
      />

      <BookClubModal
        club={selectedClub}
        joined={selectedClub ? joinedIds.includes(selectedClub.id) : false}
        comments={selectedClub ? commentsByClub[selectedClub.id] ?? [] : []}
        onToggleJoin={toggleJoin}
        onAddComment={(clubId, text) => addComment(clubId, profileName || 'Okuyucu', text)}
        onClose={() => setSelectedClub(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    gap: 18,
  },
  halfSection: {
    flex: 1,
    minHeight: 0,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingBottom: 7,
    marginBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  sectionMeta: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  clubList: {
    paddingBottom: 6,
  },
  clubItem: {
    paddingVertical: 9,
    gap: 4,
  },
  clubTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  clubName: {
    fontSize: 14,
    fontWeight: '800',
    flex: 1,
  },
  clubTag: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  clubBookRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  clubBookText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  clubFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  clubSchedule: {
    fontSize: 12,
  },
  joinLink: {
    fontSize: 12.5,
    fontWeight: '800',
  },

  mobileStripWrap: {
    marginHorizontal: 16,
    marginTop: 22,
  },
  mobileClubScroll: {
    gap: 10,
    paddingBottom: 4,
  },
  mobileClubCard: {
    width: 210,
    padding: 12,
    borderRadius: 0,
    borderWidth: 1,
    gap: 4,
  },

  adCard: {
    width: '100%',
    aspectRatio: 530 / 595,
    maxHeight: '100%',
    borderRadius: 0,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  adContent: {
    flex: 1,
    padding: 13,
    justifyContent: 'space-between',
  },
  adTopBlock: {
    alignItems: 'flex-start',
  },
  adHeadline: {
    color: '#F7F3EA',
    fontSize: 17,
    fontWeight: '900',
    lineHeight: 20,
    letterSpacing: 0.3,
    textShadowColor: 'rgba(0, 0, 0, 0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  adBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  adCopy: {
    flex: 1,
    color: 'rgba(247, 243, 234, 0.92)',
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '500',
  },
  adProRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  adGetText: {
    color: '#F7F3EA',
    fontSize: 11.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  adProBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 0,
  },
  adProBadgeText: {
    color: '#1C1410',
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  modalWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(18, 12, 10, 0.65)',
  },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '86%',
    borderRadius: 0,
    borderWidth: 1,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTag: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    marginTop: 2,
  },
  modalMeta: {
    fontSize: 12.5,
    marginTop: 2,
  },
  modalBody: {
    padding: 16,
    gap: 14,
  },
  modalDesc: {
    fontSize: 14,
    lineHeight: 20,
  },
  modalBookCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 0,
    borderWidth: 1,
  },
  modalBookLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  modalBookTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  modalBookAuthor: {
    fontSize: 13,
  },
  modalJoinBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 0,
    borderWidth: 1,
  },
  modalJoinText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  questionBox: {
    padding: 12,
    borderRadius: 0,
    borderWidth: 1,
    gap: 4,
  },
  questionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  questionText: {
    fontSize: 14,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  commentsHeading: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 4,
  },
  commentRow: {
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 3,
  },
  commentTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  commentAuthor: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  commentTime: {
    fontSize: 11.5,
  },
  commentText: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  commentBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  commentInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 13.5,
  },
  commentSendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createHeaderLink: {
    fontSize: 12,
    fontWeight: '800',
  },
  formField: {
    gap: 5,
  },
  formRow2: {
    flexDirection: 'row',
    gap: 10,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  formInput: {
    borderWidth: 1,
    borderRadius: 0,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 13.5,
  },
  formTextarea: {
    minHeight: 68,
    textAlignVertical: 'top',
  },
  tagPickerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagPickerChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderRadius: 0,
  },
  tagPickerText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  formError: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  createSubmitBtn: {
    marginTop: 4,
    paddingVertical: 12,
    borderRadius: 0,
    alignItems: 'center',
  },
  createSubmitText: {
    fontSize: 14,
    fontWeight: '800',
  },
});
