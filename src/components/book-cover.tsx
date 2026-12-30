import { Image, ImageLoadEventData } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Fonts } from '@/constants/theme';
import { useOkurTheme } from '@/hooks/use-okur-theme';
import { formatBookTitle } from '@/utils/format-title';

interface BookCoverProps {
  uri?: string;
  title: string;
  author?: string;
  width: number;
  height: number;
  borderRadius?: number;
}

type FallbackStage = 'zoom1' | 'error';

export function BookCover({ uri, title, author, width, height, borderRadius = 8 }: BookCoverProps) {
  const colors = useOkurTheme();
  const [fallback, setFallback] = useState<{ forUri: string; stage: FallbackStage } | null>(null);

  const stage = uri && fallback?.forUri === uri ? fallback.stage : 'primary';

  const resolvedUri =
    !uri || stage === 'error'
      ? undefined
      : stage === 'zoom1'
        ? uri.replace(/([?&])zoom=2(&|$)/i, '$1zoom=1$2')
        : uri;

  const handleImageError = () => {
    if (!uri) return;
    if (stage === 'primary' && /([?&])zoom=2(&|$)/i.test(uri)) {
      setFallback({ forUri: uri, stage: 'zoom1' });
    } else {
      setFallback({ forUri: uri, stage: 'error' });
    }
  };

  const handleImageLoad = (event: ImageLoadEventData) => {
    const imgW = event.source?.width ?? 0;
    const imgH = event.source?.height ?? 0;
    // Google Books occasionally returns a 1x1 or tiny placeholder image for zoom=2
    if ((imgW > 0 && imgW <= 12) || (imgH > 0 && imgH <= 12)) {
      handleImageError();
    }
  };

  if (!resolvedUri) {
    return (
      <View
        style={[
          styles.fallback,
          {
            width,
            height,
            borderRadius,
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.border,
          },
        ]}>
        <View style={[styles.fallbackSpine, { backgroundColor: colors.accent }]} />
        <Text
          numberOfLines={3}
          style={[
            styles.fallbackTitle,
            {
              color: colors.text,
              fontSize: Math.max(10, width * 0.11),
              fontFamily: Fonts?.serif,
            },
          ]}>
          {formatBookTitle(title)}
        </Text>
        {author ? (
          <Text
            numberOfLines={1}
            style={[
              styles.fallbackAuthor,
              { color: colors.textMuted, fontSize: Math.max(9, width * 0.085) },
            ]}>
            {author}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View
      style={[
        styles.frame,
        {
          width,
          height,
          borderRadius,
          borderColor: colors.border,
          backgroundColor: colors.surfaceElevated,
        },
      ]}>
      <Image
        source={{ uri: resolvedUri }}
        style={{ width, height }}
        contentFit="cover"
        transition={180}
        onLoad={handleImageLoad}
        onError={handleImageError}
      />
      <View pointerEvents="none" style={styles.spineHighlight} />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  spineHighlight: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  fallback: {
    borderWidth: 1,
    padding: 8,
    paddingLeft: 11,
    justifyContent: 'space-between',
    overflow: 'hidden',
    position: 'relative',
  },
  fallbackSpine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 3,
  },
  fallbackTitle: {
    fontWeight: '700',
    lineHeight: 15,
  },
  fallbackAuthor: {
    fontWeight: '500',
  },
});
