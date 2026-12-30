import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

import { getAllCachedBooks } from '@/services/book-cache';
import {
  recommendSimilarBooksWithGemini,
  selectLatestEditionCoverWithGemini,
} from '@/services/gemini-books';
import {
  curateSimilarBooks,
  pickBestPublisherEditions,
  rankAndDedupeSearchResults,
} from '@/services/okur-recommendation';
import type { Book } from '@/types/book';
import type {
  GoogleBooksSearchResponse,
  GoogleBooksVolume,
  SearchGoogleBooksOptions,
} from '@/types/google-books';

const GOOGLE_BOOKS_VOLUMES_ENDPOINT = 'https://www.googleapis.com/books/v1/volumes';
export const GOOGLE_BOOK_ID_PREFIX = 'gb:';
const queryResponseCache = new Map<string, { ts: number; books: Book[] }>();
const QUERY_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const PERSISTENT_GB_CACHE_KEY = '@okur/gb_query_cache_v1';
let persistentCacheLoaded = false;

async function ensurePersistentCacheLoaded(): Promise<void> {
  if (persistentCacheLoaded) return;
  persistentCacheLoaded = true;
  try {
    const raw = await AsyncStorage.getItem(PERSISTENT_GB_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, { ts: number; books: Book[] }>;
    const now = Date.now();
    for (const [k, v] of Object.entries(parsed)) {
      if (v && Array.isArray(v.books) && now - v.ts < QUERY_CACHE_TTL_MS) {
        queryResponseCache.set(k, v);
      }
    }
  } catch {
    // Ignore storage read errors
  }
}

function persistQueryCache(): void {
  try {
    const obj: Record<string, { ts: number; books: Book[] }> = {};
    const entries = Array.from(queryResponseCache.entries()).slice(-40);
    for (const [k, v] of entries) {
      obj[k] = v;
    }
    void AsyncStorage.setItem(PERSISTENT_GB_CACHE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore storage write errors
  }
}

export class BooksServiceError extends Error {
  code: 'MISSING_API_KEY' | 'HTTP_ERROR' | 'INVALID_QUERY';
  status?: number;

  constructor(
    message: string,
    code: 'MISSING_API_KEY' | 'HTTP_ERROR' | 'INVALID_QUERY',
    status?: number,
  ) {
    super(message);
    this.name = 'BooksServiceError';
    this.code = code;
    this.status = status;
  }
}

function getGoogleBooksApiKey(): string {
  const extra = Constants.expoConfig?.extra as { googleBooksApiKey?: string } | undefined;
  const key =
    extra?.googleBooksApiKey?.trim() ||
    process.env.EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY?.trim() ||
    process.env.GOOGLE_BOOKS_API_KEY?.trim() ||
    '';

  if (!key) {
    throw new BooksServiceError(
      'Google Books API anahtarı bulunamadı. Lütfen .env dosyasında GOOGLE_BOOKS_API_KEY değerini tanımlayın.',
      'MISSING_API_KEY',
    );
  }
  return key;
}

function toHttpsUrl(url?: string): string | undefined {
  if (!url) return undefined;
  return url.replace(/^http:\/\//i, 'https://');
}

function stripHtmlTags(raw?: string): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return cleaned || undefined;
}

function extractPublishYear(publishedDate?: string): number | undefined {
  if (!publishedDate) return undefined;
  const match = publishedDate.match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
  return match ? Number(match[1]) : undefined;
}

function extractIsbn(volume: GoogleBooksVolume): string | undefined {
  const ids = volume.volumeInfo?.industryIdentifiers;
  if (!ids || ids.length === 0) return undefined;
  const isbn13 = ids.find((entry) => entry.type === 'ISBN_13');
  if (isbn13?.identifier) return isbn13.identifier;
  const isbn10 = ids.find((entry) => entry.type === 'ISBN_10');
  return isbn10?.identifier;
}

function pickCoverUrl(volume: GoogleBooksVolume): string | undefined {
  const links = volume.volumeInfo?.imageLinks;
  if (!links) return undefined;
  const raw =
    links.extraLarge ??
    links.large ??
    links.medium ??
    links.small ??
    links.thumbnail ??
    links.smallThumbnail;
  if (!raw) return undefined;
  // Upgrade to HTTPS and remove fake curled page edge; keep Google's native zoom so
  // volumes without zoom=2 assets never return the 15KB "image not available" PNG.
  return toHttpsUrl(raw)?.replace(/&edge=curl/gi, '');
}

/** Map a Google Books API volume into Okur's unified `Book` model. */
export function mapGoogleVolumeToBook(volume: GoogleBooksVolume): Book {
  const info = volume.volumeInfo ?? {};
  const title = info.subtitle ? `${info.title ?? 'İsimsiz Kitap'}: ${info.subtitle}` : (info.title ?? 'İsimsiz Kitap');

  return {
    id: `${GOOGLE_BOOK_ID_PREFIX}${volume.id}`,
    title,
    authors: info.authors && info.authors.length > 0 ? info.authors : ['Bilinmeyen Yazar'],
    coverUrl: pickCoverUrl(volume),
    publishYear: extractPublishYear(info.publishedDate),
    publishedDate: info.publishedDate,
    pageCount: info.pageCount,
    subjects: info.categories,
    description: stripHtmlTags(info.description),
    publisher: info.publisher,
    language: info.language,
    isbn: extractIsbn(volume),
  };
}

function buildSearchQuery(rawQuery: string, options?: SearchGoogleBooksOptions): string {
  const trimmed = rawQuery.trim();
  const filter = options?.filter ?? 'all';

  if (filter === 'isbn') {
    const digits = trimmed.replace(/[^0-9Xx]/g, '');
    return `isbn:${digits || trimmed}`;
  }
  if (filter === 'title') {
    return `intitle:${trimmed}`;
  }
  if (filter === 'author') {
    return `inauthor:${trimmed}`;
  }

  // Auto-detect ISBN-10 or ISBN-13 when user types a numeric ISBN directly
  const compact = trimmed.replace(/[-\s]/g, '');
  if (/^(97[89])?\d{9}[\dXx]$/.test(compact)) {
    return `isbn:${compact}`;
  }

  return trimmed;
}

export function isGoogleBookId(id: string): boolean {
  return id.startsWith(GOOGLE_BOOK_ID_PREFIX);
}

export function stripGoogleBookPrefix(id: string): string {
  return isGoogleBookId(id) ? id.slice(GOOGLE_BOOK_ID_PREFIX.length) : id;
}

/**
 * Search books using Google Books API (`https://www.googleapis.com/books/v1/volumes`).
 * Supports title, author, and ISBN queries.
 */
export async function searchGoogleBooks(
  query: string,
  signal?: AbortSignal,
  options?: SearchGoogleBooksOptions,
): Promise<Book[]> {
  const clean = query.trim();
  if (!clean) return [];

  const apiKey = getGoogleBooksApiKey();
  const q = buildSearchQuery(clean, options);
  const maxResults = Math.min(40, Math.max(1, options?.maxResults ?? 25));
  const startIndex = Math.max(0, options?.startIndex ?? 0);

  const fetchBatch = async (langOverride?: string): Promise<Book[]> => {
    await ensurePersistentCacheLoaded();
    const params = new URLSearchParams({
      q,
      maxResults: String(maxResults),
      startIndex: String(startIndex),
      printType: options?.printType ?? 'books',
      key: apiKey,
    });
    const lang = langOverride ?? options?.langRestrict;
    if (lang) {
      params.set('langRestrict', lang);
    }
    if (options?.orderBy) {
      params.set('orderBy', options.orderBy);
    }

    const cacheKey = params.toString();
    const cachedEntry = queryResponseCache.get(cacheKey);
    if (cachedEntry && Date.now() - cachedEntry.ts < QUERY_CACHE_TTL_MS) {
      return cachedEntry.books;
    }

    let response = await fetch(`${GOOGLE_BOOKS_VOLUMES_ENDPOINT}?${params.toString()}`, {
      signal,
    });

    // Brief backoff retry on transient HTTP 429 rate-limit
    if (response.status === 429 && !signal?.aborted) {
      await new Promise((r) => setTimeout(r, 1200));
      response = await fetch(`${GOOGLE_BOOKS_VOLUMES_ENDPOINT}?${params.toString()}`, {
        signal,
      });
    }

    if (!response.ok) {
      throw new BooksServiceError(
        `Google Books API hatası (HTTP ${response.status})`,
        'HTTP_ERROR',
        response.status,
      );
    }

    const data = (await response.json()) as GoogleBooksSearchResponse;
    const mapped = (data.items ?? []).map(mapGoogleVolumeToBook);
    queryResponseCache.set(cacheKey, { ts: Date.now(), books: mapped });
    persistQueryCache();
    return mapped;
  };

  if (q.startsWith('isbn:')) {
    const isbnBooks = await fetchBatch();
    const trOnly = isbnBooks.filter((b) => b.language?.toLowerCase() === 'tr');
    return trOnly;
  }

  // Strictly Turkish editions only
  const batch = await fetchBatch('tr');
  return rankAndDedupeSearchResults(batch, clean);
}

/**
 * Finds other publisher editions of the given book on Google Books API.
 */
export async function findBookEditions(
  book: Book,
  signal?: AbortSignal,
): Promise<Book[]> {
  const cleanTitle = book.title.replace(/\([^)]*\)/g, '').split(':')[0].trim();
  const primaryAuthor =
    book.authors[0] && book.authors[0] !== 'Bilinmeyen Yazar' ? book.authors[0].trim() : '';

  const query = primaryAuthor ? `${cleanTitle} ${primaryAuthor}` : cleanTitle;
  if (!query) return [book];

  const apiKey = getGoogleBooksApiKey();
  const fetchEditions = async (lang?: string): Promise<Book[]> => {
    const params = new URLSearchParams({
      q: query,
      maxResults: '25',
      printType: 'books',
      key: apiKey,
    });
    if (lang) params.set('langRestrict', lang);
    const res = await fetch(`${GOOGLE_BOOKS_VOLUMES_ENDPOINT}?${params.toString()}`, { signal });
    if (!res.ok) return [];
    const data = (await res.json()) as GoogleBooksSearchResponse;
    return (data.items ?? []).map(mapGoogleVolumeToBook);
  };

  const trList = await fetchEditions('tr');
  return pickBestPublisherEditions(book, trList);
}

/**
 * Resolves the latest Turkish edition cover for a book's publisher using Google Books + Gemini.
 */
export async function resolveLatestPublisherCover(
  book: Book,
  signal?: AbortSignal,
): Promise<string | undefined> {
  const cleanTitle = book.title.replace(/\([^)]*\)/g, '').split(':')[0].trim();
  const primaryAuthor =
    book.authors[0] && book.authors[0] !== 'Bilinmeyen Yazar' ? book.authors[0].trim() : '';
  const pub = book.publisher?.trim() ?? '';
  const query = [cleanTitle, primaryAuthor, pub].filter(Boolean).join(' ');
  if (!query) return book.language?.toLowerCase() === 'tr' ? book.coverUrl : undefined;

  const apiKey = getGoogleBooksApiKey();
  const params = new URLSearchParams({
    q: query,
    maxResults: '12',
    printType: 'books',
    langRestrict: 'tr',
    key: apiKey,
  });

  const res = await fetch(`${GOOGLE_BOOKS_VOLUMES_ENDPOINT}?${params.toString()}`, { signal });
  if (!res.ok) return book.language?.toLowerCase() === 'tr' ? book.coverUrl : undefined;
  const data = (await res.json()) as GoogleBooksSearchResponse;
  const candidates = (data.items ?? [])
    .map(mapGoogleVolumeToBook)
    .filter((c) => c.language?.toLowerCase() === 'tr');
  if (candidates.length === 0) return book.language?.toLowerCase() === 'tr' ? book.coverUrl : undefined;

  const baseCandidates = book.language?.toLowerCase() === 'tr' ? [book, ...candidates] : candidates;
  return selectLatestEditionCoverWithGemini(book, baseCandidates, signal);
}

