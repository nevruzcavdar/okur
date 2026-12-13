import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';

function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface BookBackdropProps {
  coverUrl?: string;
  height?: number;
}

/**
 * Soft, artistic backdrop: the cover is enlarged and heavily blurred so only its
 * dominant colours remain, then faded into the app background.
 */
export function BookBackdrop({ coverUrl, height = 280 }: BookBackdropProps) {
  const colors = useOkuboxdTheme();

  // Web: CSS filter (also boosts saturation). Native: expo-image blurRadius.
  const webFilter = Platform.OS === 'web' ? ({ filter: 'blur(48px) saturate(1.5)' } as object) : null;

  return (
    <View style={[styles.wrap, { height, backgroundColor: colors.surfaceElevated }]}>
      {coverUrl ? (
        <Image
          source={{ uri: coverUrl }}
          style={[styles.art, webFilter]}
          contentFit="cover"
          blurRadius={Platform.OS === 'web' ? undefined : 90}
          transition={250}
        />
      ) : (
        <>
          <View style={[styles.blob, styles.blobA, { backgroundColor: colors.accent }]} />
          <View style={[styles.blob, styles.blobB, { backgroundColor: colors.want }]} />
        </>
      )}
      {/* Nostalgic cream wash keeps dark vintage ink readable on any cover colour */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, opacity: 0.42 }]} />
      <LinearGradient
        colors={[withAlpha(colors.background, 0.05), withAlpha(colors.background, 0.78), colors.background]}
        locations={[0, 0.52, 1]}
        style={[styles.fade, { height: height * 0.78 }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', overflow: 'hidden' },
  art: {
    position: 'absolute',
    top: -80,
    left: -80,
    right: -80,
    bottom: -80,
    transform: [{ scale: 1.6 }],
  },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  blob: { position: 'absolute', width: 260, height: 260, borderRadius: 130, opacity: 0.55 },
  blobA: { top: -60, left: -40 },
  blobB: { top: 20, right: -50 },
});
