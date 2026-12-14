import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CatAvatarModal } from '@/components/cat-avatar-modal';

import {
  Avatar,
  MiniCover,
  ProfileHeaderStats,
  ProfileLibrary,
  SectionHeader,
} from '@/components/profile-view';
import { StarRating } from '@/components/star-rating';
import { PAGE_MAX_WIDTH, WIDE_BREAKPOINT } from '@/constants/okuboxd-theme';
import { Fonts } from '@/constants/theme';
import { USERNAME_RULE, useAuth } from '@/context/auth-context';
import { useLibrary } from '@/context/library-context';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';
import { cacheBooks } from '@/services/book-cache';
import {
  acceptFriendRequest,
  fetchFriendsActivity,
  FriendActivity,
  FriendEntry,
  getFriendships,
  removeFriendship,
  searchProfiles,
  sendFriendRequest,
  SocialProfile,
} from '@/services/social';
import { formatBookTitle } from '@/utils/format-title';

export default function ProfileScreen() {
  const colors = useOkuboxdTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE_BREAKPOINT;
  const { configured, userId, profile, signIn, signUp, signOut } = useAuth();
  const { logs, blogPosts, profileName, profileSettings, updateProfileSettings } = useLibrary();
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);

  const [friendships, setFriendships] = useState<FriendEntry[]>([]);
  const [friendActivity, setFriendActivity] = useState<FriendActivity[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Auth modal
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authUsername, setAuthUsername] = useState('');
  const [authDisplayName, setAuthDisplayName] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Friend search modal
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SocialProfile[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [sendingTo, setSendingTo] = useState<string | null>(null);

  const loadSocial = useCallback(async (uid: string) => {
    const list = await getFriendships(uid);
    setFriendships(list);
    const accepted = list.filter((f) => f.status === 'accepted').map((f) => f.profile);
    const activity = await fetchFriendsActivity(accepted, 16);
    setFriendActivity(activity);
  }, []);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    getFriendships(userId)
      .then(async (list) => {
        if (!active) return;
        setFriendships(list);
        const accepted = list.filter((f) => f.status === 'accepted').map((f) => f.profile);
        const activity = await fetchFriendsActivity(accepted, 16);
        if (active) setFriendActivity(activity);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [userId]);

  const handleRefresh = useCallback(async () => {
    if (!userId) return;
    setIsRefreshing(true);
    try {
      await loadSocial(userId);
    } catch {
      // Ignore transient refresh failure
    } finally {
      setIsRefreshing(false);
    }
  }, [userId, loadSocial]);

  const incomingRequests = useMemo(
    () => friendships.filter((f) => f.status === 'pending' && f.direction === 'incoming'),
    [friendships]
  );

  const acceptedFriends = useMemo(
    () => friendships.filter((f) => f.status === 'accepted'),
    [friendships]
  );

  const friendshipByUserId = useMemo(
    () => new Map(friendships.map((f) => [f.profile.id, f])),
    [friendships]
  );

  const displayName = (userId && profile?.display_name) || profileName;
  const shownUsername = (userId && profile?.username) || profileSettings.username;
  const shownBio = (userId && profile?.bio) || profileSettings.bio;
  const logList = useMemo(() => Object.values(logs), [logs]);

  const openAuthModal = (mode: 'signin' | 'signup') => {
    setAuthMode(mode);
    setAuthError(null);
    setAuthNotice(null);
    setAuthOpen(true);
  };

  const handleAuthSubmit = async () => {
    setAuthError(null);
    setAuthNotice(null);

    if (!authEmail.trim() || !authPassword) {
      setAuthError('E-posta ve şifre gerekli.');
      return;
    }

    if (authMode === 'signup') {
      const cleanUser = authUsername.trim().toLowerCase();
      if (!USERNAME_RULE.test(cleanUser)) {
        setAuthError('Kullanıcı adı 3-20 karakter olmalı (küçük harf, rakam, _).');
        return;
      }
    }

    setAuthBusy(true);
    try {
      if (authMode === 'signin') {
        await signIn(authEmail, authPassword);
        setAuthOpen(false);
      } else {
        const res = await signUp({
          email: authEmail,
          password: authPassword,
          username: authUsername,
          displayName: authDisplayName || authUsername,
        });
        if (res.needsConfirmation) {
          setAuthNotice('Doğrulama bağlantısı e-posta adresine gönderildi. Onayladıktan sonra giriş yapabilirsin.');
        } else {
          setAuthOpen(false);
        }
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'İşlem başarısız oldu.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSearchFriends = async (text: string) => {
    setSearchQuery(text);
    if (!userId || text.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const found = await searchProfiles(text, userId);
      setSearchResults(found);
    } catch {
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSendRequest = async (targetId: string) => {
    if (!userId) return;
    setSendingTo(targetId);
    try {
      await sendFriendRequest(userId, targetId);
      await loadSocial(userId);
    } catch {
      // Ignore duplicate or transient errors
    } finally {
      setSendingTo(null);
    }
  };

  const handleAccept = async (friendshipId: number) => {
    if (!userId) return;
    try {
      await acceptFriendRequest(friendshipId);
      await loadSocial(userId);
    } catch {
      // Ignore transient errors
    }
  };

  const handleRemoveFriend = async (friendshipId: number) => {
    if (!userId) return;
    try {
      await removeFriendship(friendshipId);
      await loadSocial(userId);
    } catch {
      // Ignore transient errors
    }
  };

  const sidebarSocial = (
    <>
      {!userId ? (
        configured ? (
          <View style={[styles.socialCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.socialTitle, { color: colors.text }]}>Sosyal Okuma Profili</Text>
            <Text style={[styles.socialDesc, { color: colors.textSecondary }]}>
              Arkadaşlarınla ekleşmek, kitaplığını senkronize etmek ve son okuduklarını paylaşmak için giriş yap.
            </Text>
            <View style={styles.authBtnRow}>
              <Pressable
                onPress={() => openAuthModal('signin')}
                style={[styles.primaryBtn, { backgroundColor: colors.accent }]}>
                <Text style={[styles.primaryBtnText, { color: colors.onAccent }]}>Giriş Yap</Text>
              </Pressable>
              <Pressable
                onPress={() => openAuthModal('signup')}
                style={[styles.secondaryBtn, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
                <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Kayıt Ol</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={[styles.socialCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.setupRow}>
              <Ionicons name="people-outline" size={16} color={colors.want} />
              <Text style={[styles.socialTitle, { color: colors.text }]}>Arkadaş Sistemi</Text>
            </View>
            <Text style={[styles.socialDesc, { color: colors.textSecondary }]}>
              Yerel profilin aktif. Hesap ve arkadaşlık için{' '}
              <Text style={{ fontWeight: '700', color: colors.text }}>.env.local</Text> dosyasına Supabase bilgilerini ekleyip{' '}
              <Text style={{ fontWeight: '700', color: colors.text }}>supabase/schema.sql</Text> şemasını çalıştır.
            </Text>
          </View>
        )
      ) : (
        <>
          {incomingRequests.length > 0 ? (
            <View>
              <SectionHeader title="Arkadaşlık İstekleri" right={`${incomingRequests.length}`} noMargin />
              {incomingRequests.map((req) => (
                <View
                  key={req.friendshipId}
                  style={[styles.requestRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Pressable
                    onPress={() =>
                      router.push({ pathname: '/user/[username]', params: { username: req.profile.username } })
                    }
                    style={styles.requestIdentity}>
                    <Avatar name={req.profile.display_name || req.profile.username} size={36} />
                    <View style={styles.requestText}>
                      <Text numberOfLines={1} style={[styles.requestName, { color: colors.text }]}>
                        {req.profile.display_name || req.profile.username}
                      </Text>
                      <Text numberOfLines={1} style={[styles.requestUser, { color: colors.textMuted }]}>
                        @{req.profile.username}
                      </Text>
                    </View>
                  </Pressable>
                  <View style={styles.requestBtns}>
                    <Pressable
                      onPress={() => void handleAccept(req.friendshipId)}
                      style={[styles.reqAcceptBtn, { backgroundColor: colors.accent }]}>
                      <Ionicons name="checkmark" size={14} color={colors.onAccent} />
                    </Pressable>
                    <Pressable
                      onPress={() => void handleRemoveFriend(req.friendshipId)}
                      style={[styles.reqDeclineBtn, { borderColor: colors.border }]}>
                      <Ionicons name="close" size={14} color={colors.textSecondary} />
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          <View>
            <SectionHeader title="Arkadaşlar" right={`${acceptedFriends.length}`} noMargin />
            {acceptedFriends.length > 0 ? (
              <View style={styles.friendsGrid}>
                {acceptedFriends.map((f) => (
                  <Pressable
                    key={f.friendshipId}
                    onPress={() =>
                      router.push({ pathname: '/user/[username]', params: { username: f.profile.username } })
                    }
                    style={[styles.friendChip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Avatar name={f.profile.display_name || f.profile.username} size={34} />
                    <View style={styles.friendChipText}>
                      <Text numberOfLines={1} style={[styles.friendName, { color: colors.text }]}>
                        {f.profile.display_name || f.profile.username}
                      </Text>
                      <Text numberOfLines={1} style={[styles.friendHandle, { color: colors.textMuted }]}>
                        @{f.profile.username}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : (
              <Text style={[styles.emptyNote, { color: colors.textMuted }]}>
                Henüz arkadaşın yok. “Arkadaş Ekle” ile arkadaşlarını bulabilirsin.
              </Text>
            )}
          </View>
        </>
      )}
    </>
  );

  const mainSocial =
    userId && friendActivity.length > 0 ? (
      <View>
        <SectionHeader title="Arkadaşların Aktivitesi" noMargin />
        {friendActivity.map((item) => (
          <View
            key={`${item.profile.id}:${item.log.book.id}`}
            style={[styles.activityRow, { borderBottomColor: colors.border }]}>
            <MiniCover book={item.log.book} width={50} />
            <View style={styles.activityBody}>
              <Pressable
                onPress={() =>
                  router.push({ pathname: '/user/[username]', params: { username: item.profile.username } })
                }>
                <Text style={[styles.activityActor, { color: colors.textSecondary }]}>
                  <Text style={{ fontWeight: '800', color: colors.text }}>
                    {item.profile.display_name || item.profile.username}
                  </Text>{' '}
                  @{item.profile.username}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  cacheBooks([item.log.book]);
                  router.push({ pathname: '/book/[id]', params: { id: item.log.book.id } });
                }}>
                <Text numberOfLines={1} style={[styles.activityBook, { color: colors.text }]}>
                  {formatBookTitle(item.log.book.title, item.log.book.language)}
                </Text>
              </Pressable>
              <View style={styles.activityMeta}>
                {item.log.shelf ? (
                  <View
                    style={[
                      styles.statusTag,
                      {
                        backgroundColor:
                          item.log.shelf === 'read' ? colors.accentSoft : colors.wantSoft,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.statusTagText,
                        { color: item.log.shelf === 'read' ? colors.accent : colors.want },
                      ]}>
                      {item.log.shelf === 'read' ? 'Okudu' : 'Okuyacak'}
                    </Text>
                  </View>
                ) : null}
                {item.log.rating ? <StarRating rating={item.log.rating} readonly size={11} /> : null}
                {item.log.isFavorite ? <Ionicons name="heart" size={11} color={colors.favorite} /> : null}
              </View>
              {item.log.review ? (
                <Text numberOfLines={2} style={[styles.activityReview, { color: colors.textSecondary }]}>
                  {item.log.review}
                </Text>
              ) : null}
            </View>
          </View>
        ))}
      </View>
    ) : null;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={[]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          userId ? (
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void handleRefresh()}
              tintColor={colors.accent}
            />
          ) : undefined
        }>
        {/* Letterboxd profile header: circular avatar + stacked name/edit/location on left, 5-col stats on right */}
        <View style={[styles.headerRow, isWide && styles.headerRowWide]}>
          <View style={styles.headerIdentity}>
            <Pressable
              onPress={() => setAvatarPickerOpen(true)}
              accessibilityLabel="Kedi avatarı seç"
              style={({ pressed }) => [styles.avatarPressWrap, pressed && { opacity: 0.85 }]}>
              <Avatar
                name={displayName}
                size={isWide ? 96 : 76}
                uri={profileSettings.avatarUri}
                bgColor={profileSettings.avatarColor}
              />
              <View
                style={[
                  styles.avatarPlusBadge,
                  { backgroundColor: colors.accent, borderColor: colors.background },
                ]}>
                <Ionicons name="add" size={16} color={colors.onAccent} />
              </View>
            </Pressable>
            <View style={styles.headerText}>
              <Text style={[styles.displayName, { color: colors.text, fontFamily: Fonts?.display }]}>
                {displayName}
              </Text>
              {isWide ? (
                <View style={styles.nameActionLine}>
                  <Pressable
                    onPress={() => router.push('/settings')}
                    style={({ pressed }) => [
                      styles.editBtn,
                      { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                      pressed && { opacity: 0.8 },
                    ]}>
                    <Text style={[styles.editBtnText, { color: colors.textSecondary }]}>
                      PROFİLİ DÜZENLE
                    </Text>
                  </Pressable>
                  {userId ? (
                    <Pressable
                      onPress={() => {
                        setSearchQuery('');
                        setSearchResults([]);
                        setSearchOpen(true);
                      }}
                      accessibilityLabel="Arkadaş Ekle"
                      style={({ pressed }) => [
                        styles.editBtn,
                        styles.iconActionBtn,
                        { backgroundColor: colors.accent, borderColor: colors.accent },
                        pressed && { opacity: 0.8 },
                      ]}>
                      <Ionicons name="person-add-outline" size={13} color={colors.onAccent} />
                      <Text style={[styles.editBtnText, { color: colors.onAccent }]}>
                        ARKADAŞ EKLE
                      </Text>
                    </Pressable>
                  ) : null}
                  {userId ? (
                    <Pressable
                      onPress={() => void signOut()}
                      style={({ pressed }) => [
                        styles.editBtn,
                        styles.iconActionBtn,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                        pressed && { opacity: 0.8 },
                      ]}>
                      <Ionicons name="log-out-outline" size={13} color={colors.textSecondary} />
                      <Text style={[styles.editBtnText, { color: colors.textSecondary }]}>
                        ÇIKIŞ YAP
                      </Text>
                    </Pressable>
                  ) : null}
                  <Pressable
                    onPress={() => router.push('/settings')}
                    accessibilityLabel="Hesap Ayarları"
                    style={({ pressed }) => [
                      styles.moreCircleBtn,
                      { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                      pressed && { opacity: 0.75 },
                    ]}>
                    <Ionicons name="settings-outline" size={14} color={colors.textSecondary} />
                  </Pressable>
                </View>
              ) : null}
              {shownUsername || profileSettings.location || profileSettings.website ? (
                <View style={styles.metaLine}>
                  {profileSettings.location ? (
                    <View style={styles.metaChip}>
                      <Ionicons name="location-outline" size={13} color={colors.textMuted} />
                      <Text style={[styles.metaChipText, { color: colors.textMuted }]}>
                        {profileSettings.location}
                      </Text>
                    </View>
                  ) : null}
                  {shownUsername ? (
                    <Text style={[styles.username, { color: colors.textMuted }]}>@{shownUsername}</Text>
                  ) : null}
                  {profileSettings.website ? (
                    <View style={styles.metaChip}>
                      <Ionicons name="link-outline" size={12} color={colors.textMuted} />
                      <Text style={[styles.metaChipText, { color: colors.textMuted }]}>
                        {profileSettings.website}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : null}
              {shownBio ? (
                <Text style={[styles.bio, { color: colors.textSecondary }]}>{shownBio}</Text>
              ) : null}
            </View>
          </View>

          {!isWide ? (
            <View style={[styles.nameActionLine, styles.nameActionLineMobile]}>
              <Pressable
                onPress={() => router.push('/settings')}
                style={({ pressed }) => [
                  styles.editBtn,
                  { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  pressed && { opacity: 0.8 },
                ]}>
                <Text style={[styles.editBtnText, { color: colors.textSecondary }]}>
                  PROFİLİ DÜZENLE
                </Text>
              </Pressable>
              {userId ? (
                <Pressable
                  onPress={() => {
                    setSearchQuery('');
                    setSearchResults([]);
                    setSearchOpen(true);
                  }}
                  accessibilityLabel="Arkadaş Ekle"
                  style={({ pressed }) => [
                    styles.editBtn,
                    styles.iconActionBtn,
                    { backgroundColor: colors.accent, borderColor: colors.accent },
                    pressed && { opacity: 0.8 },
                  ]}>
                  <Ionicons name="person-add-outline" size={13} color={colors.onAccent} />
                  <Text style={[styles.editBtnText, { color: colors.onAccent }]}>
                    ARKADAŞ EKLE
                  </Text>
                </Pressable>
              ) : null}
              {userId ? (
                <Pressable
                  onPress={() => void signOut()}
                  style={({ pressed }) => [
                    styles.editBtn,
                    styles.iconActionBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                    pressed && { opacity: 0.8 },
                  ]}>
                  <Ionicons name="log-out-outline" size={13} color={colors.textSecondary} />
                  <Text style={[styles.editBtnText, { color: colors.textSecondary }]}>
                    ÇIKIŞ YAP
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <ProfileHeaderStats
            logs={logList}
            friendCount={acceptedFriends.length}
            blogCount={blogPosts.length}
          />
        </View>

        {/* Letterboxd two-column library & social layout */}
        <ProfileLibrary
          logs={logList}
          blogPosts={blogPosts}
          favoriteBookIds={profileSettings.favoriteBookIds}
          showWatchlist={profileSettings.showWantOnProfile}
          sidebarExtra={sidebarSocial}
          mainExtra={mainSocial}
        />
      </ScrollView>

      {/* Auth Modal */}
      <Modal visible={authOpen} animationType="slide" transparent onRequestClose={() => setAuthOpen(false)}>
        <KeyboardAvoidingView style={styles.modalWrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={styles.modalBackdrop} onPress={() => setAuthOpen(false)} />
          <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.authTabs}>
              {(
                [
                  ['signin', 'Giriş Yap'],
                  ['signup', 'Hesap Oluştur'],
                ] as const
              ).map(([mode, label]) => {
                const active = authMode === mode;
                return (
                  <Pressable
                    key={mode}
                    onPress={() => {
                      setAuthMode(mode);
                      setAuthError(null);
                      setAuthNotice(null);
                    }}
                    style={[
                      styles.authTab,
                      active && { borderBottomColor: colors.accent, borderBottomWidth: 2 },
                    ]}>
                    <Text style={[styles.authTabText, { color: active ? colors.text : colors.textMuted }]}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {authMode === 'signup' ? (
              <>
                <TextInput
                  value={authUsername}
                  onChangeText={setAuthUsername}
                  placeholder="Kullanıcı adı (ör. nevruz)"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[
                    styles.input,
                    { color: colors.text, backgroundColor: colors.background, borderColor: colors.border },
                  ]}
                />
                <TextInput
                  value={authDisplayName}
                  onChangeText={setAuthDisplayName}
                  placeholder="Görünen ad"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    { color: colors.text, backgroundColor: colors.background, borderColor: colors.border },
                  ]}
                />
              </>
            ) : null}

            <TextInput
              value={authEmail}
              onChangeText={setAuthEmail}
              placeholder="E-posta"
              placeholderTextColor={colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.background, borderColor: colors.border },
              ]}
            />
            <TextInput
              value={authPassword}
              onChangeText={setAuthPassword}
              placeholder="Şifre"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.background, borderColor: colors.border },
              ]}
            />

            {authError ? <Text style={[styles.errorText, { color: colors.danger }]}>{authError}</Text> : null}
            {authNotice ? <Text style={[styles.noticeText, { color: colors.want }]}>{authNotice}</Text> : null}

            <View style={styles.sheetActions}>
              <Pressable onPress={() => setAuthOpen(false)} style={styles.cancelBtn}>
                <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Kapat</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleAuthSubmit()}
                disabled={authBusy}
                style={[styles.saveBtn, { backgroundColor: colors.accent }]}>
                <Text style={[styles.saveBtnText, { color: colors.onAccent }]}>
                  {authBusy ? 'Bekle…' : authMode === 'signin' ? 'Giriş Yap' : 'Kayıt Ol'}
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Friend Search Modal */}
      <Modal visible={searchOpen} animationType="slide" transparent onRequestClose={() => setSearchOpen(false)}>
        <KeyboardAvoidingView style={styles.modalWrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={styles.modalBackdrop} onPress={() => setSearchOpen(false)} />
          <View style={[styles.sheet, styles.searchSheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.searchSheetHead}>
              <Text style={[styles.sheetLabel, { color: colors.textMuted }]}>Arkadaş Ara</Text>
              <Pressable onPress={() => setSearchOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>
            <TextInput
              value={searchQuery}
              onChangeText={(t) => void handleSearchFriends(t)}
              placeholder="Kullanıcı adı veya isim yaz…"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoFocus
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.background, borderColor: colors.border },
              ]}
            />
            <ScrollView style={styles.searchResults} keyboardShouldPersistTaps="handled">
              {isSearching ? (
                <ActivityIndicator size="small" color={colors.accent} style={styles.searchLoader} />
              ) : searchQuery.trim().length < 2 ? (
                <Text style={[styles.emptyNote, { color: colors.textMuted }]}>En az 2 karakter yaz.</Text>
              ) : searchResults.length === 0 ? (
                <Text style={[styles.emptyNote, { color: colors.textMuted }]}>Kullanıcı bulunamadı.</Text>
              ) : (
                searchResults.map((user) => {
                  const existing = friendshipByUserId.get(user.id);
                  return (
                    <View key={user.id} style={[styles.searchRow, { borderBottomColor: colors.border }]}>
                      <Pressable
                        onPress={() => {
                          setSearchOpen(false);
                          router.push({ pathname: '/user/[username]', params: { username: user.username } });
                        }}
                        style={styles.requestIdentity}>
                        <Avatar name={user.display_name || user.username} size={40} />
                        <View style={styles.requestText}>
                          <Text style={[styles.requestName, { color: colors.text }]}>
                            {user.display_name || user.username}
                          </Text>
                          <Text style={[styles.requestUser, { color: colors.textMuted }]}>@{user.username}</Text>
                        </View>
                      </Pressable>
                      {existing?.status === 'accepted' ? (
                        <View style={[styles.badgeChip, { backgroundColor: colors.wantSoft }]}>
                          <Text style={[styles.badgeChipText, { color: colors.want }]}>Arkadaşsınız</Text>
                        </View>
                      ) : existing?.status === 'pending' ? (
                        <View style={[styles.badgeChip, { backgroundColor: colors.surfaceElevated }]}>
                          <Text style={[styles.badgeChipText, { color: colors.textSecondary }]}>
                            {existing.direction === 'outgoing' ? 'İstek Gönderildi' : 'İstek Bekliyor'}
                          </Text>
                        </View>
                      ) : (
                        <Pressable
                          onPress={() => void handleSendRequest(user.id)}
                          disabled={sendingTo === user.id}
                          style={[styles.addFriendBtn, { backgroundColor: colors.accent }]}>
                          <Text style={[styles.addFriendText, { color: colors.onAccent }]}>
                            {sendingTo === user.id ? '…' : 'Ekle'}
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      <CatAvatarModal
        visible={avatarPickerOpen}
        selectedUri={profileSettings.avatarUri}
        onSelect={(avatarId) => updateProfileSettings({ avatarUri: avatarId })}
        onClear={() => updateProfileSettings({ avatarUri: undefined })}
        onClose={() => setAvatarPickerOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    paddingBottom: 104,
    paddingTop: 18,
    width: '100%',
    maxWidth: PAGE_MAX_WIDTH,
    alignSelf: 'center',
  },

  headerRow: {
    paddingHorizontal: 16,
    paddingBottom: 20,
    gap: 16,
  },
  headerRowWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 24,
  },
  headerIdentity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarPressWrap: { position: 'relative' },
  avatarPlusBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1, gap: 6 },
  nameActionLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  nameActionLineMobile: {
    gap: 8,
    marginTop: 4,
  },
  displayName: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  editBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 0,
    borderWidth: 1,
  },
  iconActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  editBtnText: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.7 },
  moreCircleBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  metaChip: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  metaChipText: { fontSize: 12, fontWeight: '500' },
  username: { fontSize: 12.5, fontWeight: '600' },
  bio: { fontSize: 13, lineHeight: 19, marginTop: 2 },
  headerActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 0,
    borderWidth: 1,
  },
  pillBtnText: { fontSize: 12, fontWeight: '700' },

  socialCard: {
    marginTop: 20,
    padding: 14,
    borderRadius: 0,
    borderWidth: 1,
    gap: 8,
  },
  setupRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  socialTitle: { fontSize: 14, fontWeight: '800' },
  socialDesc: { fontSize: 12.5, lineHeight: 18 },
  authBtnRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  primaryBtn: { flex: 1, paddingVertical: 9, borderRadius: 0, alignItems: 'center' },
  primaryBtnText: { fontSize: 12.5, fontWeight: '800' },
  secondaryBtn: { flex: 1, paddingVertical: 9, borderRadius: 0, borderWidth: 1, alignItems: 'center' },
  secondaryBtnText: { fontSize: 12.5, fontWeight: '700' },

  requestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
    padding: 8,
    borderRadius: 0,
    borderWidth: 1,
  },
  requestIdentity: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  requestText: { flex: 1, gap: 1 },
  requestName: { fontSize: 13, fontWeight: '700' },
  requestUser: { fontSize: 11.5 },
  requestBtns: { flexDirection: 'row', gap: 5 },
  reqAcceptBtn: { padding: 6, borderRadius: 0 },
  reqDeclineBtn: { padding: 6, borderRadius: 0, borderWidth: 1 },

  friendsGrid: { gap: 8 },
  friendChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    borderRadius: 0,
    borderWidth: 1,
  },
  friendChipText: { flex: 1, gap: 1 },
  friendName: { fontSize: 13, fontWeight: '700' },
  friendHandle: { fontSize: 11.5 },
  emptyNote: { fontSize: 12.5, fontStyle: 'italic' },

  activityRow: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  activityBody: { flex: 1, gap: 4 },
  activityActor: { fontSize: 12 },
  activityBook: { fontSize: 15, fontWeight: '800' },
  activityMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusTag: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 0 },
  statusTagText: { fontSize: 11, fontWeight: '700' },
  activityReview: { fontSize: 13, lineHeight: 18 },

  resetWrap: { paddingHorizontal: 16, marginTop: 28 },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 0,
    borderWidth: 1,
  },
  resetText: { fontSize: 13, fontWeight: '700' },

  modalWrap: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheet: {
    padding: 16,
    gap: 10,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderWidth: 1,
    borderBottomWidth: 0,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  searchSheet: { maxHeight: '80%' },
  searchSheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetLabel: { fontSize: 13, fontWeight: '800', letterSpacing: 0.2 },
  input: {
    borderWidth: 1,
    borderRadius: 0,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  sheetActions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8, marginTop: 4 },
  cancelBtn: { paddingHorizontal: 14, paddingVertical: 10 },
  cancelText: { fontSize: 14, fontWeight: '700' },
  saveBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 0 },
  saveBtnText: { fontSize: 14, fontWeight: '800' },

  authTabs: { flexDirection: 'row', gap: 20, marginBottom: 4 },
  authTab: { paddingVertical: 8, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  authTabText: { fontSize: 14, fontWeight: '800' },
  errorText: { fontSize: 13, fontWeight: '600' },
  noticeText: { fontSize: 13, fontWeight: '600' },

  searchResults: { maxHeight: 320, marginTop: 4 },
  searchLoader: { marginVertical: 16 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  addFriendBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 0 },
  addFriendText: { fontSize: 12, fontWeight: '800' },
  badgeChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 0 },
  badgeChipText: { fontSize: 12, fontWeight: '700' },
});
