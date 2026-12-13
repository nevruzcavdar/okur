import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { useAuth } from '@/context/auth-context';
import { cacheBooks } from '@/services/book-cache';
import { deleteLog, pullLogs, pushLog, updateMyProfile } from '@/services/social';
import {
  clearAllStorage,
  loadBlogPosts,
  loadLibraryLogs,
  loadProfileName,
  loadProfileSettings,
  loadProStatus,
  loadRecentSearches,
  saveBlogPosts,
  saveLibraryLogs,
  saveProfileName,
  saveProfileSettings,
  saveProStatus,
  saveRecentSearches,
} from '@/services/storage';
import {
  BlogPost,
  Book,
  BookLog,
  BookQuote,
  LibraryStats,
  LocalProfileSettings,
  ShelfType,
} from '@/types/book';

export const DEFAULT_PROFILE_SETTINGS: LocalProfileSettings = {
  username: '',
  givenName: '',
  familyName: '',
  email: '',
  location: '',
  website: '',
  bio: '',
  favoriteBookIds: [],
  showWantOnProfile: true,
};

interface LibraryContextValue {
  isLoaded: boolean;
  isPro: boolean;
  logs: Record<string, BookLog>;
  blogPosts: BlogPost[];
  recentSearches: string[];
  profileName: string;
  profileSettings: LocalProfileSettings;
  stats: LibraryStats;
  getLog: (bookId: string) => BookLog | undefined;
  setShelf: (book: Book, shelf: ShelfType | undefined) => void;
  toggleFavorite: (book: Book) => void;
  setRating: (book: Book, rating: number | undefined) => void;
  setReview: (book: Book, review: string) => void;
  saveDiaryEntry: (
    book: Book,
    entry: {
      isRead: boolean;
      readDate?: string;
      isReread?: boolean;
      review?: string;
      tags?: string[];
      quotes?: BookQuote[];
      rating?: number;
      isFavorite: boolean;
    }
  ) => void;
  removeBook: (bookId: string) => void;
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  updateProfileName: (name: string) => void;
  updateProfileSettings: (patch: Partial<LocalProfileSettings>) => void;
  setFavoriteSlot: (slotIndex: number, book: Book | null) => void;
  publishBlogPost: (input: {
    book: Book;
    title: string;
    body: string;
    tags: string[];
    containsSpoilers: boolean;
    authorName: string;
    authorUsername?: string;
    authorAvatarUri?: string;
    authorAvatarColor?: string;
    rating?: number;
  }) => BlogPost;
  updateBlogPost: (
    postId: string,
    patch: { title: string; body: string; tags: string[]; containsSpoilers: boolean }
  ) => void;
  deleteBlogPost: (postId: string) => void;
  setProStatus: (next: boolean) => void;
  resetLibrary: () => Promise<void>;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

function computeStats(logs: Record<string, BookLog>): LibraryStats {
  const entries = Object.values(logs);
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  let totalRead = 0;
  let totalWantToRead = 0;
  let totalFavorites = 0;
  let totalReviews = 0;
  let ratingSum = 0;
  let ratingCount = 0;

  for (const log of entries) {
    if (log.shelf === 'read') totalRead += 1;
    if (log.shelf === 'want_to_read') totalWantToRead += 1;
    if (log.isFavorite) totalFavorites += 1;
    if (log.review && log.review.trim().length > 0) totalReviews += 1;
    if (log.rating && log.rating >= 0.5 && log.rating <= 5) {
      const rounded = Math.max(1, Math.round(log.rating)) as 1 | 2 | 3 | 4 | 5;
      distribution[rounded] += 1;
      ratingSum += log.rating;
      ratingCount += 1;
    }
  }

  return {
    totalRead,
    totalWantToRead,
    totalFavorites,
    totalReviews,
    averageRating: ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(1)) : 0,
    ratingDistribution: distribution,
  };
}

