import { getAllCachedBooks } from '@/services/book-cache';
import {
  getGoogleBookById,
  isGoogleBookId,
  resolveLatestPublisherCover,
  searchGoogleBooks,
} from '@/services/booksService';
import {
  curateCategoryWithGemini,
  generateBookSummaryWithGemini,
} from '@/services/gemini-books';
import { curateCategoryRecommendations } from '@/services/okur-recommendation';
import type { Book } from '@/types/book';

export interface DiscoverCategory {
  id: string;
  label: string;
  /** Focused Google Books queries combined to build a clean candidate pool. */
  queries: string[];
  langRestrict?: string;
  orderBy?: 'relevance' | 'newest';
}

/**
 * Discover categories powered exclusively by Google Books API (`booksService`)
 * and curated by `okur-recommendation.ts`.
 */
export const DISCOVER_CATEGORIES: DiscoverCategory[] = [
  {
    id: 'trending',
    label: 'Bu Hafta Popüler',
    queries: [
      'Sabahattin Ali Kürk Mantolu Madonna',
      'Oğuz Atay Tutunamayanlar',
      'Stefan Zweig Satranç',
      'George Orwell 1984',
      'Fyodor Dostoyevski Suç ve Ceza',
      'Zülfü Livaneli Serenad',
    ],
    langRestrict: 'tr',
    orderBy: 'relevance',
  },
  {
    id: 'new',
    label: 'Yeni Çıkanlar',
    queries: [
      'Can Yayınları roman',
      'Yapı Kredi Yayınları roman',
      'İthaki Yayınları roman',
      'İletişim Yayınları roman',
      'Everest Yayınları roman',
    ],
    langRestrict: 'tr',
    orderBy: 'newest',
  },
  {
    id: 'turkish',
    label: 'Türk Edebiyatı',
    queries: [
      'Sabahattin Ali',
      'Oğuz Atay',
      'Orhan Pamuk',
      'Ahmet Hamdi Tanpınar',
      'Yaşar Kemal',
      'Yusuf Atılgan',
      'Sait Faik Abasıyanık',
    ],
    langRestrict: 'tr',
  },
  {
    id: 'classics',
    label: 'Dünya Klasikleri',
    queries: [
      'Fyodor Dostoyevski',
      'Lev Tolstoy',
      'Franz Kafka',
      'Stefan Zweig',
      'George Orwell',
      'John Steinbeck',
      'Victor Hugo',
    ],
    langRestrict: 'tr',
  },
  {
    id: 'fantasy',
    label: 'Fantastik',
    queries: [
      'Tolkien Yüzüklerin Efendisi',
      'Ursula K. Le Guin Yerdeniz',
      'Brandon Sanderson',
      'Neil Gaiman',
      'Andrzej Sapkowski Witcher',
      'Patrick Rothfuss',
    ],
    langRestrict: 'tr',
  },
  {
    id: 'scifi',
    label: 'Bilim Kurgu',
    queries: [
      'Frank Herbert Dune',
      'Isaac Asimov Vakıf',
      'Ray Bradbury Fahrenheit 451',
      'Aldous Huxley Cesur Yeni Dünya',
      'Philip K. Dick',
      'Andy Weir Marslı',
    ],
    langRestrict: 'tr',
  },
  {
    id: 'mystery',
    label: 'Polisiye & Gerilim',
    queries: [
      'Agatha Christie',
      'Ahmet Ümit',
      'Arthur Conan Doyle Sherlock',
      'Jean-Christophe Grangé',
      'Tess Gerritsen',
      'Stephen King',
      'John Verdon',
      'Dan Brown',
    ],
    langRestrict: 'tr',
  },
  {
    id: 'psychology',
    label: 'Psikoloji',
    queries: [
      'Irvin D. Yalom',
      'Viktor Frankl İnsanın Anlam Arayışı',
      'Doğan Cüceloğlu',
      'Engin Geçtan',
      'Erich Fromm Sevme Sanatı',
      'Carl Gustav Jung',
    ],
    langRestrict: 'tr',
  },
  {
    id: 'philosophy',
    label: 'Felsefe',
    queries: [
      'Albert Camus Yabancı',
      'Friedrich Nietzsche Böyle Buyurdu Zerdüşt',
      'Marcus Aurelius Kendime Düşünceler',
      'Seneca',
      'Arthur Schopenhauer',
      'Jean-Paul Sartre',
    ],
    langRestrict: 'tr',
  },
  {
    id: 'history',
    label: 'Tarih',
    queries: [
      'İlber Ortaylı',
      'Halil İnalcık',
      'Yuval Noah Harari Sapiens',
      'Emrah Safa Gürkan',
      'Amin Maalouf',
      'Jared Diamond',
    ],
    langRestrict: 'tr',
  },
  {
    id: 'poetry',
    label: 'Şiir & Deneme',
    queries: [
      'Nâzım Hikmet',
      'Cemal Süreya',
      'Turgut Uyar',
      'Orhan Veli Kanık',
      'Özdemir Asaf',
      'Edip Cansever',
    ],
    langRestrict: 'tr',
  },
  {
    id: 'short_stories',
    label: 'Öykü',
    queries: [
      'Sait Faik Abasıyanık',
      'Anton Çehov öykü',
      'Sabahattin Ali Değirmen',
      'Jorge Luis Borges',
      'Tomris Uyar',
      'Memduh Şevket Esendal',
    ],
    langRestrict: 'tr',
  },
  {
    id: 'romance',
    label: 'Aşk & Romantik',
    queries: [
      'Jane Austen Aşk ve Gurur',
      'Charlotte Bronte Jane Eyre',
      'Emily Bronte Uğultulu Tepeler',
      'Sally Rooney Normal İnsanlar',
      'Jojo Moyes',
      'Elif Şafak Aşk',
    ],
    langRestrict: 'tr',
  },
  {
    id: 'biography',
    label: 'Anı & Biyografi',
    queries: [
      'Stefan Zweig Dünün Dünyası',
      'Mina Urgan Bir Dinozorun Anıları',
      'Falih Rıfkı Atay Zeytindağı',
      'Walter Isaacson',
      'Anne Frank Hatıra Defteri',
      'Stefan Zweig Marie Antoinette',
    ],
    langRestrict: 'tr',
  },
];

