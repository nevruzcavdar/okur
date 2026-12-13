import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** True once real Supabase credentials are present in `.env` or `.env.local`. */
export const isSupabaseConfigured = Boolean(
  url && key && !url.includes('YOUR-') && !key.includes('YOUR-')
);

const isWebServerRender = Platform.OS === 'web' && typeof window === 'undefined';

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url as string, key as string, {
      auth: {
        storage: isWebServerRender ? undefined : AsyncStorage,
        autoRefreshToken: !isWebServerRender,
        persistSession: !isWebServerRender,
        detectSessionInUrl: Platform.OS === 'web' && !isWebServerRender,
      },
    })
  : null;