function isLogEmpty(log: BookLog): boolean {
  return (
    !log.shelf &&
    !log.isFavorite &&
    !log.rating &&
    (!log.review || !log.review.trim()) &&
    (!log.quotes || log.quotes.length === 0) &&
    (!log.tags || log.tags.length === 0)
  );
}

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [logs, setLogs] = useState<Record<string, BookLog>>({});
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [profileName, setProfileName] = useState('Okuyucu');
  const [profileSettings, setProfileSettings] = useState<LocalProfileSettings>(
    DEFAULT_PROFILE_SETTINGS
  );
  const { userId } = useAuth();
  const userIdRef = useRef<string | null>(null);

  useEffect(() => {
    userIdRef.current = userId;
  }, [userId]);

  useEffect(() => {
    let active = true;
    (async () => {
      const [loadedLogs, loadedSearches, loadedName, loadedSettings, loadedPosts, loadedPro] =
        await Promise.all([
          loadLibraryLogs(),
          loadRecentSearches(),
          loadProfileName(),
          loadProfileSettings(),
          loadBlogPosts(),
          loadProStatus(),
        ]);
      if (!active) return;
      setLogs(loadedLogs);
      setBlogPosts(loadedPosts);
      setIsPro(loadedPro);
      setRecentSearches(loadedSearches);
      setProfileName(loadedName);
      setProfileSettings({
        ...DEFAULT_PROFILE_SETTINGS,
        ...loadedSettings,
        givenName:
          loadedSettings.givenName !== undefined
            ? loadedSettings.givenName
            : loadedName === 'Okuyucu'
              ? ''
              : loadedName,
        favoriteBookIds: Array.isArray(loadedSettings.favoriteBookIds)
          ? loadedSettings.favoriteBookIds.slice(0, 4)
          : [],
        showWantOnProfile:
          loadedSettings.showWantOnProfile !== undefined ? loadedSettings.showWantOnProfile : true,
      });
      setIsLoaded(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  // On sign-in: merge the cloud library with this device (newest entry wins)
  useEffect(() => {
    if (!userId || !isLoaded) return;
    let active = true;
    void (async () => {
      try {
        const remote = await pullLogs(userId);
        if (!active) return;
        setLogs((local) => {
          const merged: Record<string, BookLog> = { ...remote };
          for (const [id, log] of Object.entries(local)) {
            const r = remote[id];
            if (!r || log.updatedAt > r.updatedAt) {
              merged[id] = log;
              void pushLog(userId, log).catch(() => undefined);
            }
          }
          void saveLibraryLogs(merged);
          return merged;
        });
      } catch {
        // Offline or not set up yet: keep working locally
      }
    })();
    return () => {
      active = false;
    };
  }, [userId, isLoaded]);

  const persistLogs = useCallback((updater: (prev: Record<string, BookLog>) => Record<string, BookLog>) => {
    setLogs((prev) => {
      const next = updater(prev);
      void saveLibraryLogs(next);

      // Keep the cloud copy in sync when signed in
      const uid = userIdRef.current;
      if (uid) {
        for (const [id, log] of Object.entries(next)) {
          if (prev[id] !== log) void pushLog(uid, log).catch(() => undefined);
        }
        for (const id of Object.keys(prev)) {
          if (!(id in next)) void deleteLog(uid, id).catch(() => undefined);
        }
      }
      return next;
    });
  }, []);

  const upsertBookLog = useCallback(
    (book: Book, patch: (current: BookLog) => BookLog) => {
      persistLogs((prev) => {
        const existing: BookLog = prev[book.id] ?? {
          book,
          isFavorite: false,
          updatedAt: new Date().toISOString(),
        };
        const updated: BookLog = {
          ...patch(existing),
          book: { ...existing.book, ...book },
          updatedAt: new Date().toISOString(),
        };
        if (isLogEmpty(updated)) {
          const { [book.id]: _removed, ...rest } = prev;
          return rest;
        }
        return { ...prev, [book.id]: updated };
      });
    },
    [persistLogs]
  );

  const getLog = useCallback((bookId: string) => logs[bookId], [logs]);

  const setShelf = useCallback(
    (book: Book, shelf: ShelfType | undefined) => {
      upsertBookLog(book, (current) => ({
        ...current,
        shelf: current.shelf === shelf ? undefined : shelf,
      }));
    },
    [upsertBookLog]
  );

  const toggleFavorite = useCallback(
    (book: Book) => {
      const wasFav = Boolean(logs[book.id]?.isFavorite);
      upsertBookLog(book, (current) => ({
        ...current,
        isFavorite: !current.isFavorite,
      }));
      if (wasFav) {
        setProfileSettings((prev) => {
          if (!prev.favoriteBookIds.includes(book.id)) return prev;
          const nextIds = prev.favoriteBookIds.map((id) => (id === book.id ? '' : id));
          const next = { ...prev, favoriteBookIds: nextIds };
          void saveProfileSettings(next);
          return next;
        });
      }
    },
    [logs, upsertBookLog]
  );

  const setRating = useCallback(
    (book: Book, rating: number | undefined) => {
      upsertBookLog(book, (current) => ({
        ...current,
        rating: current.rating === rating ? undefined : rating,
      }));
    },
    [upsertBookLog]
  );

  const setReview = useCallback(
    (book: Book, review: string) => {
      upsertBookLog(book, (current) => ({
        ...current,
        review: review.trim() ? review : undefined,
      }));
    },
    [upsertBookLog]
  );

  const saveDiaryEntry = useCallback(
    (
      book: Book,
      entry: {
        isRead: boolean;
        readDate?: string;
        isReread?: boolean;
        review?: string;
        tags?: string[];
        quotes?: BookQuote[];
        rating?: number;
        isFavorite: boolean;
      }
    ) => {
      const cleanedReview = entry.review?.trim() || undefined;
      const cleanedTags = entry.tags?.map((t) => t.trim()).filter(Boolean);
      const cleanedQuotes = entry.quotes?.filter((q) => q.text.trim().length > 0);
      upsertBookLog(book, (current) => ({
        ...current,
        shelf: entry.isRead
          ? 'read'
          : current.shelf === 'want_to_read'
            ? 'want_to_read'
            : undefined,
        isFavorite: entry.isFavorite,
        rating: entry.rating && entry.rating > 0 ? entry.rating : undefined,
        review: cleanedReview,
        readDate: entry.isRead ? entry.readDate : undefined,
        isReread: entry.isRead ? Boolean(entry.isReread) : undefined,
        tags: cleanedTags && cleanedTags.length > 0 ? cleanedTags : undefined,
        quotes: cleanedQuotes && cleanedQuotes.length > 0 ? cleanedQuotes : undefined,
      }));
    },
    [upsertBookLog]
  );

  const removeBook = useCallback(
    (bookId: string) => {
      persistLogs((prev) => {
        const { [bookId]: _removed, ...rest } = prev;
        return rest;
      });
    },
    [persistLogs]
  );

  const addRecentSearch = useCallback((query: string) => {
    const clean = query.trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((q) => q.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
      void saveRecentSearches(next);
      return next;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    void saveRecentSearches([]);
  }, []);

  const updateProfileName = useCallback((name: string) => {
    const clean = name.trim() || 'Okuyucu';
    setProfileName(clean);
    void saveProfileName(clean);
  }, []);

  const updateProfileSettings = useCallback((patch: Partial<LocalProfileSettings>) => {
    setProfileSettings((prev) => {
      const next: LocalProfileSettings = { ...prev, ...patch };
      void saveProfileSettings(next);
      if (patch.givenName !== undefined || patch.familyName !== undefined) {
        const combined = [next.givenName.trim(), next.familyName.trim()].filter(Boolean).join(' ');
        if (combined) {
          setProfileName(combined);
          void saveProfileName(combined);
        }
      }
      return next;
    });
  }, []);

  const setFavoriteSlot = useCallback(
    (slotIndex: number, book: Book | null) => {
      if (slotIndex < 0 || slotIndex > 3) return;
      setProfileSettings((prev) => {
        const slots = [0, 1, 2, 3].map((i) => prev.favoriteBookIds[i] ?? '');
        if (book) {
          for (let i = 0; i < 4; i++) {
            if (slots[i] === book.id) slots[i] = '';
          }
          slots[slotIndex] = book.id;
        } else {
          slots[slotIndex] = '';
        }
        while (slots.length > 0 && !slots[slots.length - 1]) {
          slots.pop();
        }
        const next: LocalProfileSettings = { ...prev, favoriteBookIds: slots };
        void saveProfileSettings(next);
        return next;
      });

      if (book) {
        cacheBooks([book]);
        upsertBookLog(book, (current) => ({ ...current, isFavorite: true }));
      }
    },
    [upsertBookLog]
  );

  const publishBlogPost = useCallback(
    (input: {
      book: Book;
      title: string;
      body: string;
      tags: string[];
      containsSpoilers: boolean;
      authorName: string;
      authorUsername?: string;
      authorAvatarUri?: string;
      authorAvatarColor?: string;
      rating?: number;
    }): BlogPost => {
      cacheBooks([input.book]);
      const now = new Date().toISOString();
      const post: BlogPost = {
        id: `post_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        book: input.book,
        title: input.title.trim(),
        body: input.body.trim(),
        tags: input.tags,
        authorName: input.authorName,
        authorUsername: input.authorUsername,
        authorAvatarUri: input.authorAvatarUri,
        authorAvatarColor: input.authorAvatarColor,
        rating: input.rating,
        containsSpoilers: input.containsSpoilers,
        createdAt: now,
        updatedAt: now,
      };
      setBlogPosts((prev) => {
        const next = [post, ...prev];
        void saveBlogPosts(next);
        return next;
      });
      return post;
    },
    []
  );

  const updateBlogPost = useCallback(
    (
      postId: string,
      patch: { title: string; body: string; tags: string[]; containsSpoilers: boolean }
    ) => {
      const now = new Date().toISOString();
      setBlogPosts((prev) => {
        const next = prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                title: patch.title.trim(),
                body: patch.body.trim(),
                tags: patch.tags,
                containsSpoilers: patch.containsSpoilers,
                updatedAt: now,
              }
            : p
        );
        void saveBlogPosts(next);
        return next;
      });
    },
    []
  );

  const deleteBlogPost = useCallback((postId: string) => {
    setBlogPosts((prev) => {
      const next = prev.filter((p) => p.id !== postId);
      void saveBlogPosts(next);
      return next;
    });
  }, []);

  const resetLibrary = useCallback(async () => {
    await clearAllStorage();
    setLogs({});
    setRecentSearches([]);
    setProfileSettings((prev) => {
      const next: LocalProfileSettings = { ...prev, favoriteBookIds: [] };
      void saveProfileSettings(next);
      return next;
    });
  }, []);

  const stats = useMemo(() => computeStats(logs), [logs]);

  const setProStatus = useCallback((next: boolean) => {
    setIsPro(next);
    void saveProStatus(next);
    if (userIdRef.current) {
      void updateMyProfile(userIdRef.current, { is_pro: next }).catch(() => undefined);
    }
  }, []);

  const value = useMemo<LibraryContextValue>(
    () => ({
      isLoaded,
      isPro,
      logs,
      blogPosts,
      recentSearches,
      profileName,
      profileSettings,
      stats,
      getLog,
      setShelf,
      toggleFavorite,
      setRating,
      setReview,
      saveDiaryEntry,
      removeBook,
      addRecentSearch,
      clearRecentSearches,
      updateProfileName,
      updateProfileSettings,
      setFavoriteSlot,
      publishBlogPost,
      updateBlogPost,
      deleteBlogPost,
      setProStatus,
      resetLibrary,
    }),
    [
      isLoaded,
      isPro,
      logs,
      blogPosts,
      recentSearches,
      profileName,
      profileSettings,
      stats,
      getLog,
      setShelf,
      toggleFavorite,
      setRating,
      setReview,
      saveDiaryEntry,
      removeBook,
      addRecentSearch,
      clearRecentSearches,
      updateProfileName,
      updateProfileSettings,
      setFavoriteSlot,
      publishBlogPost,
      updateBlogPost,
      deleteBlogPost,
      setProStatus,
      resetLibrary,
    ]
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) {
    throw new Error('useLibrary must be used within a LibraryProvider');
  }
  return ctx;
}