export type CategoryId = (typeof DISCOVER_CATEGORIES)[number]['id'];

const categoryCache = new Map<string, Book[]>();

export async function fetchCategoryBooks(
  categoryOrId: DiscoverCategory | CategoryId,
  optionsOrSignal?: AbortSignal | { signal?: AbortSignal; force?: boolean },
): Promise<Book[]> {
  const category =
    typeof categoryOrId === 'string'
      ? (DISCOVER_CATEGORIES.find((c) => c.id === categoryOrId) ?? DISCOVER_CATEGORIES[0])
      : categoryOrId;

  const isAbortSignal =
    optionsOrSignal && typeof (optionsOrSignal as AbortSignal).aborted === 'boolean';
  const signal = isAbortSignal
    ? (optionsOrSignal as AbortSignal)
    : (optionsOrSignal as { signal?: AbortSignal } | undefined)?.signal;
  const force = isAbortSignal
    ? false
    : Boolean((optionsOrSignal as { force?: boolean } | undefined)?.force);

  const cached = !force ? categoryCache.get(category.id) : undefined;
  if (cached && cached.length > 0) return cached;

  // Fetch in gentle pairs to avoid triggering Google Books rate limits (429)
  const rawBooks: Book[] = [];
  let lastError: unknown;
  for (let i = 0; i < category.queries.length; i += 2) {
    if (signal?.aborted) break;
    const batch = category.queries.slice(i, i + 2);
    const settled = await Promise.allSettled(
      batch.map((q) =>
        searchGoogleBooks(q, signal, {
          maxResults: 20,
          langRestrict: category.langRestrict,
          orderBy: category.orderBy,
          printType: 'books',
        }),
      ),
    );
    for (const res of settled) {
      if (res.status === 'fulfilled') {
        rawBooks.push(...res.value);
      } else {
        lastError = res.reason;
      }
    }
    const preCheck = curateCategoryRecommendations(category.id, rawBooks, {
      limit: 20,
      maxPerAuthor: 2,
    });
    if (preCheck.length >= 12) break;
  }

  // Ensure at least 12 curated books (minimum 2 full rows)
  let preCurated = curateCategoryRecommendations(category.id, rawBooks, {
    limit: 24,
    maxPerAuthor: 2,
    shuffleTop: force,
  });

  if (preCurated.length < 12 && !signal?.aborted) {
    try {
      const extra = await searchGoogleBooks('edebiyat roman', signal, {
        maxResults: 25,
        langRestrict: 'tr',
        printType: 'books',
      });
      rawBooks.push(...extra);
    } catch {
      // Ignore extra fallback failure; session cache below can still supplement
    }
    rawBooks.push(...getAllCachedBooks());
    preCurated = curateCategoryRecommendations(category.id, rawBooks, {
      limit: 24,
      maxPerAuthor: 2,
      shuffleTop: force,
    });
    if (preCurated.length < 12) {
      preCurated = curateCategoryRecommendations(category.id, rawBooks, {
        limit: 24,
        maxPerAuthor: 4,
        shuffleTop: force,
      });
    }
  }

  // Fallback to already-cached session books if Google Books temporarily rate-limits
  if (rawBooks.length === 0) {
    const sessionPool = getAllCachedBooks();
    if (sessionPool.length > 0) {
      const fromSession = curateCategoryRecommendations(category.id, sessionPool, {
        limit: 20,
        maxPerAuthor: 4,
        shuffleTop: force,
      });
      if (fromSession.length > 0) return fromSession;
    }
    if (lastError) throw lastError;
  }

  const curated = await curateCategoryWithGemini(category.id, category.label, preCurated, {
    force,
    signal,
  });

  if (curated.length > 0) {
    categoryCache.set(category.id, curated);
  }
  return curated;
}

