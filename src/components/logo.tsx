import { Image, ImageSource } from 'expo-image';
import { useCallback, useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { subscribeLogoSparkle } from '@/utils/logo-sparkle';

interface LogoProps {
  /** Base size in px; cat mark and cutout wordmark scale with it. */
  size?: number;
  /** Whether to render the cat portrait mark alongside the wordmark. */
  showMark?: boolean;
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
    aspect: 120 / 147,
    heightScale: 1.16,
    baseTilt: -2.5,
    sparkColor: '#A93226',
  },
  {
    key: 'k',
    source: require('../../assets/images/logo-k.png'),
    aspect: 144 / 216,
    heightScale: 1.18,
    baseTilt: 2,
    sparkColor: '#8FB935',
  },
  {
    key: 'u',
    source: require('../../assets/images/logo-u.png'),
    aspect: 120 / 120,
    heightScale: 1.02,
    baseTilt: -2,
    sparkColor: '#3B6E8C',
  },
  {
    key: 'm',
    source: require('../../assets/images/logo-m.png'),
    aspect: 123 / 180,
    heightScale: 1.1,
    baseTilt: 1.5,
    sparkColor: '#C85A32',
  },
  {
    key: 'e',
    source: require('../../assets/images/logo-e.png'),
    aspect: 144 / 138,
    heightScale: 1.02,
    baseTilt: -2.5,
    sparkColor: '#C25648',
  },
  {
    key: 'o2',
    source: require('../../assets/images/logo-o2.png'),
    aspect: 120 / 147,
    heightScale: 1.04,
    baseTilt: 2.5,
    sparkColor: '#A93226',
  },
  {
    key: 'w',
    source: require('../../assets/images/logo-w.png'),
    aspect: 168 / 108,
    heightScale: 1.04,
    baseTilt: -2,
    sparkColor: '#9B276B',
  },
];

const SPARK_GLYPHS = ['✦', '✧', '·', '✦', '✧', '·', '✦'] as const;

const HOVER_PHASES = [0, 950, 320, 1380, 610, 1140, 210] as const;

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
  const [driftVal] = useState(() => new Animated.Value(0));
  const [twinkleVal] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const startDelay = HOVER_PHASES[index % HOVER_PHASES.length];
    const floatDur = 1900 + (index % 3) * 390;
    const driftDur = 2400 + (index % 4) * 340;

    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatVal, {
          toValue: 1,
          duration: floatDur,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(floatVal, {
          toValue: 0,
          duration: floatDur,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );

    const driftLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(driftVal, {
          toValue: 1,
          duration: driftDur,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(driftVal, {
          toValue: 0,
          duration: driftDur,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );

    const twinkleLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(700 + (index % 3) * 520),
        Animated.timing(twinkleVal, {
          toValue: 1,
          duration: 460,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(twinkleVal, {
          toValue: 0,
          duration: 560,
          easing: Easing.in(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.delay(1500 + ((index + 2) % 4) * 280),
      ]),
    );

    const timer = setTimeout(() => {
      floatLoop.start();
      driftLoop.start();
      twinkleLoop.start();
    }, startDelay);

    return () => {
      clearTimeout(timer);
      floatLoop.stop();
      driftLoop.stop();
      twinkleLoop.stop();
    };
  }, [driftVal, floatVal, index, twinkleVal]);

  const ambientY = floatVal.interpolate({
    inputRange: [0, 1],
    outputRange: [2.2, -3.2],
  });
  const ambientX = driftVal.interpolate({
    inputRange: [0, 1],
    outputRange: [index % 2 === 0 ? -1.1 : 1.1, index % 2 === 0 ? 1.1 : -1.1],
  });
  const burstY = burstVal.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, -5.5, 0],
  });
  const tileRotate = driftVal.interpolate({
    inputRange: [0, 1],
    outputRange: [`${sprite.baseTilt - 2.6}deg`, `${sprite.baseTilt + 2.6}deg`],
  });
  const burstScale = burstVal.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: [1, 1.12, 1],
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
            { translateX: ambientX },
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
export function Logo({ size = 26, showMark = true }: LogoProps) {
  const catSize = Math.round(size * 1.62);

  const [letterBursts] = useState(() => CUTOUT_SPRITES.map(() => new Animated.Value(0)));
  const [catPulse] = useState(() => new Animated.Value(0));

  const playSparkle = useCallback(() => {
    letterBursts.forEach((v) => v.setValue(0));
    catPulse.setValue(0);

    const hoverLiftAnimations = letterBursts.map((val, idx) =>
      Animated.sequence([
        Animated.delay(((idx * 3) % 7) * 40),
        Animated.timing(val, {
          toValue: 1,
          duration: 640,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );

    Animated.parallel([
      ...hoverLiftAnimations,
      Animated.sequence([
        Animated.timing(catPulse, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(catPulse, {
          toValue: -0.6,
          duration: 260,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(catPulse, {
          toValue: 0,
          duration: 220,
          easing: Easing.out(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    ]).start();
  }, [letterBursts, catPulse]);

  useEffect(() => {
    const timer = setTimeout(() => playSparkle(), 180);
    const unsub = subscribeLogoSparkle(playSparkle);
    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, [playSparkle]);

  const catTilt = catPulse.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-3.5deg', '0deg', '4deg'],
  });
  const catScale = catPulse.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: [0.98, 1, 1.06],
  });

  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel="Okumeow">
      {showMark ? (
        <Animated.View
          style={[
            styles.catWrap,
            {
              width: catSize,
              height: catSize,
              transform: [{ rotate: catTilt }, { scale: catScale }],
            },
          ]}>
          <Image
            source={require('../../assets/images/cat-logo.png')}
            style={{ width: catSize, height: catSize }}
            contentFit="contain"
          />
        </Animated.View>
      ) : null}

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
