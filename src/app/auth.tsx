import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Logo } from '@/components/logo';
import { useAuth, USERNAME_RULE } from '@/context/auth-context';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';

type AuthMode = 'signin' | 'signup';

export default function AuthScreen() {
  const colors = useOkuboxdTheme();
  const router = useRouter();
  const { configured, isReady, session, signIn, signUp } = useAuth();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isReady && session) {
      router.replace('/(tabs)/profile');
    }
  }, [isReady, session, router]);

  const handleSubmit = async () => {
    setErrorMsg(null);
    setInfoMsg(null);

    if (!configured) {
      setErrorMsg('Supabase anahtarları (.env) henüz tanımlı değil.');
      return;
    }

    if (!email.trim() || !password) {
      setErrorMsg('E-posta ve şifre alanlarını doldur.');
      return;
    }

    if (mode === 'signup') {
      const cleanUser = username.trim().toLowerCase();
      if (!USERNAME_RULE.test(cleanUser)) {
        setErrorMsg('Kullanıcı adı 3-20 karakter olmalı (küçük harf, rakam, alt çizgi).');
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === 'signin') {
        await signIn(email, password);
        router.replace('/(tabs)/profile');
      } else {
        const res = await signUp({
          email,
          password,
          username,
          displayName: displayName.trim() || username.trim(),
        });
        if (res.needsConfirmation) {
          setInfoMsg('Hesabın oluşturuldu! Gelen kutundaki doğrulama bağlantısına tıkla.');
          setMode('signin');
        } else {
          router.replace('/(tabs)/profile');
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'İşlem sırasında bir hata oluştu.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={styles.logoWrap}>
              <Logo size={26} />
            </View>

            <Text style={[styles.heading, { color: colors.text }]}>
              {mode === 'signin' ? 'Okumeow Hesabına Giriş Yap' : 'Yeni Okumeow Hesabı Oluştur'}
            </Text>
            <Text style={[styles.sub, { color: colors.textSecondary }]}>
              Kitaplığını, alıntılarını ve arkadaş ağını tüm cihazlarında senkronize et.
            </Text>

            {!configured ? (
              <View
                style={[
                  styles.noticeBox,
                  { backgroundColor: colors.background, borderColor: colors.star },
                ]}>
                <Ionicons name="information-circle-outline" size={18} color={colors.star} />
                <Text style={[styles.noticeText, { color: colors.textSecondary }]}>
                  `.env` dosyasına `EXPO_PUBLIC_SUPABASE_URL` ve
                  `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` eklendiğinde gerçek giriş aktif olur.
                </Text>
              </View>
            ) : null}

            {/* Mode tabs (boxless bold underline) */}
            <View style={[styles.tabsRow, { borderBottomColor: colors.border }]}>
              {(
                [
                  ['signin', 'Giriş Yap'],
                  ['signup', 'Kayıt Ol'],
                ] as const
              ).map(([id, label]) => {
                const active = mode === id;
                return (
                  <Pressable
                    key={id}
                    onPress={() => {
                      setMode(id);
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    style={[
                      styles.tabBtn,
                      active && { borderBottomWidth: 2, borderBottomColor: colors.accent },
                    ]}>
                    <Text
                      style={[
                        styles.tabText,
                        { color: active ? colors.accent : colors.textSecondary },
                      ]}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.form}>
              {mode === 'signup' ? (
                <>
                  <View style={styles.field}>
                    <Text style={[styles.label, { color: colors.textSecondary }]}>Kullanıcı Adı</Text>
                    <TextInput
                      value={username}
                      onChangeText={setUsername}
                      placeholder="ör. nevruzcavdar"
                      placeholderTextColor={colors.textMuted}
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={[
                        styles.input,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.border,
                          color: colors.text,
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={[styles.label, { color: colors.textSecondary }]}>Görünen Ad</Text>
                    <TextInput
                      value={displayName}
                      onChangeText={setDisplayName}
                      placeholder="Nevruz Çavdar"
                      placeholderTextColor={colors.textMuted}
                      style={[
                        styles.input,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.border,
                          color: colors.text,
                        },
                      ]}
                    />
                  </View>
                </>
              ) : null}

              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>E-posta</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="ornek@eposta.com"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />
              </View>

              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Şifre</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="En az 6 karakter"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />
              </View>

              {errorMsg ? (
                <Text style={[styles.errorText, { color: colors.danger }]}>{errorMsg}</Text>
              ) : null}
              {infoMsg ? (
                <Text style={[styles.infoText, { color: colors.want }]}>{infoMsg}</Text>
              ) : null}

              <Pressable
                onPress={() => void handleSubmit()}
                disabled={busy}
                style={({ pressed }) => [
                  styles.submitBtn,
                  { backgroundColor: colors.accent },
                  (pressed || busy) && { opacity: 0.8 },
                ]}>
                {busy ? (
                  <ActivityIndicator size="small" color={colors.onAccent} />
                ) : (
                  <Text style={[styles.submitText, { color: colors.onAccent }]}>
                    {mode === 'signin' ? 'Giriş Yap' : 'Kayıt Ol'}
                  </Text>
                )}
              </Pressable>

              <Pressable
                onPress={() => router.replace('/(tabs)')}
                style={styles.backBtn}
                hitSlop={8}>
                <Text style={[styles.backText, { color: colors.textMuted }]}>
                  ← Keşfet’e dön
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 14,
    borderWidth: 1,
    padding: 24,
    gap: 14,
  },
  logoWrap: {
    alignItems: 'center',
    marginBottom: 4,
  },
  heading: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  sub: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabBtn: {
    paddingVertical: 8,
  },
  tabText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  form: {
    gap: 12,
  },
  field: {
    gap: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  infoText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  submitBtn: {
    paddingVertical: 12,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitText: {
    fontSize: 14,
    fontWeight: '800',
  },
  backBtn: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  backText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
});
