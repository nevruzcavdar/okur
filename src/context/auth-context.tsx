import type { Session } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { getMyProfile, isUsernameAvailable, SocialProfile, updateMyProfile } from '@/services/social';

interface AuthContextValue {
  configured: boolean;
  isReady: boolean;
  session: Session | null;
  userId: string | null;
  profile: SocialProfile | null;
  signUp: (input: { email: string; password: string; username: string; displayName: string }) => Promise<{ needsConfirmation: boolean }>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  saveProfile: (patch: { display_name?: string; bio?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const USERNAME_RULE = /^[a-z0-9_]{3,20}$/;

function friendlyError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login')) return 'E-posta veya şifre hatalı.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'Bu e-posta ile zaten bir hesap var.';
  if (m.includes('password')) return 'Şifre en az 6 karakter olmalı.';
  if (m.includes('email not confirmed')) return 'E-posta adresini doğrulaman gerekiyor. Gelen kutunu kontrol et.';
  if (m.includes('rate limit')) return 'Çok fazla deneme yapıldı. Biraz sonra tekrar dene.';
  if (m.includes('database error')) return 'Kullanıcı adı alınmış olabilir. Başka bir tane dene.';
  return message;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(!isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<SocialProfile | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setIsReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user.id ?? null;

  useEffect(() => {
    let active = true;
    if (!userId) {
      void Promise.resolve().then(() => active && setProfile(null));
      return () => {
        active = false;
      };
    }
    void getMyProfile(userId)
      .then((p) => active && setProfile(p))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [userId]);

  const signUp = useCallback<AuthContextValue['signUp']>(async ({ email, password, username, displayName }) => {
    if (!supabase) throw new Error('Supabase yapılandırılmamış.');
    const name = username.trim().toLowerCase();
    if (!USERNAME_RULE.test(name)) {
      throw new Error('Kullanıcı adı 3-20 karakter olmalı; yalnızca küçük harf, rakam ve alt çizgi içerebilir.');
    }
    if (!(await isUsernameAvailable(name))) throw new Error('Bu kullanıcı adı alınmış.');

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { username: name, display_name: displayName.trim() || name } },
    });
    if (error) throw new Error(friendlyError(error.message));
    return { needsConfirmation: !data.session };
  }, []);

  const signIn = useCallback<AuthContextValue['signIn']>(async (email, password) => {
    if (!supabase) throw new Error('Supabase yapılandırılmamış.');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw new Error(friendlyError(error.message));
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  }, []);

  const saveProfile = useCallback<AuthContextValue['saveProfile']>(
    async (patch) => {
      if (!userId) return;
      await updateMyProfile(userId, patch);
      setProfile((prev) => (prev ? { ...prev, ...patch } : prev));
    },
    [userId]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: isSupabaseConfigured,
      isReady,
      session,
      userId,
      profile,
      signUp,
      signIn,
      signOut,
      saveProfile,
    }),
    [isReady, session, userId, profile, signUp, signIn, signOut, saveProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
