import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ProUpgradeModal } from '@/components/pro-upgrade-modal';
import { useLibrary } from '@/context/library-context';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';

const AD_CAT_ART = require('../../assets/images/ad-library-cat.jpg');
const BOOK_CLUBS_STORAGE_KEY = '@okuboxd/book_clubs_v1';

interface BookClubItem {
  id: string;
  name: string;
  currentBook: string;
  author: string;
  schedule: string;
  members: number;
  tag: string;
}

const BOOK_CLUBS: BookClubItem[] = [
  {
    id: 'club_gece',
    name: 'Gece Yarısı Okurları',
    currentBook: 'Saatleri Ayarlama Enstitüsü',
    author: 'Ahmet Hamdi Tanpınar',
    schedule: 'Cuma 21:00',
    members: 148,
    tag: 'Ayın Seçkisi',
  },
  {
    id: 'club_bilimkurgu',
    name: 'Yörünge Bilim Kurgu',
    currentBook: 'Dune',
    author: 'Frank Herbert',
    schedule: 'Pazar 20:30',
    members: 96,
    tag: 'Haftalık',
  },
  {
    id: 'club_turk',
    name: 'Türk Edebiyatı Masası',
    currentBook: 'Kürk Mantolu Madonna',
    author: 'Sabahattin Ali',
    schedule: 'Çarşamba 21:30',
    members: 124,
    tag: 'Klasikler',
  },
];

interface RightHomeSidebarProps {
  maxHeight?: number;
}

/**
 * Right-hand editorial rail on wide desktop screens, cleanly split into two halves:
 * - Top half: Kitap Kulübü (interactive reading clubs with persistent join state)
 * - Bottom half: Full-bleed illustrated Letterboxd-style Okumeow Pro card
 */
export function RightHomeSidebar({ maxHeight }: RightHomeSidebarProps) {
  const colors = useOkuboxdTheme();
  const router = useRouter();
  const { isPro } = useLibrary();
  const [joinedIds, setJoinedIds] = useState<string[]>(['club_gece']);
  const [proModalOpen, setProModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(BOOK_CLUBS_STORAGE_KEY).then((raw) => {
      if (!active || !raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setJoinedIds(parsed as string[]);
      } catch {
        // ignore
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleJoin = (clubId: string) => {
    setJoinedIds((prev) => {
      const next = prev.includes(clubId)
        ? prev.filter((id) => id !== clubId)
        : [...prev, clubId];
      void AsyncStorage.setItem(BOOK_CLUBS_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  return (
    <View style={[styles.wrap, maxHeight ? { maxHeight } : undefined]}>
      {/* TOP HALF — Kitap Kulübü */}
      <View style={styles.halfSection}>
        <View style={[styles.sectionHead, { borderBottomColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Kitap Kulübü</Text>
          <Text style={[styles.sectionMeta, { color: colors.textMuted }]}>
            {joinedIds.length} üye
          </Text>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.clubList}>
          {BOOK_CLUBS.map((club, idx) => {
            const joined = joinedIds.includes(club.id);
            const memberCount = club.members + (joined ? 1 : 0);
            return (
              <View
                key={club.id}
                style={[
                  styles.clubItem,
                  idx < BOOK_CLUBS.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: colors.border,
                  },
                ]}>
                <View style={styles.clubTopRow}>
                  <Text style={[styles.clubName, { color: colors.text }]} numberOfLines={1}>
                    {club.name}
                  </Text>
                  <Text style={[styles.clubTag, { color: colors.accent }]}>{club.tag}</Text>
                </View>

                <Pressable
                  onPress={() => router.push('/(tabs)/search')}
                  style={({ pressed }) => [styles.clubBookRow, pressed && { opacity: 0.7 }]}>
                  <Ionicons name="book-outline" size={12} color={colors.textMuted} />
                  <Text
                    style={[styles.clubBookText, { color: colors.textSecondary }]}
                    numberOfLines={1}>
                    {club.currentBook}
                  </Text>
                </Pressable>

                <View style={styles.clubFooter}>
                  <Text style={[styles.clubSchedule, { color: colors.textMuted }]}>
                    {club.schedule} · {memberCount} okur
                  </Text>
                  <Pressable
                    onPress={() => toggleJoin(club.id)}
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
              </View>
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

          {/* Top & bottom dark scrims keep text crisp while keeping the candlelit cat visible */}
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
            {/* Top-left stacked editorial headline */}
            <View style={styles.adTopBlock}>
              <Text style={styles.adHeadline}>
                {isPro ? 'OKUMEOW PRO\nAKTİF ✦' : 'YÜKSELTMEYE\nHAZIR MISIN?'}
              </Text>
            </View>

            {/* Bottom bar: feature copy on left + GET PRO pill on right */}
            <View style={styles.adBottomRow}>
              <Text style={styles.adCopy} numberOfLines={3}>
                {isPro
                  ? 'Okuma blogu, gelişmiş istatistikler ve tüm Pro ayrıcalıkların açık.'
                  : 'Blog yazma, profil istatistikleri ve reklamsız okuma deneyimi.'}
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
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  sectionMeta: {
    fontSize: 11,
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
    fontSize: 12.5,
    fontWeight: '800',
    flex: 1,
  },
  clubTag: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  clubBookRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  clubBookText: {
    fontSize: 12,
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
    fontSize: 11,
  },
  joinLink: {
    fontSize: 11.5,
    fontWeight: '800',
  },

  adCard: {
    flex: 1,
    borderRadius: 8,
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
    fontSize: 10.5,
    lineHeight: 14,
    fontWeight: '500',
  },
  adProRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  adGetText: {
    color: '#F7F3EA',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  adProBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 3,
  },
  adProBadgeText: {
    color: '#1C1410',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});
