import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export function BookSkeletonRail({ cardWidth = 104, count = 5 }: { cardWidth?: number; count?: number }) {
  const colors = useOkuboxdTheme();
  const [pulse] = useState(() => new Animated.Value(0.45));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.9,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const coverHeight = Math.round(cardWidth * 1.48);

  return (
    <View style={styles.rail}>
      {Array.from({ length: count }).map((_, idx) => (
        <View key={idx} style={{ width: cardWidth }}>
          <Animated.View
            style={[
              styles.cover,
              {
                width: cardWidth,
                height: coverHeight,
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
                opacity: pulse,
              },
            ]}
          />
          <Animated.View
            style={[
              styles.line,
              { width: '85%', backgroundColor: colors.surfaceElevated, opacity: pulse },
            ]}
          />
          <Animated.View
            style={[
              styles.lineSm,
              { width: '60%', backgroundColor: colors.surfaceElevated, opacity: pulse },
            ]}
          />
        </View>
      ))}
    </View>
  );
}

export function BookSkeletonList({ count = 4 }: { count?: number }) {
  const colors = useOkuboxdTheme();
  const [pulse] = useState(() => new Animated.Value(0.45));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.9,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={styles.list}>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.row,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <Animated.View
            style={[
              styles.thumb,
              { backgroundColor: colors.surfaceElevated, opacity: pulse },
            ]}
          />
          <View style={styles.rowBody}>
            <Animated.View
              style={[
                styles.line,
                { width: '72%', backgroundColor: colors.surfaceElevated, opacity: pulse },
              ]}
            />
            <Animated.View
              style={[
                styles.lineSm,
                { width: '48%', backgroundColor: colors.surfaceElevated, opacity: pulse },
              ]}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rail: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
  },
  cover: {
    borderWidth: 1,
    borderRadius: 6,
  },
  line: {
    height: 12,
    marginTop: 8,
  },
  lineSm: {
    height: 10,
    marginTop: 5,
  },
  list: {
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    gap: 12,
  },
  thumb: {
    width: 62,
    height: 92,
    borderRadius: 6,
  },
  rowBody: {
    flex: 1,
    gap: 4,
  },
});
