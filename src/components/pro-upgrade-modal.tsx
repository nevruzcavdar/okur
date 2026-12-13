import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useLibrary } from '@/context/library-context';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';

const AD_CAT_ART = require('../../assets/images/ad-library-cat.jpg');

interface ProUpgradeModalProps {
  visible: boolean;
  onClose: () => void;
  onUpgraded?: () => void;
}

const PRO_PERKS = [
  {
    icon: 'create-outline' as const,
    title: 'Sınırsız Blog Yazısı Yayınlama',
    desc: 'Okuduğun kitaplar üzerine uzun inceleme, deneme ve spoiler korumalı yazılar paylaş.',
  },
  {
    icon: 'stats-chart-outline' as const,
    title: 'Gelişmiş Okuma İstatistikleri',
    desc: 'Yıllık okuma temposu, tür dağılımı ve favori yayınevi analizleri.',
  },
  {
    icon: 'sparkles-outline' as const,
    title: 'Reklamsız ve Öncelikli Deneyim',
    desc: 'Sade, dikkat dağıtmayan okuma ortamı ve profilinde özel Pro rozeti.',
  },
];

export function ProUpgradeModal({ visible, onClose, onUpgraded }: ProUpgradeModalProps) {
  const colors = useOkuboxdTheme();
  const { isPro, setProStatus } = useLibrary();
  const [plan, setPlan] = useState<'yearly' | 'monthly'>('yearly');

  const handleActivate = () => {
    setProStatus(true);
    onClose();
    onUpgraded?.();
  };

  const handleCancelPro = () => {
    setProStatus(false);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.backdropWrap}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          {/* Illustrated Banner */}
          <View style={styles.banner}>
            <Image source={AD_CAT_ART} style={StyleSheet.absoluteFill} contentFit="cover" />
            <LinearGradient
              colors={['rgba(18, 12, 10, 0.35)', 'rgba(18, 12, 10, 0.88)']}
              style={StyleSheet.absoluteFill}
            />
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityLabel="Kapat"
              style={styles.closeBtn}>
              <Ionicons name="close" size={18} color="#F7F3EA" />
            </Pressable>
            <View style={styles.bannerContent}>
              <View style={[styles.proPill, { backgroundColor: colors.star }]}>
                <Text style={styles.proPillText}>OKUMEOW PRO</Text>
              </View>
              <Text style={styles.bannerTitle}>
                {isPro ? 'Okumeow Pro Üyeliğin Aktif ✦' : 'Okuma Blogunu Özgürce Yaz'}
              </Text>
              <Text style={styles.bannerSub}>
                Kitap loglamak ve alıntı eklemek her zaman ücretsizdir. Blog yazıları Pro üyelere
                özeldir.
              </Text>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}>
            {/* Free reminder note */}
            <View
              style={[
                styles.freeNote,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}>
              <Ionicons name="checkmark-circle" size={16} color={colors.want} />
              <Text style={[styles.freeNoteText, { color: colors.textSecondary }]}>
                <Text style={{ fontWeight: '800', color: colors.text }}>Ücretsiz:</Text> Kitap
                loglama, puanlama, alıntı ekleme ve okuma listeleri herkese açık.
              </Text>
            </View>

            {/* Pro perks */}
            <View style={styles.perksList}>
              {PRO_PERKS.map((perk) => (
                <View key={perk.title} style={styles.perkRow}>
                  <View style={[styles.perkIcon, { backgroundColor: colors.accentSoft }]}>
                    <Ionicons name={perk.icon} size={17} color={colors.accent} />
                  </View>
                  <View style={styles.perkText}>
                    <Text style={[styles.perkTitle, { color: colors.text }]}>{perk.title}</Text>
                    <Text style={[styles.perkDesc, { color: colors.textSecondary }]}>
                      {perk.desc}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            {isPro ? (
              <View style={styles.activeFooter}>
                <Text style={[styles.activeInfo, { color: colors.want }]}>
                  ✦ Tüm Pro özellikleri ve Blog yazma yetkin şu an açık.
                </Text>
                <Pressable
                  onPress={handleCancelPro}
                  style={[styles.cancelBtn, { borderColor: colors.border }]}>
                  <Text style={[styles.cancelBtnText, { color: colors.textMuted }]}>
                    Ücretsiz Plana Dön
                  </Text>
                </Pressable>
              </View>
            ) : (
              <>
                {/* Plan selector */}
                <View style={styles.plansRow}>
                  <Pressable
                    onPress={() => setPlan('yearly')}
                    style={[
                      styles.planBox,
                      {
                        backgroundColor: colors.background,
                        borderColor: plan === 'yearly' ? colors.accent : colors.border,
                        borderWidth: plan === 'yearly' ? 2 : 1,
                      },
                    ]}>
                    <View style={styles.planTopRow}>
                      <Text style={[styles.planLabel, { color: colors.text }]}>Yıllık</Text>
                      <View style={[styles.saveBadge, { backgroundColor: colors.star }]}>
                        <Text style={styles.saveBadgeText}>%33 İndirim</Text>
                      </View>
                    </View>
                    <Text style={[styles.planPrice, { color: colors.text }]}>₺399</Text>
                    <Text style={[styles.planSub, { color: colors.textMuted }]}>
                      Aylık ₺33,25
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setPlan('monthly')}
                    style={[
                      styles.planBox,
                      {
                        backgroundColor: colors.background,
                        borderColor: plan === 'monthly' ? colors.accent : colors.border,
                        borderWidth: plan === 'monthly' ? 2 : 1,
                      },
                    ]}>
                    <Text style={[styles.planLabel, { color: colors.text }]}>Aylık</Text>
                    <Text style={[styles.planPrice, { color: colors.text }]}>₺49,90</Text>
                    <Text style={[styles.planSub, { color: colors.textMuted }]}>
                      İstediğin zaman iptal
                    </Text>
                  </Pressable>
                </View>

                <Pressable
                  onPress={handleActivate}
                  style={({ pressed }) => [
                    styles.upgradeBtn,
                    { backgroundColor: colors.accent },
                    pressed && { opacity: 0.85 },
                  ]}>
                  <Ionicons name="sparkles" size={16} color={colors.onAccent} />
                  <Text style={[styles.upgradeBtnText, { color: colors.onAccent }]}>
                    Okumeow Pro’ya Yükselt ({plan === 'yearly' ? '₺399/yıl' : '₺49,90/ay'})
                  </Text>
                </Pressable>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdropWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(18, 12, 10, 0.65)',
  },
  card: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '90%',
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  banner: {
    height: 168,
    position: 'relative',
    justifyContent: 'flex-end',
    padding: 18,
  },
  closeBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(18, 12, 10, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerContent: {
    gap: 5,
  },
  proPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  proPillText: {
    color: '#1C1410',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  bannerTitle: {
    color: '#F7F3EA',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.2,
  },
  bannerSub: {
    color: 'rgba(247, 243, 234, 0.88)',
    fontSize: 12.5,
    lineHeight: 17,
  },
  body: {
    padding: 18,
    gap: 14,
  },
  freeNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  freeNoteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  perksList: {
    gap: 12,
  },
  perkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
  },
  perkIcon: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  perkText: {
    flex: 1,
    gap: 2,
  },
  perkTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  perkDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  plansRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  planBox: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    gap: 3,
  },
  planTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  planLabel: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  saveBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 3,
  },
  saveBadgeText: {
    color: '#1C1410',
    fontSize: 9.5,
    fontWeight: '900',
  },
  planPrice: {
    fontSize: 19,
    fontWeight: '900',
    marginTop: 2,
  },
  planSub: {
    fontSize: 11,
  },
  upgradeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
    borderRadius: 10,
    marginTop: 2,
  },
  upgradeBtnText: {
    fontSize: 13.5,
    fontWeight: '900',
  },
  activeFooter: {
    gap: 10,
    alignItems: 'center',
    paddingTop: 4,
  },
  activeInfo: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
