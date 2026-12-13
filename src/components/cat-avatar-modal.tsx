import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CAT_AVATARS } from '@/data/cat-avatars';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';

interface CatAvatarModalProps {
  visible: boolean;
  selectedUri?: string;
  onSelect: (avatarId: string) => void;
  onClear?: () => void;
  onClose: () => void;
}

export function CatAvatarModal({
  visible,
  selectedUri,
  onSelect,
  onClear,
  onClose,
}: CatAvatarModalProps) {
  const colors = useOkuboxdTheme();

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.wrap}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View>
              <Text style={[styles.title, { color: colors.text }]}>Kedi Avatarı Seç</Text>
              <Text style={[styles.sub, { color: colors.textMuted }]}>
                Profilinde görünecek kara kediyi seç.
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8} accessibilityLabel="Kapat">
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
            {CAT_AVATARS.map((item) => {
              const active = selectedUri === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    onSelect(item.id);
                    onClose();
                  }}
                  style={({ pressed }) => [
                    styles.cell,
                    {
                      backgroundColor: colors.background,
                      borderColor: active ? colors.accent : colors.border,
                      borderWidth: active ? 2 : 1,
                    },
                    pressed && { opacity: 0.8 },
                  ]}>
                  <Image source={item.source} style={styles.img} contentFit="contain" />
                </Pressable>
              );
            })}
          </ScrollView>

          {selectedUri && onClear ? (
            <View style={[styles.footer, { borderTopColor: colors.border }]}>
              <Pressable
                onPress={() => {
                  onClear();
                  onClose();
                }}
                style={[styles.clearBtn, { borderColor: colors.border }]}>
                <Text style={[styles.clearText, { color: colors.textSecondary }]}>
                  Baş Harf Avatarına Dön
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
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
    maxWidth: 500,
    maxHeight: '85%',
    borderRadius: 0,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  sub: {
    fontSize: 12.5,
    marginTop: 2,
  },
  grid: {
    padding: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
  },
  cell: {
    width: 96,
    height: 96,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 0,
  },
  img: {
    width: 78,
    height: 78,
  },
  footer: {
    padding: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  clearBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 0,
  },
  clearText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});
