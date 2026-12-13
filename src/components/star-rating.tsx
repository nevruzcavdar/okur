import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';

interface StarRatingProps {
  rating?: number;
  onChange?: (rating: number) => void;
  size?: number;
  readonly?: boolean;
  /** Letterboxd-style half-star steps (0.5). */
  allowHalf?: boolean;
}

export function StarRating({
  rating = 0,
  onChange,
  size = 28,
  readonly = false,
  allowHalf = false,
}: StarRatingProps) {
  const colors = useOkuboxdTheme();

  const handlePress = (value: number) => {
    if (readonly || !onChange) return;
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync();
    }
    onChange(value);
  };

  return (
    <View style={styles.row}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = rating >= star;
        const half = !filled && rating >= star - 0.5 && rating > 0;
        const name = filled ? 'star' : half ? 'star-half' : 'star-outline';
        const tint = filled || half ? colors.star : colors.textMuted;
        return (
          <View key={star} style={styles.starBox}>
            <Ionicons name={name} size={size} color={tint} />
            {!readonly ? (
              <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
                <View style={styles.touchRow}>
                  {allowHalf ? (
                    <Pressable
                      accessibilityLabel={`${star - 0.5} yıldız`}
                      style={styles.touchHalf}
                      onPress={() => handlePress(star - 0.5)}
                    />
                  ) : null}
                  <Pressable
                    accessibilityLabel={`${star} yıldız`}
                    style={styles.touchHalf}
                    onPress={() => handlePress(star)}
                  />
                </View>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  starBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  touchRow: {
    flex: 1,
    flexDirection: 'row',
  },
  touchHalf: {
    flex: 1,
  },
});
