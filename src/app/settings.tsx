import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookCover } from '@/components/book-cover';
import { Avatar, SectionHeader } from '@/components/profile-view';
import { PAGE_MAX_WIDTH, WIDE_BREAKPOINT } from '@/constants/okuboxd-theme';
import { Fonts } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useLibrary } from '@/context/library-context';
import { CAT_AVATARS } from '@/data/cat-avatars';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';
import { supabase } from '@/lib/supabase';
import { searchBooks } from '@/services/book-api';
import { cacheBooks } from '@/services/book-cache';
import { deleteMyAccount } from '@/services/social';
import { Book } from '@/types/book';
import { formatBookTitle } from '@/utils/format-title';

type SettingsTab = 'profile' | 'avatar' | 'account';

const SETTINGS_TABS: { id: SettingsTab; label: string }[] = [
  { id: 'profile', label: 'Profil' },
  { id: 'avatar', label: 'Avatar' },
  { id: 'account', label: 'Hesap ve Veri' },
];

const AVATAR_SWATCHES = [
  '#7A1C2E',
  '#586342',
  '#B98229',
  '#2A1E1B',
  '#9B2743',
  '#6B7452',
] as const;

export default function AccountSettingsScreen() {
  const colors = useOkuboxdTheme();
  const { isLoaded } = useLibrary();

  if (!isLoaded) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </SafeAreaView>
    );
  }

  return <AccountSettingsContent />;
}

