import { Image, ImageSource } from 'expo-image';
import { useCallback, useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { useThemeMode } from '@/context/theme-context';
import { subscribeLogoSparkle } from '@/utils/logo-sparkle';

interface LogoProps {
  /** Base size in px; cat mark and cutout wordmark scale with it. */
  size?: number;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

interface CutoutSprite {
  key: string;
  source: ImageSource;
  /** Width-to-height ratio of the cropped letter asset. */
  aspect: number;
  heightScale: number;
  baseTilt: number;
  sparkColor: string;
}

const CUTOUT_SPRITES: CutoutSprite[] = [
  {
    key: 'O',
    source: require('../../assets/images/logo-o1.png'),
    aspect: 188 / 184,
    heightScale: 1.18,
    baseTilt: -2.5,
    sparkColor: '#D0864B',
  },
  {
    key: 'k',
    source: require('../../assets/images/logo-k.png'),
    aspect: 114 / 148,
    heightScale: 1.14,
    baseTilt: 2,
    sparkColor: '#C25648',
  },
  {
    key: 'u',
    source: require('../../assets/images/logo-u.png'),
    aspect: 136 / 146,
    heightScale: 1.06,
    baseTilt: -2,
    sparkColor: '#4B7051',
  },
  {
    key: 'm',
    source: require('../../assets/images/logo-m.png'),
    aspect: 121 / 81,
    heightScale: 0.78,
    baseTilt: 1.5,
    sparkColor: '#D0864B',
  },
  {
    key: 'e',
    source: require('../../assets/images/logo-e.png'),
    aspect: 111 / 129,
    heightScale: 1.02,
    baseTilt: -2.5,
    sparkColor: '#C25648',
  },
  {
    key: 'o2',
    source: require('../../assets/images/logo-o2.png'),
    aspect: 119 / 137,
    heightScale: 1.02,
    baseTilt: 2.5,
    sparkColor: '#D0864B',
  },
  {
    key: 'w',
    source: require('../../assets/images/logo-w.png'),
    aspect: 193 / 133,
    heightScale: 1.02,
    baseTilt: -2,
    sparkColor: '#C25648',
  },
];

const SPARK_GLYPHS = ['✦', '✧', '·', '✦', '✧', '·', '✦'] as const;

function MagicCutoutLetter({
  sprite,
  index,
  size,
  burstVal,
}: {
  sprite: CutoutSprite;
  index: number;
  size: number;
  burstVal: Animated.Value;
}) {
  const [floatVal] = useState(() => new Animated.Value(0));
  const [twinkleVal] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const startDelay = index * 240;
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatVal, {
          toValue: 1,
          duration: 1550 + (index % 3) * 190,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(floatVal, {
          toValue: 0,
          duration: 1550 + (index % 3) * 190,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );

    const twinkleLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(900 + index * 430),
        Animated.timing(twinkleVal, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(twinkleVal, {
          toValue: 0,
          duration: 520,
          easing: Easing.in(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.delay(1600 + (CUTOUT_SPRITES.length - index) * 210),
      ]),
    );

    const timer = setTimeout(() => {
      floatLoop.start();
      twinkleLoop.start();
    }, startDelay);

    return () => {
      clearTimeout(timer);
      floatLoop.stop();
      twinkleLoop.stop();
    };
  }, [floatVal, index, twinkleVal]);

  const ambientY = floatVal.interpolate({
    inputRange: [0, 1],
    outputRange: [1.2, -2.4],
  });
  const burstY = burstVal.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, -6.5, 0],
  });
  const tileRotate = floatVal.interpolate({
    inputRange: [0, 1],
    outputRange: [`${sprite.baseTilt - 2}deg`, `${sprite.baseTilt + 2}deg`],
  });
  const burstScale = burstVal.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: [1, 1.18, 1],
  });

  const combinedSparkOpacity = Animated.add(
    twinkleVal.interpolate({ inputRange: [0, 1], outputRange: [0, 0.8] }),
    burstVal.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 0] }),
  );
  const sparkScale = burstVal.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.75, 1.3, 0.75],
  });
  const sparkY = burstVal.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -5],
  });

  const imgH = Math.round(size * sprite.heightScale);
  const imgW = Math.round(imgH * sprite.aspect);

  return (
    <Animated.View
      style={[
        styles.letterWrap,
        {
          transform: [
            { translateY: Animated.add(ambientY, burstY) },
            { rotate: tileRotate },
            { scale: burstScale },
          ],
        },
      ]}>
      <Animated.Text
        pointerEvents="none"
        style={[
          styles.letterSpark,
          index % 2 === 0 ? styles.letterSparkTop : styles.letterSparkBottom,
          {
            color: sprite.sparkColor,
            opacity: combinedSparkOpacity,
            transform: [{ translateY: sparkY }, { scale: sparkScale }],
          },
        ]}>
        {SPARK_GLYPHS[index]}
      </Animated.Text>
      <Image
        source={sprite.source}
        style={{ width: imgW, height: imgH }}
        contentFit="contain"
      />
    </Animated.View>
  );
}

