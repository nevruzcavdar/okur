import { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? 'Okur',
  slug: config.slug ?? 'okur',
  extra: {
    ...config.extra,
    googleBooksApiKey:
      process.env.GOOGLE_BOOKS_API_KEY ??
      process.env.EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY ??
      '',
  },
});
