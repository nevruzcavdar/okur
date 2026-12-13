import { Image } from 'expo-image';
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform } from 'react-native';

import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

interface SpiralLoaderProps {
  size?: number;
  color?: string;
}

/** Hypnotic hand-drawn spiral loading spinner matching Okumeow's whimsical punk aesthetic. */
export function SpiralLoader({ size = 48, color }: SpiralLoaderProps) {
  const colors = useOkuboxdTheme();
  const [spin] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 1400,
        easing: Easing.linear,
        useNativeDriver: USE_NATIVE_DRIVER,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View
      accessibilityRole="progressbar"
      accessibilityLabel="Yükleniyor"
      style={{ width: size, height: size, transform: [{ rotate }] }}>
      <Image
        source={require('../../assets/images/spiral-loader.png')}
        style={{ width: size, height: size }}
        contentFit="contain"
        tintColor={color ?? colors.accent}
      />
    </Animated.View>
  );
}