/**
 * Okumeow logo: static cat silhouette with an independently animated tail swish,
 * paired with authentic magazine-cutout letter sprites cropped directly from the
 * user's collage sheet, floating and sparkling on load, refresh, or interaction.
 */
export function Logo({ size = 26 }: LogoProps) {
  const { isDark } = useThemeMode();
  const catSize = Math.round(size * 1.48);
  const catTint = isDark ? '#F5EFE4' : undefined;

  // Tail-base pivot offset from center of the 512x512 arching cat sprite: (114, 148) -> (-0.2773, -0.2109)
  const pivotDx = catSize * -0.2773;
  const pivotDy = catSize * -0.2109;

  const [letterBursts] = useState(() => CUTOUT_SPRITES.map(() => new Animated.Value(0)));
  const [tailSwish] = useState(() => new Animated.Value(0));

  const playSparkle = useCallback(() => {
    letterBursts.forEach((v) => v.setValue(0));
    tailSwish.setValue(0);

    const waveAnimations = letterBursts.map((val, idx) =>
      Animated.sequence([
        Animated.delay(idx * 55),
        Animated.timing(val, {
          toValue: 1,
          duration: 560,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );

    Animated.parallel([
      ...waveAnimations,
      Animated.sequence([
        Animated.timing(tailSwish, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(tailSwish, {
          toValue: -0.75,
          duration: 280,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(tailSwish, {
          toValue: 0.35,
          duration: 220,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(tailSwish, {
          toValue: 0,
          duration: 200,
          easing: Easing.out(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    ]).start();
  }, [letterBursts, tailSwish]);

  useEffect(() => {
    const timer = setTimeout(() => playSparkle(), 180);
    const unsub = subscribeLogoSparkle(playSparkle);
    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, [playSparkle]);

  const tailRotate = tailSwish.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-6deg', '0deg', '7deg'],
  });

  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel="Okumeow">
      <View style={[styles.catWrap, { width: catSize, height: catSize }]}>
        <Image
          source={require('../../assets/images/cat-body.png')}
          style={{ width: catSize, height: catSize }}
          contentFit="contain"
          tintColor={catTint}
        />
        <Animated.View
          pointerEvents="none"
          style={[
            styles.tailLayer,
            {
              width: catSize,
              height: catSize,
              transform: [
                { translateX: pivotDx },
                { translateY: pivotDy },
                { rotate: tailRotate },
                { translateX: -pivotDx },
                { translateY: -pivotDy },
              ],
            },
          ]}>
          <Image
            source={require('../../assets/images/cat-tail.png')}
            style={{ width: catSize, height: catSize }}
            contentFit="contain"
            tintColor={catTint}
          />
        </Animated.View>
      </View>

      <View style={styles.wordRow}>
        {CUTOUT_SPRITES.map((sprite, idx) => (
          <MagicCutoutLetter
            key={sprite.key}
            sprite={sprite}
            index={idx}
            size={size}
            burstVal={letterBursts[idx]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    position: 'relative',
    paddingRight: 8,
  },
  catWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tailLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  wordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 0,
    paddingHorizontal: 2,
    paddingVertical: 4,
  },
  letterWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: -1.5,
  },
  letterSpark: {
    position: 'absolute',
    fontSize: 9,
    fontWeight: '700',
    zIndex: 4,
  },
  letterSparkTop: {
    top: -6,
    right: -3,
  },
  letterSparkBottom: {
    bottom: -4,
    right: -3,
    fontSize: 8,
  },
});
