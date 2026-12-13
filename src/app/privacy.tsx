import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PAGE_MAX_WIDTH } from '@/constants/okuboxd-theme';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';

const SECTIONS = [
  {
    title: '1. Toplanan Veriler',
    body: 'Okumeow, hesap oluşturduğunda yalnızca e-posta adresini, kullanıcı adını, görünen adını, isteğe bağlı profil biyografini/avatarını ve uygulamaya kendi isteğinle eklediğin kitap kayıtlarını, puanları, alıntıları, incelemeleri ve blog yazılarını saklar.',
  },
  {
    title: '2. Verilerin Kullanım Amacı',
    body: 'Verilerin yalnızca okuma günlüğünü cihazların arasında senkronize etmek, arkadaşlarınla okuma aktivitelerini paylaşmak ve kitap keşif deneyimini sunmak için kullanılır. Kişisel verilerin üçüncü taraflara satılmaz.',
  },
  {
    title: '3. Fotoğraf Arşivi İzni',
    body: 'Galeri/Fotoğraflar izni yalnızca profil fotoğrafı seçtiğinde kullanılır; yalnızca seçtiğin görsel profilin için kaydedilir.',
  },
  {
    title: '4. Yapay Zeka Asistanı (Whimsi)',
    body: 'Whimsi sohbetine kendi isteğinle yazdığın mesajlar, yalnızca o anki kitap önerisi ve sohbet yanıtını üretmek amacıyla işlenir.',
  },
  {
    title: '5. Hesap ve Veri Silme Hakkı',
    body: 'Dilediğin zaman Ayarlar ekranındaki "Hesabımı Kalıcı Olarak Sil" seçeneğini kullanarak hesabını, profil bilgilerini, tüm kitap kayıtlarını ve blog yazılarını kalıcı olarak silebilirsin.',
  },
  {
    title: '6. İletişim',
    body: 'Gizlilik politikamızla ilgili her türlü soru ve talep için uygulama ayarları üzerinden veya geliştirici destek kanallarından bize ulaşabilirsin.',
  },
];

export default function PrivacyPolicyScreen() {
  const colors = useOkuboxdTheme();
  const router = useRouter();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
            hitSlop={8}
            style={styles.backRow}>
            <Ionicons name="arrow-back" size={18} color={colors.accent} />
            <Text style={[styles.backText, { color: colors.accent }]}>Geri Dön</Text>
          </Pressable>

          <Text style={[styles.title, { color: colors.text }]}>Gizlilik Politikası</Text>
          <Text style={[styles.updated, { color: colors.textMuted }]}>
            Okumeow · Son güncelleme: Aralık 2026
          </Text>

          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            {SECTIONS.map((s, idx) => (
              <View
                key={s.title}
                style={[
                  styles.section,
                  idx < SECTIONS.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: colors.border,
                  },
                ]}>
                <Text style={[styles.secTitle, { color: colors.text }]}>{s.title}</Text>
                <Text style={[styles.secBody, { color: colors.textSecondary }]}>{s.body}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingBottom: 48 },
  inner: {
    width: '100%',
    maxWidth: PAGE_MAX_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 20,
    gap: 12,
  },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  backText: { fontSize: 13.5, fontWeight: '700' },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.4, marginTop: 4 },
  updated: { fontSize: 12.5, marginBottom: 4 },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 18,
  },
  section: {
    paddingVertical: 16,
    gap: 6,
  },
  secTitle: { fontSize: 15, fontWeight: '800' },
  secBody: { fontSize: 13.5, lineHeight: 21 },
});