export async function searchBooks(query: string, signal?: AbortSignal): Promise<Book[]> {
  return searchGoogleBooks(query, signal, { maxResults: 25, printType: 'books' });
}

export function isUsableContentDescription(text?: string): boolean {
  if (!text) return false;
  const trimmed = text.trim();
  if (trimmed.length < 35) return false;
  if (/^(contains|includes|table of contents|bibliography)\b/i.test(trimmed)) return false;
  return true;
}

export interface BookDetailsResult {
  description?: string;
  descriptionLang?: 'tr' | 'en';
  subjects?: string[];
  publisher?: string;
  pageCount?: number;
  publishedDate?: string;
  isbn?: string;
  coverUrl?: string;
}

/**
 * Fetches book details exclusively from Google Books API.
 * If a field is missing in Google Books, it is left undefined (no fallback to other book APIs).
 */
export async function getBookDetails(
  id: string,
  signal?: AbortSignal,
  options?: {
    editionKey?: string;
    language?: string;
    title?: string;
    authors?: string[];
    publishYear?: number;
    pageCount?: number;
    subjects?: string[];
    publisher?: string;
    description?: string;
  },
): Promise<BookDetailsResult> {
  if (!id) return {};

  const book = isGoogleBookId(id)
    ? await getGoogleBookById(id, signal)
    : await getGoogleBookById(id, signal);

  const title = book?.title ?? options?.title;
  const authors = book?.authors ?? options?.authors ?? ['Bilinmeyen Yazar'];
  const existingDescription = book?.description ?? options?.description;

  const [geminiSummary, latestCover] = await Promise.all([
    title
      ? generateBookSummaryWithGemini(
          {
            id,
            title,
            authors,
            publisher: book?.publisher ?? options?.publisher,
            publishYear: book?.publishYear ?? options?.publishYear,
            subjects: book?.subjects ?? options?.subjects,
            existingDescription,
          },
          signal,
        )
      : Promise.resolve(undefined),
    book
      ? resolveLatestPublisherCover(book, signal).catch(() => book.coverUrl)
      : Promise.resolve(undefined),
  ]);

  return {
    description: geminiSummary ?? existingDescription,
    descriptionLang: geminiSummary
      ? 'tr'
      : book?.language === 'tr'
        ? 'tr'
        : book?.language === 'en'
          ? 'en'
          : undefined,
    subjects: book?.subjects ?? options?.subjects,
    publisher: book?.publisher ?? options?.publisher,
    pageCount: book?.pageCount ?? options?.pageCount,
    publishedDate: book?.publishedDate,
    isbn: book?.isbn,
    coverUrl: latestCover ?? book?.coverUrl,
  };
}