/**
 * Fetches curated, cover-verified, deduplicated similar reading books for `book`,
 * using Gemini thematic picks when available and falling back to Google Books
 * author/subject queries.
 */
export async function getSimilarBooks(
  book: Book,
  signal?: AbortSignal,
): Promise<Book[]> {
  const picks = await recommendSimilarBooksWithGemini(book, signal).catch(() => []);

  if (picks.length > 0) {
    const settled = await Promise.allSettled(
      picks.slice(0, 8).map((p) =>
        searchGoogleBooks(`${p.title} ${p.author}`, signal, {
          maxResults: 3,
          langRestrict: 'tr',
          printType: 'books',
        }),
      ),
    );
    const pool: Book[] = [];
    for (const res of settled) {
      if (res.status === 'fulfilled' && res.value.length > 0) {
        pool.push(...res.value);
      }
    }
    const curated = curateSimilarBooks(book, pool, 8);
    if (curated.length >= 3) {
      return curated;
    }
  }

  // Fallback: query by author and/or subject on Google Books, plus local session cache
  const primaryAuthor =
    book.authors[0] && book.authors[0] !== 'Bilinmeyen Yazar' ? book.authors[0] : '';
  const primarySubject = book.subjects?.[0] ?? '';
  const fallbackQueries = [
    primaryAuthor,
    primarySubject || 'edebiyat roman',
  ].filter(Boolean);

  const settled = await Promise.allSettled(
    fallbackQueries.map((q) =>
      searchGoogleBooks(q, signal, {
        maxResults: 20,
        langRestrict: 'tr',
        printType: 'books',
      }),
    ),
  );
  const pool: Book[] = [];
  for (const res of settled) {
    if (res.status === 'fulfilled') pool.push(...res.value);
  }
  const fromApi = curateSimilarBooks(book, pool, 8);
  if (fromApi.length >= 6) return fromApi;

  return curateSimilarBooks(book, [...pool, ...getAllCachedBooks()], 8);
}

/**
 * Fetch a single book's full details from Google Books API by volume ID
 * (accepts either `gb:<volumeId>` or raw `<volumeId>`).
 */
export async function getGoogleBookById(
  id: string,
  signal?: AbortSignal,
): Promise<Book | null> {
  const volumeId = stripGoogleBookPrefix(id).trim();
  if (!volumeId) return null;

  const apiKey = getGoogleBooksApiKey();
  const params = new URLSearchParams({ key: apiKey });

  const response = await fetch(
    `${GOOGLE_BOOKS_VOLUMES_ENDPOINT}/${encodeURIComponent(volumeId)}?${params.toString()}`,
    { signal },
  );

  if (response.status === 404) return null;
  if (!response.ok) {
    throw new BooksServiceError(
      `Google Books detay isteği başarısız (HTTP ${response.status})`,
      'HTTP_ERROR',
      response.status,
    );
  }

  const volume = (await response.json()) as GoogleBooksVolume;
  return mapGoogleVolumeToBook(volume);
}