function AccountSettingsContent() {
  const colors = useOkuboxdTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE_BREAKPOINT;

  const { userId, session, profile, saveProfile, signOut } = useAuth();
  const {
    logs,
    stats,
    profileName,
    profileSettings,
    updateProfileSettings,
    setFavoriteSlot,
    resetLibrary,
  } = useLibrary();

  const [tab, setTab] = useState<SettingsTab>('profile');

  // Form fields (initialized once `isLoaded` is true)
  const [username, setUsername] = useState(
    () => (userId && profile?.username) || profileSettings.username
  );
  const [givenName, setGivenName] = useState(() => {
    if (profileSettings.givenName) return profileSettings.givenName;
    if (userId && profile?.display_name) return profile.display_name;
    return profileName === 'Okuyucu' ? '' : profileName;
  });
  const [familyName, setFamilyName] = useState(() => profileSettings.familyName);
  const [email, setEmail] = useState(
    () => (userId && session?.user.email) || profileSettings.email
  );
  const [location, setLocation] = useState(() => profileSettings.location);
  const [website, setWebsite] = useState(() => profileSettings.website);
  const [bio, setBio] = useState(() => (userId && profile?.bio) || profileSettings.bio);
  const [showWantOnProfile, setShowWantOnProfile] = useState(
    () => profileSettings.showWantOnProfile
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Favorite picker modal
  const [pickerSlot, setPickerSlot] = useState<number | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');
  const [pickerResults, setPickerResults] = useState<Book[]>([]);
  const [isSearchingPicker, setIsSearchingPicker] = useState(false);
  const searchAbortRef = useRef<AbortController | null>(null);

  // Password change (Supabase)
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const displayName =
    [givenName.trim(), familyName.trim()].filter(Boolean).join(' ') ||
    (userId && profile?.display_name) ||
    profileName;

  const localBooks = useMemo(
    () =>
      Object.values(logs)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map((l) => l.book),
    [logs]
  );

  useEffect(() => {
    if (pickerSlot === null) return;
    const clean = pickerQuery.trim();
    if (clean.length < 2) return;

    const timer = setTimeout(() => {
      searchAbortRef.current?.abort();
      const controller = new AbortController();
      searchAbortRef.current = controller;
      setIsSearchingPicker(true);

      searchBooks(clean, controller.signal)
        .then((res) => {
          if (!controller.signal.aborted) {
            cacheBooks(res);
            setPickerResults(res);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) setPickerResults([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setIsSearchingPicker(false);
        });
    }, 400);

    return () => {
      clearTimeout(timer);
      searchAbortRef.current?.abort();
    };
  }, [pickerQuery, pickerSlot]);

  const handleGoBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/profile');
  };

  const handleSaveProfile = async () => {
    setIsSaving(true);
    setSaveFeedback(null);

    const combinedName = [givenName.trim(), familyName.trim()].filter(Boolean).join(' ');

    updateProfileSettings({
      username: userId && profile?.username ? profile.username : username.trim().toLowerCase(),
      givenName: givenName.trim(),
      familyName: familyName.trim(),
      email: userId && session?.user.email ? session.user.email : email.trim(),
      location: location.trim(),
      website: website.trim(),
      bio: bio.trim(),
      showWantOnProfile,
    });

    if (userId) {
      try {
        await saveProfile({
          display_name: combinedName || profile?.display_name || 'Okuyucu',
          bio: bio.trim(),
        });
      } catch {
        // Local settings are already saved
      }
    }

    setIsSaving(false);
    setSaveFeedback('Değişiklikler kaydedildi.');
  };

  const openPicker = (slotIndex: number) => {
    setPickerQuery('');
    setPickerResults([]);
    setIsSearchingPicker(false);
    setPickerSlot(slotIndex);
  };

  const handleUpdatePassword = async () => {
    setPasswordStatus(null);
    if (!supabase || !userId) return;
    if (newPassword.length < 6) {
      setPasswordStatus({ ok: false, msg: 'Şifre en az 6 karakter olmalı.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ ok: false, msg: 'Şifreler eşleşmiyor.' });
      return;
    }
    setIsUpdatingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        setPasswordStatus({ ok: false, msg: error.message });
      } else {
        setNewPassword('');
        setConfirmPassword('');
        setPasswordStatus({ ok: true, msg: 'Şifren güncellendi.' });
      }
    } catch {
      setPasswordStatus({ ok: false, msg: 'Şifre güncellenemedi.' });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  const handleDeleteAccount = () => {
    const runDelete = async () => {
      setIsDeletingAccount(true);
      try {
        await deleteMyAccount();
        await resetLibrary();
        await signOut();
        router.replace('/(tabs)');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Hesap silinemedi.';
        if (Platform.OS === 'web') {
          window.alert(msg);
        } else {
          Alert.alert('Hata', msg);
        }
      } finally {
        setIsDeletingAccount(false);
      }
    };

    if (Platform.OS === 'web') {
      if (
        window.confirm(
          'Hesabın, profilin, tüm kitap kayıtların ve blog yazıların kalıcı olarak silinecek. Emin misin?'
        )
      ) {
        void runDelete();
      }
      return;
    }

    Alert.alert(
      'Hesabımı Kalıcı Olarak Sil',
      'Hesabın, profilin, tüm kitap kayıtların ve blog yazıların kalıcı olarak silinecek. Bu işlem geri alınamaz.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Kalıcı Olarak Sil', style: 'destructive', onPress: () => void runDelete() },
      ]
    );
  };

  const handleReset = () => {
    if (Platform.OS === 'web') {
      if (
        typeof window !== 'undefined' &&
        window.confirm('Bu cihazdaki tüm okuma kayıtların, puanların ve incelemelerin silinecek. Emin misin?')
      ) {
        void resetLibrary();
      }
      return;
    }

    Alert.alert(
      'Kitaplığı Sıfırla',
      'Bu cihazdaki tüm okuma kayıtların, puanların ve incelemelerin silinecek. Emin misin?',
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Sıfırla', style: 'destructive', onPress: () => void resetLibrary() },
      ]
    );
  };

  const pageWidth = Math.min(width, PAGE_MAX_WIDTH) - 32;
  const favColWidth = isWide ? 340 : pageWidth;
  const slotWidth = Math.max(64, Math.floor((favColWidth - 10 * 3) / 4));
  const slotHeight = Math.round(slotWidth * 1.48);

  const displayedPickerBooks = pickerQuery.trim().length >= 2 ? pickerResults : localBooks;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          {/* Top header */}
          <View style={styles.headerRow}>
            <Text style={[styles.pageTitle, { color: colors.text, fontFamily: Fonts?.display }]}>
              Hesap Ayarları
            </Text>
            <Pressable
              onPress={handleGoBack}
              style={[
                styles.backProfileBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <Ionicons name="arrow-back" size={14} color={colors.textSecondary} />
              <Text style={[styles.backProfileText, { color: colors.text }]}>Profile Dön</Text>
            </Pressable>
          </View>

          {/* Letterboxd-style settings tabs */}
          <View style={[styles.tabsBar, { borderBottomColor: colors.border }]}>
            {SETTINGS_TABS.map((item) => {
              const active = tab === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setTab(item.id)}
                  style={[
                    styles.tabBtn,
                    active && { borderBottomColor: colors.accent, borderBottomWidth: 2 },
                  ]}>
                  <Text
                    style={[
                      styles.tabText,
                      { color: active ? colors.text : colors.textSecondary },
                      active && styles.tabTextActive,
                    ]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {tab === 'profile' ? (
            <View style={[styles.columns, isWide && styles.columnsWide]}>
              {/* Left Form Column */}
              <View style={[styles.formCol, isWide && styles.formColWide]}>
                <SectionHeader title="Profil Bilgileri" noMargin />

                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>Kullanıcı Adı</Text>
                  <TextInput
                    value={userId && profile?.username ? `@${profile.username}` : username}
                    onChangeText={setUsername}
                    editable={!(userId && profile?.username)}
                    autoCapitalize="none"
                    autoCorrect={false}
                    placeholder="kullanici_adi"
                    placeholderTextColor={colors.textMuted}
                    style={[
                      styles.input,
                      {
                        color: userId && profile?.username ? colors.textMuted : colors.text,
                        backgroundColor:
                          userId && profile?.username ? colors.surfaceElevated : colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  />
                  {userId && profile?.username ? (
                    <Text style={[styles.hintText, { color: colors.textMuted }]}>
                      Hesap kullanıcı adı giriş yapılan profilden alınır.
                    </Text>
                  ) : null}
                </View>

                <View style={styles.twoFieldsRow}>
                  <View style={styles.halfField}>
                    <Text style={[styles.label, { color: colors.textSecondary }]}>Ad</Text>
                    <TextInput
                      value={givenName}
                      onChangeText={setGivenName}
                      placeholder="Adın"
                      placeholderTextColor={colors.textMuted}
                      style={[
                        styles.input,
                        { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
                      ]}
                    />
                  </View>
                  <View style={styles.halfField}>
                    <Text style={[styles.label, { color: colors.textSecondary }]}>Soyad</Text>
                    <TextInput
                      value={familyName}
                      onChangeText={setFamilyName}
                      placeholder="Soyadın"
                      placeholderTextColor={colors.textMuted}
                      style={[
                        styles.input,
                        { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
                      ]}
                    />
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>E-posta Adresi</Text>
                  <TextInput
                    value={userId && session?.user.email ? session.user.email : email}
                    onChangeText={setEmail}
                    editable={!(userId && session?.user.email)}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    placeholder="ornek@eposta.com"
                    placeholderTextColor={colors.textMuted}
                    style={[
                      styles.input,
                      {
                        color: userId && session?.user.email ? colors.textMuted : colors.text,
                        backgroundColor:
                          userId && session?.user.email ? colors.surfaceElevated : colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  />
                </View>

                <View style={styles.twoFieldsRow}>
                  <View style={styles.halfField}>
                    <Text style={[styles.label, { color: colors.textSecondary }]}>Konum</Text>
                    <TextInput
                      value={location}
                      onChangeText={setLocation}
                      placeholder="İstanbul"
                      placeholderTextColor={colors.textMuted}
                      style={[
                        styles.input,
                        { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
                      ]}
                    />
                  </View>
                  <View style={styles.halfField}>
                    <Text style={[styles.label, { color: colors.textSecondary }]}>Web Sitesi</Text>
                    <TextInput
                      value={website}
                      onChangeText={setWebsite}
                      autoCapitalize="none"
                      autoCorrect={false}
                      placeholder="https://..."
                      placeholderTextColor={colors.textMuted}
                      style={[
                        styles.input,
                        { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
                      ]}
                    />
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>Biyografi</Text>
                  <TextInput
                    value={bio}
                    onChangeText={setBio}
                    placeholder="Ne tür kitaplar okumaktan hoşlanırsın?"
                    placeholderTextColor={colors.textMuted}
                    multiline
                    textAlignVertical="top"
                    style={[
                      styles.input,
                      styles.bioInput,
                      { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  />
                </View>

                <Pressable
                  onPress={() => setShowWantOnProfile((v) => !v)}
                  style={styles.checkboxRow}>
                  <Ionicons
                    name={showWantOnProfile ? 'checkbox' : 'square-outline'}
                    size={20}
                    color={showWantOnProfile ? colors.accent : colors.textMuted}
                  />
                  <Text style={[styles.checkboxLabel, { color: colors.text }]}>
                    Profilimde Okuyacağım Listesini Göster
                  </Text>
                </Pressable>

                <View style={styles.saveBar}>
                  <Pressable
                    onPress={() => void handleSaveProfile()}
                    disabled={isSaving}
                    style={[styles.savePrimaryBtn, { backgroundColor: colors.accent }]}>
                    <Text style={[styles.savePrimaryText, { color: colors.onAccent }]}>
                      {isSaving ? 'Kaydediliyor…' : 'Değişiklikleri Kaydet'}
                    </Text>
                  </Pressable>
                  {saveFeedback ? (
                    <Text style={[styles.saveSuccess, { color: colors.want }]}>{saveFeedback}</Text>
                  ) : null}
                </View>
              </View>

              {/* Right Favorite Books 4-slot Column */}
              <View style={[styles.favCol, isWide && styles.favColWide]}>
                <SectionHeader title="Favori Kitaplar" noMargin />
                <Text style={[styles.favSubtitle, { color: colors.textSecondary }]}>
                  Profilinde öne çıkacak en fazla 4 favori kitabını seç.
                </Text>

                <View style={styles.slotsRow}>
                  {[0, 1, 2, 3].map((slotIdx) => {
                    const bookId = profileSettings.favoriteBookIds[slotIdx];
                    const slotBook = bookId ? logs[bookId]?.book : undefined;

                    if (slotBook) {
                      return (
                        <View key={slotIdx} style={{ width: slotWidth }}>
                          <Pressable
                            onPress={() => openPicker(slotIdx)}
                            style={({ pressed }) => [pressed && { opacity: 0.8 }]}>
                            <BookCover
                              uri={slotBook.coverUrl}
                              title={formatBookTitle(slotBook.title, slotBook.language)}
                              author={slotBook.authors[0]}
                              width={slotWidth}
                              height={slotHeight}
                              borderRadius={5}
                            />
                          </Pressable>
                          <Pressable
                            onPress={() => setFavoriteSlot(slotIdx, null)}
                            hitSlop={6}
                            accessibilityLabel="Favoriden kaldır"
                            style={[
                              styles.removeSlotBtn,
                              { backgroundColor: colors.accent, borderColor: colors.surface },
                            ]}>
                            <Ionicons name="close" size={12} color={colors.onAccent} />
                          </Pressable>
                        </View>
                      );
                    }

                    return (
                      <Pressable
                        key={slotIdx}
                        onPress={() => openPicker(slotIdx)}
                        style={({ pressed }) => [
                          styles.emptySlot,
                          {
                            width: slotWidth,
                            height: slotHeight,
                            backgroundColor: colors.surfaceElevated,
                            borderColor: colors.border,
                          },
                          pressed && { opacity: 0.75 },
                        ]}>
                        <Ionicons name="add" size={24} color={colors.textMuted} />
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>
          ) : tab === 'avatar' ? (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Profil Avatarı</Text>
              <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
                Profilin için kedi koleksiyonundan bir avatar seç veya baş harf rengi belirle.
              </Text>

              <View style={styles.avatarPreviewWrap}>
                <Avatar
                  name={displayName}
                  size={116}
                  uri={profileSettings.avatarUri}
                  bgColor={profileSettings.avatarColor}
                />
              </View>

              <View style={styles.catGrid}>
                {CAT_AVATARS.map((item) => {
                  const active = profileSettings.avatarUri === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => updateProfileSettings({ avatarUri: item.id })}
                      style={({ pressed }) => [
                        styles.catCell,
                        {
                          backgroundColor: colors.background,
                          borderColor: active ? colors.accent : colors.border,
                          borderWidth: active ? 2 : 1,
                        },
                        pressed && { opacity: 0.8 },
                      ]}>
                      <Image source={item.source} style={styles.catCellImg} contentFit="contain" />
                    </Pressable>
                  );
                })}
              </View>

              {profileSettings.avatarUri ? (
                <View style={styles.avatarBtnsRow}>
                  <Pressable
                    onPress={() => updateProfileSettings({ avatarUri: undefined })}
                    style={[
                      styles.secondaryBtn,
                      { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                    ]}>
                    <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
                      Baş Harf Avatarına Dön
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              <View style={styles.swatchesSection}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Avatar Rengi</Text>
                <View style={styles.swatchesRow}>
                  {AVATAR_SWATCHES.map((hex) => {
                    const selected =
                      (profileSettings.avatarColor ?? colors.accent).toLowerCase() ===
                      hex.toLowerCase();
                    return (
                      <Pressable
                        key={hex}
                        onPress={() =>
                          updateProfileSettings({ avatarColor: hex, avatarUri: undefined })
                        }
                        style={[
                          styles.swatch,
                          { backgroundColor: hex, borderColor: selected ? colors.text : colors.border },
                          selected && styles.swatchSelected,
                        ]}>
                        {selected ? <Ionicons name="checkmark" size={18} color="#FAF6EE" /> : null}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.accountTabWrap}>
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>Hesap Durumu</Text>
                {userId ? (
                  <View style={styles.accountStatusBox}>
                    <Text style={[styles.cardDesc, { color: colors.text }]}>
                      Giriş Yapıldı:{' '}
                      <Text style={{ fontWeight: '800' }}>
                        @{profile?.username || username || 'okuyucu'}
                      </Text>
                      {session?.user.email ? ` (${session.user.email})` : ''}
                    </Text>
                    <Pressable
                      onPress={() => {
                        void signOut();
                        handleGoBack();
                      }}
                      style={[
                        styles.secondaryBtn,
                        styles.selfStartBtn,
                        { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                      ]}>
                      <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Çıkış Yap</Text>
                    </Pressable>
                  </View>
                ) : (
                  <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
                    Şu an yerel profil modunu kullanıyorsun. Profil ayarların ve kitaplığın bu cihazda güvenle saklanır.
                  </Text>
                )}
              </View>

              {supabase && userId ? (
                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>Şifre Değiştir</Text>
                  <TextInput
                    value={newPassword}
                    onChangeText={setNewPassword}
                    placeholder="Yeni şifre (en az 6 karakter)"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry
                    style={[
                      styles.input,
                      { color: colors.text, backgroundColor: colors.background, borderColor: colors.border },
                    ]}
                  />
                  <TextInput
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Yeni şifre (tekrar)"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry
                    style={[
                      styles.input,
                      { color: colors.text, backgroundColor: colors.background, borderColor: colors.border },
                    ]}
                  />
                  {passwordStatus ? (
                    <Text
                      style={[
                        styles.hintText,
                        { color: passwordStatus.ok ? colors.want : colors.danger },
                      ]}>
                      {passwordStatus.msg}
                    </Text>
                  ) : null}
                  <Pressable
                    onPress={() => void handleUpdatePassword()}
                    disabled={isUpdatingPassword}
                    style={[styles.savePrimaryBtn, styles.selfStartBtn, { backgroundColor: colors.accent }]}>
                    <Text style={[styles.savePrimaryText, { color: colors.onAccent }]}>
                      {isUpdatingPassword ? 'Güncelleniyor…' : 'Şifreyi Güncelle'}
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>Gizlilik ve Yasal</Text>
                <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
                  Verilerinin nasıl saklandığını ve haklarını Gizlilik Politikası sayfasında inceleyebilirsin.
                </Text>
                <Pressable
                  onPress={() => router.push('/privacy')}
                  style={[
                    styles.secondaryBtn,
                    styles.selfStartBtn,
                    { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  ]}>
                  <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
                    Gizlilik Politikasını Görüntüle
                  </Text>
                </Pressable>
              </View>

              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>Veri Yönetimi</Text>
                <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
                  {stats.totalRead} Okudum · {stats.totalWantToRead} Okuyacağım · {stats.totalReviews}{' '}
                  İnceleme
                </Text>
                <Pressable
                  onPress={handleReset}
                  style={[styles.dangerBtn, styles.selfStartBtn, { borderColor: colors.danger }]}>
                  <Ionicons name="trash-outline" size={16} color={colors.danger} />
                  <Text style={[styles.dangerBtnText, { color: colors.danger }]}>
                    Tüm Yerel Verileri Sıfırla
                  </Text>
                </Pressable>
                {supabase && userId ? (
                  <Pressable
                    onPress={handleDeleteAccount}
                    disabled={isDeletingAccount}
                    style={[
                      styles.dangerBtn,
                      styles.selfStartBtn,
                      { borderColor: colors.danger, opacity: isDeletingAccount ? 0.6 : 1 },
                    ]}>
                    <Ionicons name="person-remove-outline" size={16} color={colors.danger} />
                    <Text style={[styles.dangerBtnText, { color: colors.danger }]}>
                      {isDeletingAccount ? 'Hesap Siliniyor…' : 'Hesabımı Kalıcı Olarak Sil'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Favorite Book Picker Modal */}
      <Modal
        visible={pickerSlot !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setPickerSlot(null)}>
        <KeyboardAvoidingView
          style={styles.modalWrap}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={styles.modalBackdrop} onPress={() => setPickerSlot(null)} />
          <View
            style={[
              styles.sheet,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={styles.sheetHead}>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>Favori Kitap Seç</Text>
              <Pressable onPress={() => setPickerSlot(null)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>

            <TextInput
              value={pickerQuery}
              onChangeText={setPickerQuery}
              placeholder="Kitap adı veya yazar ara…"
              placeholderTextColor={colors.textMuted}
              autoFocus
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.background, borderColor: colors.border },
              ]}
            />

            <ScrollView style={styles.pickerList} keyboardShouldPersistTaps="handled">
              {isSearchingPicker ? (
                <ActivityIndicator size="small" color={colors.accent} style={styles.pickerLoader} />
              ) : displayedPickerBooks.length === 0 ? (
                <Text style={[styles.emptyPicker, { color: colors.textMuted }]}>
                  {pickerQuery.trim().length >= 2
                    ? 'Kitap bulunamadı.'
                    : 'Kitaplığında kitap yok; aramak için en az 2 harf yaz.'}
                </Text>
              ) : (
                displayedPickerBooks.map((b) => (
                  <Pressable
                    key={b.id}
                    onPress={() => {
                      if (pickerSlot !== null) setFavoriteSlot(pickerSlot, b);
                      setPickerSlot(null);
                    }}
                    style={[styles.pickerRow, { borderBottomColor: colors.border }]}>
                    <BookCover
                      uri={b.coverUrl}
                      title={formatBookTitle(b.title, b.language)}
                      author={b.authors[0]}
                      width={42}
                      height={62}
                      borderRadius={4}
                    />
                    <View style={styles.pickerRowInfo}>
                      <Text numberOfLines={2} style={[styles.pickerBookTitle, { color: colors.text }]}>
                        {formatBookTitle(b.title, b.language)}
                      </Text>
                      <Text numberOfLines={1} style={[styles.pickerBookAuthor, { color: colors.textMuted }]}>
                        {b.authors.join(', ')}
                        {b.publishYear ? ` · ${b.publishYear}` : ''}
                      </Text>
                    </View>
                    <Ionicons name="add-circle-outline" size={22} color={colors.accent} />
                  </Pressable>
                ))
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: {
    width: '100%',
    maxWidth: PAGE_MAX_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 48,
  },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  pageTitle: { fontSize: 24, fontWeight: '800', letterSpacing: -0.3 },
  backProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 0,
    borderWidth: 1,
  },
  backProfileText: { fontSize: 12.5, fontWeight: '700' },

  tabsBar: {
    flexDirection: 'row',
    gap: 20,
    borderBottomWidth: 1,
    marginBottom: 22,
  },
  tabBtn: {
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabText: { fontSize: 13.5, fontWeight: '600' },
  tabTextActive: { fontWeight: '800' },

  columns: { gap: 28 },
  columnsWide: { flexDirection: 'row', alignItems: 'flex-start', gap: 32 },
  formCol: { width: '100%', gap: 14 },
  formColWide: { flex: 1, minWidth: 0 },
  favCol: { width: '100%', gap: 10 },
  favColWide: { width: 340 },

  fieldGroup: { gap: 6 },
  twoFieldsRow: { flexDirection: 'row', gap: 12 },
  halfField: { flex: 1, gap: 6 },
  label: { fontSize: 12, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 0,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  bioInput: { minHeight: 96 },
  hintText: { fontSize: 12, fontWeight: '500' },

  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  checkboxLabel: { fontSize: 13.5, fontWeight: '600' },

  saveBar: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  savePrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 0,
  },
  savePrimaryText: { fontSize: 13.5, fontWeight: '800' },
  saveSuccess: { fontSize: 13, fontWeight: '700' },

  favSubtitle: { fontSize: 12.5, lineHeight: 18, marginTop: -4 },
  slotsRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  emptySlot: {
    borderRadius: 0,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeSlotBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 0,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  card: {
    borderWidth: 1,
    borderRadius: 0,
    padding: 18,
    gap: 12,
  },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  cardDesc: { fontSize: 13.5, lineHeight: 20 },
  avatarPreviewWrap: { alignItems: 'center', paddingVertical: 10 },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
  },
  catCell: {
    width: 88,
    height: 88,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catCellImg: {
    width: 70,
    height: 70,
  },
  avatarBtnsRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, flexWrap: 'wrap' },
  secondaryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 0,
    borderWidth: 1,
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '700' },
  selfStartBtn: { alignSelf: 'flex-start' },
  swatchesSection: { gap: 8, marginTop: 8 },
  swatchesRow: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  swatch: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchSelected: { transform: [{ scale: 1.08 }] },

  accountTabWrap: { gap: 16 },
  accountStatusBox: { gap: 10 },
  dangerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 0,
    borderWidth: 1,
  },
  dangerBtnText: { fontSize: 13, fontWeight: '700' },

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
    gap: 12,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderWidth: 1,
    borderBottomWidth: 0,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    maxHeight: '82%',
  },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { fontSize: 15, fontWeight: '800' },
  pickerList: { maxHeight: 360 },
  pickerLoader: { marginVertical: 20 },
  emptyPicker: { fontSize: 13, fontStyle: 'italic', paddingVertical: 12 },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerRowInfo: { flex: 1, gap: 2 },
  pickerBookTitle: { fontSize: 14, fontWeight: '700' },
  pickerBookAuthor: { fontSize: 12 },
});
