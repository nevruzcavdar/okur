import AsyncStorage from '@react-native-async-storage/async-storage';

import { BlogPost, BookLog, LocalProfileSettings } from '@/types/book';

const KEYS = {
  LIBRARY: '@okuboxd/library_v1',
  RECENT_SEARCHES: '@okuboxd/recent_searches_v1',
  PROFILE_NAME: '@okuboxd/profile_name_v1',
  PROFILE_SETTINGS: '@okuboxd/profile_settings_v1',
  BLOG_POSTS: '@okuboxd/blog_posts_v1',
  GEMINI_API_KEY: '@okuboxd/gemini_api_key_v1',
  THEME_MODE: '@okuboxd/theme_mode_v1',
  PRO_MEMBERSHIP: '@okuboxd/pro_membership_v1',
} as const;

export async function loadLibraryLogs(): Promise<Record<string, BookLog>> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.LIBRARY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, BookLog>;
  } catch {
    return {};
  }
}

export async function saveLibraryLogs(logs: Record<string, BookLog>): Promise<void> {
  await AsyncStorage.setItem(KEYS.LIBRARY, JSON.stringify(logs));
}

export async function loadRecentSearches(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.RECENT_SEARCHES);
    if (!raw) return [];
    return JSON.parse(raw) as string[];
  } catch {
    return [];
  }
}

export async function saveRecentSearches(searches: string[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.RECENT_SEARCHES, JSON.stringify(searches));
}

export async function loadProfileName(): Promise<string> {
  try {
    const name = await AsyncStorage.getItem(KEYS.PROFILE_NAME);
    return name || 'Okuyucu';
  } catch {
    return 'Okuyucu';
  }
}

export async function saveProfileName(name: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.PROFILE_NAME, name);
}

export async function loadProfileSettings(): Promise<Partial<LocalProfileSettings>> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.PROFILE_SETTINGS);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<LocalProfileSettings>;
  } catch {
    return {};
  }
}

export async function saveProfileSettings(settings: LocalProfileSettings): Promise<void> {
  await AsyncStorage.setItem(KEYS.PROFILE_SETTINGS, JSON.stringify(settings));
}

export async function loadBlogPosts(): Promise<BlogPost[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.BLOG_POSTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BlogPost[]) : [];
  } catch {
    return [];
  }
}

export async function saveBlogPosts(posts: BlogPost[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.BLOG_POSTS, JSON.stringify(posts));
}

export async function loadGeminiApiKey(): Promise<string> {
  try {
    return (await AsyncStorage.getItem(KEYS.GEMINI_API_KEY)) ?? '';
  } catch {
    return '';
  }
}

export async function saveGeminiApiKey(key: string): Promise<void> {
  const clean = key.trim();
  if (!clean) {
    await AsyncStorage.removeItem(KEYS.GEMINI_API_KEY);
  } else {
    await AsyncStorage.setItem(KEYS.GEMINI_API_KEY, clean);
  }
}

export async function loadThemeMode(): Promise<'light' | 'dark'> {
  try {
    const val = await AsyncStorage.getItem(KEYS.THEME_MODE);
    return val === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export async function saveThemeMode(mode: 'light' | 'dark'): Promise<void> {
  await AsyncStorage.setItem(KEYS.THEME_MODE, mode);
}

export async function loadProStatus(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(KEYS.PRO_MEMBERSHIP)) === 'true';
  } catch {
    return false;
  }
}

export async function saveProStatus(isPro: boolean): Promise<void> {
  await AsyncStorage.setItem(KEYS.PRO_MEMBERSHIP, isPro ? 'true' : 'false');
}

export async function clearAllStorage(): Promise<void> {
  await AsyncStorage.multiRemove([KEYS.LIBRARY, KEYS.RECENT_SEARCHES]);
}
