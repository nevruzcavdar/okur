import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';
import { formatBookTitle } from '@/utils/format-title';

interface BookCoverProps {
  uri?: string;
  title: string;
  author?: string;
  width: number;
  height: number;
  borderRadius?: number;
}

export function BookCover({ uri, title, author, width, height, borderRadius = 8 }: BookCoverProps) {
  const colors = useOkuboxdTheme();
  const [hasError, setHasError] = useState(false);

  if (!uri || hasError) {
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
        <Text
          numberOfLines={3}
          style={[styles.fallbackTitle, { color: colors.text, fontSize: Math.max(10, width * 0.11) }]}>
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
    <Image
      source={{ uri }}
      style={[
        styles.image,
        {
          width,
          height,
          borderRadius,
          borderColor: colors.border,
          backgroundColor: colors.surfaceElevated,
        },
      ]}
      contentFit="fill"
      transition={180}
      onError={() => setHasError(true)}
    />
  );
}

const styles = StyleSheet.create({
  image: {
    borderWidth: 1,
  },
  fallback: {
    borderWidth: 1,
    padding: 8,
    justifyContent: 'space-between',
  },
  fallbackTitle: {
    fontWeight: '700',
    lineHeight: 15,
  },
  fallbackAuthor: {
    fontWeight: '500',
  },
});
