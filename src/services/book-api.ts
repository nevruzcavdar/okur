import { mapKnownSubjectsSync, translateSubjectsToTurkish } from '@/services/subjects-tr';
import { Book } from '@/types/book';
import { formatBookTitle } from '@/utils/format-title';

const OPEN_LIBRARY_BASE = 'https://openlibrary.org';
const COVERS_BASE = 'https://covers.openlibrary.org/b/id';

const EDITION_FIELDS =
  'editions,editions.key,editions.title,editions.cover_i,editions.language,editions.publish_year,editions.publisher';
const SEARCH_FIELDS = `key,title,author_name,first_publish_year,cover_i,number_of_pages_median,subject,${EDITION_FIELDS}`;

export interface DiscoverCategory {
  id: string;
  label: string;
  /** `trending` = this week's trending works, resolved to their Turkish editions. */
  kind: 'trending' | 'search';
  query?: string;
  sort?: 'readinglog' | 'rating' | 'editions' | 'new';
}

const TURKISH_PUBLISHERS =
  'publisher:("Yapı Kredi Yayınları" OR "Yapi Kredi Yayinlari" OR "Türkiye İş Bankası Kültür Yayınları" OR "İş Bankası Kültür Yayınları" OR "Is Bankasi Kultur Yayinlari" OR "Can Yayınları" OR "Can Yayinlari" OR "Can Sanat Yayınları" OR "İthaki Yayınları" OR "İletişim Yayınları" OR "Doğan Kitap" OR "Metis Yayınları" OR "Everest Yayınları" OR "Pegasus Yayınları" OR "Kronik Kitap" OR "Alfa Yayınları" OR "Domingo" OR "Timaş Yayınları" OR "Kırmızı Kedi" OR "Ayrıntı Yayınları" OR "Sel Yayıncılık")';

/**
 * Discover lists are fetched live from Open Library and strictly resolved to TURKISH editions
 * (Turkish title + Turkish edition cover, rejecting mistagged English records). No bundled/mock books.
 */
export const DISCOVER_CATEGORIES: DiscoverCategory[] = [
  {
    id: 'trending',
    label: 'Bu Hafta Popüler',
    kind: 'search',
    query: `language:tur AND ${TURKISH_PUBLISHERS}`,
    sort: 'readinglog',
  },
  {
    id: 'new',
    label: 'Yeni Çıkanlar',
    kind: 'search',
    query: `language:tur AND ${TURKISH_PUBLISHERS} AND first_publish_year:[2019 TO *]`,
    sort: 'readinglog',
  },
  {
    id: 'turkish',
    label: 'Türk Edebiyatı',
    kind: 'search',
    query:
      'language:tur AND author:("Sabahattin Ali" OR "Orhan Pamuk" OR "Yaşar Kemal" OR "Elif Şafak" OR "Ahmet Ümit" OR "Oğuz Atay" OR "Yusuf Atılgan" OR "Ahmet Hamdi Tanpınar" OR "Peyami Safa" OR "Aziz Nesin" OR "Zülfü Livaneli" OR "İhsan Oktay Anar" OR "Latife Tekin" OR "Sait Faik Abasıyanık" OR "Tezer Özlü")',
    sort: 'readinglog',
  },
  {
    id: 'classics',
    label: 'Dünya Klasikleri',
    kind: 'search',
    query:
      'language:tur AND author:("Fyodor Dostoevsky" OR "Leo Tolstoy" OR "Franz Kafka" OR "Stefan Zweig" OR "Victor Hugo" OR "George Orwell" OR "John Steinbeck" OR "Jack London" OR "Jane Austen" OR "Oscar Wilde" OR "Anton Chekhov" OR "Nikolai Gogol")',
    sort: 'readinglog',
  },
  {
    id: 'fantasy',
    label: 'Fantastik',
    kind: 'search',
    query:
      'language:tur AND author:("J. R. R. Tolkien" OR "J. K. Rowling" OR "George R. R. Martin" OR "Ursula K. Le Guin" OR "Brandon Sanderson" OR "Patrick Rothfuss" OR "Andrzej Sapkowski" OR "Neil Gaiman" OR "Leigh Bardugo" OR "Madeline Miller" OR "Sarah J. Maas")',
    sort: 'readinglog',
  },
  {
    id: 'scifi',
    label: 'Bilim Kurgu',
    kind: 'search',
    query:
      'language:tur AND author:("Frank Herbert" OR "Isaac Asimov" OR "Ray Bradbury" OR "Philip K. Dick" OR "Arthur C. Clarke" OR "Aldous Huxley" OR "Andy Weir" OR "Cixin Liu" OR "Douglas Adams" OR "Stanisław Lem")',
    sort: 'readinglog',
  },
  {
    id: 'mystery',
    label: 'Polisiye',
    kind: 'search',
    query:
      'language:tur AND author:("Agatha Christie" OR "Arthur Conan Doyle" OR "Ahmet Ümit" OR "Jean-Christophe Grangé" OR "Tess Gerritsen" OR "Stieg Larsson" OR "Gillian Flynn" OR "Dan Brown" OR "Jo Nesbø" OR "Paula Hawkins" OR "Alex Michaelides")',
    sort: 'readinglog',
  },
  {
    id: 'psychology',
    label: 'Psikoloji',
    kind: 'search',
    query:
      'language:tur AND author:("Irvin D. Yalom" OR "Viktor Frankl" OR "Doğan Cüceloğlu" OR "Engin Geçtan" OR "Gülseren Budayıcıoğlu" OR "Sigmund Freud" OR "Carl Gustav Jung" OR "Erich Fromm" OR "Alfred Adler" OR "Daniel Kahneman")',
    sort: 'readinglog',
  },
  {
    id: 'philosophy',
    label: 'Felsefe',
    kind: 'search',
    query:
      'language:tur AND author:("Albert Camus" OR "Friedrich Nietzsche" OR "Marcus Aurelius" OR "Jean-Paul Sartre" OR "Seneca" OR "Søren Kierkegaard" OR "Epictetus" OR "Simone de Beauvoir" OR "Arthur Schopenhauer" OR "Michel de Montaigne")',
    sort: 'readinglog',
  },
  {
    id: 'history',
    label: 'Tarih',
    kind: 'search',
    query:
      'language:tur AND author:("Yuval Noah Harari" OR "İlber Ortaylı" OR "Halil İnalcık" OR "Emrah Safa Gürkan" OR "Jared Diamond" OR "Celâl Şengör" OR "Peter Frankopan" OR "Mary Beard")',
    sort: 'readinglog',
  },
  {
    id: 'poetry',
    label: 'Şiir & Deneme',
    kind: 'search',
    query:
      'language:tur AND author:("Nâzım Hikmet" OR "Cemal Süreya" OR "Turgut Uyar" OR "Edip Cansever" OR "Orhan Veli Kanık" OR "Özdemir Asaf" OR "Didem Madak" OR "Attilâ İlhan" OR "Virginia Woolf")',
    sort: 'readinglog',
  },
];

interface OpenLibraryEdition {
  key?: string;
  title?: string;
  cover_i?: number;
  language?: string[];
  publish_year?: number[];
  publisher?: string[];
}

interface OpenLibrarySearchDoc {
  key?: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  number_of_pages_median?: number;
  subject?: string[];
  editions?: { docs?: OpenLibraryEdition[] };
}

export function getCoverUrl(coverId?: number, size: 'M' | 'L' = 'L'): string | undefined {
  if (!coverId) return undefined;
  return `${COVERS_BASE}/${coverId}-${size}.jpg`;
}

function normalizeWorkId(key?: string): string {
  if (!key) return `local_${Math.random().toString(36).slice(2, 10)}`;
  return key.replace('/works/', '').replaceAll('/', '_');
}

const TURKISH_CHARS = /[ğüşıöçĞÜŞİÖÇ]/;

/** Detects English titles that were mistakenly tagged as `language: tur` on Open Library. */
const ENGLISH_TITLE_PATTERN =
  /\b(the|and|of|to|for|with|from|how|your|our|that|this|what|into|about|without|guide|edition|story|stories|tales|habits|build|break|changes|results|laws|power|book|books|complete|selected|collected|introduction|history|principles|notes|part|vol|little|great|dark|night|secret|secrets|house|girl|boy|king|queen|prince|princess|shadow|shadows|fire|blood|bone|star|stars|moon|heart|mind|soul|world|time|love|life|silent|patient|alchemist|atomic)\b/i;

function looksEnglishTitle(title: string): boolean {
  if (!title) return false;
  if (TURKISH_CHARS.test(title)) return false;
  return ENGLISH_TITLE_PATTERN.test(title);
}

/** Lower-cases and strips diacritics so "Kirmizi" and "Kırmızı" compare equal. */
function fold(text: string): string {
  return text
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

function cleanTitle(title: string): string {
  return title.replace(/\s+/g, ' ').replace(/[\s.:;,/]+$/, '').trim();
}

function languageOf(edition?: OpenLibraryEdition): string | undefined {
  const langs = edition?.language ?? [];
  if (langs.includes('tur')) return 'tur';
  if (langs.includes('eng')) return 'eng';
  return langs[0];
}

/** Tier-1 & Tier-2 Turkish publishers prioritized for editions, covers, and catalog curation. */
const TIER1_PUBLISHERS: { match: string; display: string }[] = [
  { match: 'yapikredi', display: 'Yapı Kredi Yayınları' },
  { match: 'isbankasi', display: 'İş Bankası Kültür Yayınları' },
  { match: 'canyayin', display: 'Can Yayınları' },
  { match: 'cansanat', display: 'Can Yayınları' },
];

const TIER2_PUBLISHERS: { match: string; display: string }[] = [
  { match: 'ithaki', display: 'İthaki Yayınları' },
  { match: 'iletisim', display: 'İletişim Yayınları' },
  { match: 'dogankitap', display: 'Doğan Kitap' },
  { match: 'metis', display: 'Metis Yayınları' },
  { match: 'everest', display: 'Everest Yayınları' },
  { match: 'pegasus', display: 'Pegasus Yayınları' },
  { match: 'kronik', display: 'Kronik Kitap' },
  { match: 'alfa', display: 'Alfa Yayınları' },
  { match: 'domingo', display: 'Domingo Yayınevi' },
  { match: 'timas', display: 'Timaş Yayınları' },
  { match: 'kirmizikedi', display: 'Kırmızı Kedi' },
  { match: 'ayrinti', display: 'Ayrıntı Yayınları' },
  { match: 'selyayin', display: 'Sel Yayıncılık' },
  { match: 'april', display: 'April Yayıncılık' },
  { match: 'siren', display: 'Siren Yayınları' },
  { match: 'marti', display: 'Martı Yayınları' },
  { match: 'epsilon', display: 'Epsilon Yayınevi' },
  { match: 'remzi', display: 'Remzi Kitabevi' },
  { match: 'altinkitap', display: 'Altın Kitaplar' },
];

function classifyTurkishPublisher(publishers?: string[]): { tier: number; display?: string } {
  if (!publishers?.length) return { tier: 0 };
  for (const raw of publishers) {
    const f = fold(raw);
    for (const p of TIER1_PUBLISHERS) {
      if (f.includes(p.match)) return { tier: 2, display: p.display };
    }
  }
  for (const raw of publishers) {
    const f = fold(raw);
    for (const p of TIER2_PUBLISHERS) {
      if (f.includes(p.match)) return { tier: 1, display: p.display };
    }
  }
  const clean = publishers[0]?.trim();
  return { tier: 0, display: clean ? formatBookTitle(clean, 'tur') : undefined };
}

/** Turkish mode: best Turkish-publisher edition with a cover. Typed mode: Turkish-publisher first unless English query. */
function pickEdition(
  doc: OpenLibrarySearchDoc,
  mode: 'turkish' | 'typed'
): OpenLibraryEdition | undefined {
  const editions = doc.editions?.docs ?? [];
  if (editions.length === 0) return undefined;

  if (mode === 'typed') {
    return editions.find((e) => e.cover_i) ?? editions[0];
  }

  const scored = editions
    .filter((e) => e.cover_i && e.title && e.language?.includes('tur') && !looksEnglishTitle(e.title))
    .map((e) => {
      const { tier: publisherTier } = classifyTurkishPublisher(e.publisher);
      const latestYear = e.publish_year?.length ? Math.max(...e.publish_year) : 0;
      const hasTrChars = e.title && TURKISH_CHARS.test(e.title) ? 1 : 0;
      return { e, publisherTier, latestYear, hasTrChars, coverId: e.cover_i ?? 0 };
    })
    .sort((a, b) => {
      // 1. Prioritize Tier-1 (Yapı Kredi, İş Bankası, Can) and Tier-2 (İthaki, İletişim, Doğan, Metis, etc.) Turkish publishers
      if (b.publisherTier !== a.publisherTier) return b.publisherTier - a.publisherTier;
      // 2. Prefer the most recent edition publish year
      if (b.latestYear !== a.latestYear) return b.latestYear - a.latestYear;
      // 3. Prefer higher cover_i (more recently uploaded cover)
      if (b.coverId !== a.coverId) return b.coverId - a.coverId;
      // 4. Prefer authentic Turkish diacritics in title
      return b.hasTrChars - a.hasTrChars;
    });
  return scored[0]?.e;
}

function mapDocToBook(doc: OpenLibrarySearchDoc, mode: 'turkish' | 'typed'): Book {
  const edition =
    mode === 'turkish'
      ? pickEdition(doc, 'turkish')
      : pickEdition(doc, 'typed');
  const workTitle = doc.title?.trim() ?? '';
  let title = edition?.title ? cleanTitle(edition.title) : cleanTitle(workTitle);
  // Prefer the work title when the edition is just an ASCII-folded copy ("Benim Adim Kirmizi").
  if (edition?.title && workTitle && fold(title) === fold(workTitle) && !TURKISH_CHARS.test(title)) {
    title = cleanTitle(workTitle);
  }

  const coverId = edition?.cover_i ?? (mode === 'typed' ? doc.cover_i : undefined);
  const lang = languageOf(edition);
  const formattedTitle = title ? formatBookTitle(title, lang) : '';
  const { display: publisher } = classifyTurkishPublisher(edition?.publisher);
  return {
    id: normalizeWorkId(doc.key),
    title: formattedTitle || 'İsimsiz Kitap',
    authors: doc.author_name?.length ? doc.author_name.slice(0, 3) : ['Bilinmeyen Yazar'],
    coverId,
    coverUrl: getCoverUrl(coverId, 'L'),
    publishYear: doc.first_publish_year,
    pageCount: doc.number_of_pages_median,
    subjects: mapKnownSubjectsSync(doc.subject, 6),
    editionKey: edition?.key?.replace('/books/', ''),
    publisher,
    language: lang,
  };
}

/** Latin letters (incl. Turkish and accented), digits, punctuation — rejects Cyrillic/CJK/Greek/etc. */
const LATIN_TEXT = /^[\p{Script=Latin}\p{N}\p{P}\p{S}\p{Z}]+$/u;

const MOJIBAKE_PATTERN = /[ÃÄÅ]/;

function isDisplayable(book: Book): boolean {
  if (MOJIBAKE_PATTERN.test(book.title) || MOJIBAKE_PATTERN.test(book.authors[0] ?? '')) {
    return false;
  }
  return LATIN_TEXT.test(book.title) && LATIN_TEXT.test(book.authors[0] ?? '');
}

/** Keep only books with a real cover and a readable Turkish title, de-duplicated by title. */
function curate(books: Book[], limit = 25, strictTurkish = true): Book[] {
  const seen = new Set<string>();
  const result: Book[] = [];
  for (const book of books) {
    if (!book.coverUrl || !isDisplayable(book)) continue;
    if (strictTurkish && looksEnglishTitle(book.title)) continue;
    const key = fold(book.title);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(book);
    if (result.length >= limit) break;
  }
  return result;
}

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`İstek başarısız (${response.status})`);
  }
  return (await response.json()) as T;
}

/**
 * Search bar: results follow what the user typed. An English title returns the English
 * edition (title + cover); a Turkish title returns the Turkish edition.
 */
export async function searchBooks(query: string, signal?: AbortSignal): Promise<Book[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const isExplicitEnglish = looksEnglishTitle(trimmed);
  const url = `${OPEN_LIBRARY_BASE}/search.json?q=${encodeURIComponent(trimmed)}&limit=24&fields=${SEARCH_FIELDS}`;
  const data = await fetchJson<{ docs?: OpenLibrarySearchDoc[] }>(url, signal);
  const docs = data.docs ?? [];

  const mapped = docs
    .filter((d) => d.title && d.key)
    .map((d) => {
      if (!isExplicitEnglish) {
        const trEdition = pickEdition(d, 'turkish');
        if (trEdition) return mapDocToBook(d, 'turkish');
      }
      return mapDocToBook(d, 'typed');
    });
  return mapped.sort((a, b) => Number(Boolean(b.coverId)) - Number(Boolean(a.coverId)));
}

const CATEGORY_TTL_MS = 10 * 60 * 1000;
const categoryCache = new Map<string, { at: number; books: Book[] }>();
const categoryRefreshPage = new Map<string, number>();

/** Live Turkish-edition books for a discover category (cached in memory for a few minutes). */
export async function fetchCategoryBooks(
  category: DiscoverCategory,
  options: { force?: boolean; signal?: AbortSignal } = {}
): Promise<Book[]> {
  const cached = categoryCache.get(category.id);
  if (!options.force && cached && Date.now() - cached.at < CATEGORY_TTL_MS) {
    return cached.books;
  }

  // Advance page on manual refresh so the user sees fresh books instead of identical results
  const nextPage = options.force ? ((categoryRefreshPage.get(category.id) ?? 1) % 3) + 1 : 1;
  if (options.force) {
    categoryRefreshPage.set(category.id, nextPage);
  }

  let books: Book[];
  if (category.kind === 'trending') {
    const trending = await fetchJson<{ works?: { key?: string }[] }>(
      `${OPEN_LIBRARY_BASE}/trending/weekly.json?limit=40`,
      options.signal
    );
    const keys = (trending.works ?? []).map((w) => w.key).filter((k): k is string => Boolean(k));
    if (keys.length === 0) return [];

    const q = `key:(${keys.map((k) => `"${k}"`).join(' OR ')}) AND language:tur`;
    const data = await fetchJson<{ docs?: OpenLibrarySearchDoc[] }>(
      `${OPEN_LIBRARY_BASE}/search.json?q=${encodeURIComponent(q)}&limit=40&fields=${SEARCH_FIELDS}`,
      options.signal
    );
    const order = new Map(keys.map((k, i) => [k, i]));
    const docs = (data.docs ?? [])
      .filter((d) => d.title && d.key)
      .sort((a, b) => (order.get(a.key!) ?? 999) - (order.get(b.key!) ?? 999));
    books = curate(docs.map((d) => mapDocToBook(d, 'turkish')));
  } else {
    const sort = category.sort ?? 'readinglog';
    const url =
      `${OPEN_LIBRARY_BASE}/search.json?q=${encodeURIComponent(category.query ?? '')}` +
      `&sort=${sort}&limit=75&page=${nextPage}&fields=${SEARCH_FIELDS}`;
    const data = await fetchJson<{ docs?: OpenLibrarySearchDoc[] }>(url, options.signal);
    books = curate(
      (data.docs ?? []).filter((d) => d.title && d.key).map((d) => mapDocToBook(d, 'turkish'))
    );
    // If a deeper page had too few Turkish covers, fall back to page 1 with a rotated slice
    if (books.length < 10 && nextPage > 1) {
      categoryRefreshPage.set(category.id, 1);
      const fallbackUrl =
        `${OPEN_LIBRARY_BASE}/search.json?q=${encodeURIComponent(category.query ?? '')}` +
        `&sort=${sort}&limit=75&page=1&fields=${SEARCH_FIELDS}`;
      const fbData = await fetchJson<{ docs?: OpenLibrarySearchDoc[] }>(fallbackUrl, options.signal);
      const all = curate(
        (fbData.docs ?? []).filter((d) => d.title && d.key).map((d) => mapDocToBook(d, 'turkish')),
        50
      );
      if (all.length > 25) {
        const shift = (nextPage * 7) % all.length;
        books = [...all.slice(shift), ...all.slice(0, shift)].slice(0, 25);
      } else {
        books = [...all].reverse();
      }
    }
  }

  if (books.length > 0) {
    categoryCache.set(category.id, { at: Date.now(), books });
  }
  return books;
}

/** Strips Open Library markdown noise (links, reference lists, "-----" extras). */
function cleanDescription(raw: string): string {
  let text = raw.replace(/\r/g, '');
  const divider = text.search(/\n-{3,}/);
  if (divider > 40) text = text.slice(0, divider);
  text = text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\(\[[^\]]*\]\[\d+\]\)/g, '')
    .replace(/\[([^\]]+)\]\[\d+\]/g, '$1')
    .replace(/^\[\d+\]:.*$/gm, '')
    .replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, '$1')
    .replace(/\n{3,}/g, '\n\n');
  return text.trim();
}

const TURKISH_HINT = /[ğüşıöçĞÜŞİÖÇ]/g;

function looksTurkish(text: string): boolean {
  const hits = text.match(TURKISH_HINT)?.length ?? 0;
  return hits / Math.max(text.length, 1) > 0.012;
}

/** Splits text into chunks <= max chars on sentence/paragraph boundaries. */
function chunkText(text: string, max = 450): string[] {
  const sentences = text.split(/(?<=[.!?…])\s+|\n+/).filter(Boolean);
  const chunks: string[] = [];
  let current = '';
  for (const sentence of sentences) {
    if (sentence.length > max) {
      if (current) chunks.push(current);
      current = '';
      for (let i = 0; i < sentence.length; i += max) chunks.push(sentence.slice(i, i + max));
      continue;
    }
    if ((current + ' ' + sentence).trim().length > max) {
      chunks.push(current);
      current = sentence;
    } else {
      current = (current + ' ' + sentence).trim();
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

const translationCache = new Map<string, string>();

async function translateChunk(chunk: string, signal?: AbortSignal): Promise<string> {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=autodetect|tr`;
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Çeviri başarısız (${response.status})`);
  const data = (await response.json()) as {
    responseStatus?: number | string;
    responseData?: { translatedText?: string };
  };
  const out = data.responseData?.translatedText;
  if (!out || Number(data.responseStatus) !== 200 || /MYMEMORY WARNING/i.test(out)) {
    throw new Error('Çeviri kotası doldu');
  }
  return out;
}

/** Translates an English description to Turkish (free MyMemory API); throws on failure. */
export async function translateToTurkish(text: string, signal?: AbortSignal): Promise<string> {
  const cached = translationCache.get(text);
  if (cached) return cached;

  // Keep requests small: translate roughly the first 1400 characters, ending on a sentence.
  let source = text;
  if (source.length > 1400) {
    const cut = source.slice(0, 1400);
    const lastStop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
    source = (lastStop > 400 ? cut.slice(0, lastStop + 1) : cut).trim() + ' …';
  }

  const parts = await Promise.all(chunkText(source).map((c) => translateChunk(c, signal)));
  const translated = parts.join(' ').replace(/\s+…$/, ' …').trim();
  translationCache.set(text, translated);
  return translated;
}

function stripHtml(raw: string): string {
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export interface BookDetailsOptions {
  editionKey?: string;
  language?: string;
  title?: string;
  authors?: string[];
  publishYear?: number;
  pageCount?: number;
  subjects?: string[];
}

export interface BookDetailsResult {
  description?: string;
  descriptionLang?: 'tr' | 'en';
  subjects?: string[];
}

const detailsCache = new Map<string, BookDetailsResult>();

function readTextField(value: unknown): string | undefined {
  if (typeof value === 'string') return value.trim() || undefined;
  if (value && typeof value === 'object' && typeof (value as { value?: unknown }).value === 'string') {
    return (value as { value: string }).value.trim() || undefined;
  }
  return undefined;
}

function isStrictWikiBookMatch(hitTitle: string, targets: string[]): boolean {
  const parenIdx = hitTitle.indexOf('(');
  const baseTitle = parenIdx > 0 ? hitTitle.slice(0, parenIdx) : hitTitle;
  const foldedHit = fold(hitTitle);
  const foldedBase = fold(baseTitle);
  return targets.some((t) => {
    const ft = fold(t);
    if (!ft) return false;
    return foldedHit === ft || (parenIdx > 0 && foldedBase === ft);
  });
}

async function fetchItunesBookDescription(
  queries: string[],
  titlesToMatch: string[],
  firstAuthor: string | undefined,
  signal?: AbortSignal
): Promise<string | undefined> {
  const foldedTitles = titlesToMatch.map(fold).filter(Boolean);
  const authorLastFold = firstAuthor
    ? fold(firstAuthor.trim().split(/\s+/).slice(-1)[0] ?? '')
    : '';

  for (const q of queries) {
    if (signal?.aborted) return undefined;
    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=ebook&country=us&limit=5`;
      const res = await fetch(url, { signal });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        results?: { trackName?: string; artistName?: string; description?: string }[];
      };
      for (const item of data.results ?? []) {
        const cleaned = item.description ? stripHtml(item.description) : '';
        if (cleaned.length < 40) continue;
        const foldedTrack = fold(item.trackName ?? '');
        const titleOk =
          foldedTrack.length > 0 &&
          foldedTitles.some((ft) => foldedTrack.includes(ft) || ft.includes(foldedTrack));
        if (!titleOk) continue;
        if (authorLastFold && !fold(item.artistName ?? '').includes(authorLastFold)) continue;
        return cleaned;
      }
    } catch {
      // Ignore network/CORS errors in iTunes fallback
    }
  }
  return undefined;
}

async function fetchWikipediaSummary(
  lang: 'tr' | 'en',
  query: string,
  targets: string[],
  signal?: AbortSignal
): Promise<string | undefined> {
  if (signal?.aborted) return undefined;
  try {
    const searchUrl =
      `https://${lang}.wikipedia.org/w/api.php?action=query&list=search` +
      `&srsearch=${encodeURIComponent(query)}&srlimit=4&format=json&origin=*`;
    const searchRes = await fetch(searchUrl, { signal });
    if (!searchRes.ok) return undefined;
    const searchData = (await searchRes.json()) as {
      query?: { search?: { title?: string }[] };
    };
    const hit = (searchData.query?.search ?? []).find(
      (h) => h.title && isStrictWikiBookMatch(h.title, targets)
    );
    if (!hit?.title || signal?.aborted) return undefined;

    const sumUrl = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(hit.title)}`;
    const sumRes = await fetch(sumUrl, { signal });
    if (!sumRes.ok) return undefined;
    const sumData = (await sumRes.json()) as { extract?: string };
    const extract = sumData.extract?.trim();
    return extract && extract.length >= 40 ? extract : undefined;
  } catch {
    return undefined;
  }
}

function buildFallbackTurkishSummary(options: BookDetailsOptions, subjects?: string[]): string {
  const title = options.title?.trim() ? formatBookTitle(options.title, options.language) : 'Bu Kitap';
  const validAuthors = (options.authors ?? []).filter(
    (a) => a && a.trim() && a !== 'Bilinmeyen Yazar'
  );
  const authorPart =
    validAuthors.length > 0 ? `${validAuthors.join(', ')} tarafından kaleme alınmış` : 'kaleme alınmış';
  const yearPart = options.publishYear
    ? ` ve ilk kez ${options.publishYear} yılında yayımlanmış`
    : '';
  const pagePart = options.pageCount ? ` Yaklaşık ${options.pageCount} sayfa uzunluğundadır.` : '';
  const tags = (subjects ?? options.subjects ?? []).slice(0, 4).filter(Boolean);
  const tagPart = tags.length > 0 ? ` Öne çıkan temalar: ${tags.join(', ')}.` : '';
  return `${title}, ${authorPart}${yearPart} bir eserdir.${pagePart}${tagPart}`;
}

export async function getBookDetails(
  workId: string,
  signal?: AbortSignal,
  options: BookDetailsOptions = {}
): Promise<BookDetailsResult> {
  if (!workId || workId.startsWith('local_')) {
    if (options.title) {
      return {
        description: buildFallbackTurkishSummary(options, options.subjects),
        descriptionLang: 'tr',
        subjects: options.subjects,
      };
    }
    return {};
  }

  const cacheKey = `${workId}:${options.editionKey ?? ''}:${options.language ?? ''}`;
  const cached = detailsCache.get(cacheKey);
  if (cached) return cached;

  let raw: string | undefined;
  let rawSubjects: string[] | undefined = options.subjects;
  let workTitle: string | undefined;

  // Layer 1a: Selected edition on Open Library
  if (options.editionKey) {
    try {
      const res = await fetch(`${OPEN_LIBRARY_BASE}/books/${encodeURIComponent(options.editionKey)}.json`, {
        signal,
      });
      if (res.ok) {
        const ed = (await res.json()) as { description?: unknown; notes?: unknown };
        raw = readTextField(ed.description);
        if (!raw || raw.length < 30) {
          const notes = readTextField(ed.notes);
          if (notes && notes.length >= 40) raw = notes;
        }
      }
    } catch {
      if (signal?.aborted) return {};
    }
  }

  // Layer 1b: Open Library work record
  try {
    const response = await fetch(`${OPEN_LIBRARY_BASE}/works/${encodeURIComponent(workId)}.json`, { signal });
    if (response.ok) {
      const data = (await response.json()) as {
        title?: string;
        description?: unknown;
        excerpts?: { excerpt?: unknown }[];
        first_sentence?: unknown;
        subjects?: string[];
      };
      if (data.subjects?.length) rawSubjects = data.subjects.slice(0, 18);
      if (data.title) workTitle = data.title.trim();
      if (!raw || raw.length < 30) {
        const workDesc = readTextField(data.description);
        const excerpt = readTextField(data.excerpts?.[0]?.excerpt);
        const firstSentence = readTextField(data.first_sentence);
        const candidate = [workDesc, excerpt, firstSentence].find((s) => s && s.length >= 30);
        if (candidate) raw = candidate;
      }
    }
  } catch {
    if (signal?.aborted) return {};
  }

  // Layer 2: Other editions of the same Open Library work (preferring Turkish)
  if ((!raw || raw.length < 30) && !signal?.aborted) {
    try {
      const edsRes = await fetch(
        `${OPEN_LIBRARY_BASE}/works/${encodeURIComponent(workId)}/editions.json?limit=15`,
        { signal }
      );
      if (edsRes.ok) {
        const edsData = (await edsRes.json()) as {
          entries?: { description?: unknown; notes?: unknown }[];
        };
        const candidates: string[] = [];
        for (const entry of edsData.entries ?? []) {
          const d = readTextField(entry.description);
          if (d && d.length >= 30) candidates.push(d);
          const n = readTextField(entry.notes);
          if (n && n.length >= 40) candidates.push(n);
        }
        const turkishPick = candidates.find((c) => looksTurkish(c));
        const longestPick = candidates.sort((a, b) => b.length - a.length)[0];
        if (turkishPick || longestPick) raw = turkishPick ?? longestPick;
      }
    } catch {
      if (signal?.aborted) return {};
    }
  }

  const firstAuthor = options.authors?.find((a) => a && a !== 'Bilinmeyen Yazar');

  // Layer 3: Duplicate / sibling works on Open Library (e.g. Delifişek duplicate entries)
  if ((!raw || raw.length < 30) && options.title && !signal?.aborted) {
    try {
      const sibUrl =
        `${OPEN_LIBRARY_BASE}/search.json?title=${encodeURIComponent(options.title)}` +
        (firstAuthor ? `&author=${encodeURIComponent(firstAuthor)}` : '') +
        '&limit=5&fields=key,title,editions,editions.key';
      const sibRes = await fetch(sibUrl, { signal });
      if (sibRes.ok) {
        const sibData = (await sibRes.json()) as {
          docs?: { key?: string; title?: string; editions?: { docs?: { key?: string }[] } }[];
        };
        const targetFold = fold(options.title);
        const matches = (sibData.docs ?? [])
          .filter((d) => {
            const sibId = d.key ? normalizeWorkId(d.key) : '';
            return sibId && sibId !== workId && d.title && fold(d.title) === targetFold;
          })
          .slice(0, 2);

        for (const match of matches) {
          if (signal?.aborted || (raw && raw.length >= 30)) break;
          const sibId = normalizeWorkId(match.key);
          try {
            const wRes = await fetch(`${OPEN_LIBRARY_BASE}/works/${encodeURIComponent(sibId)}.json`, { signal });
            if (wRes.ok) {
              const wData = (await wRes.json()) as { description?: unknown };
              const wd = readTextField(wData.description);
              if (wd && wd.length >= 30) {
                raw = wd;
                break;
              }
            }
            const firstEdKey = match.editions?.docs?.[0]?.key?.replace('/books/', '');
            if (firstEdKey) {
              const eRes = await fetch(`${OPEN_LIBRARY_BASE}/books/${encodeURIComponent(firstEdKey)}.json`, {
                signal,
              });
              if (eRes.ok) {
                const eData = (await eRes.json()) as { description?: unknown };
                const edDesc = readTextField(eData.description);
                if (edDesc && edDesc.length >= 30) {
                  raw = edDesc;
                  break;
                }
              }
            }
          } catch {
            // Continue to next sibling
          }
        }
      }
    } catch {
      if (signal?.aborted) return {};
    }
  }

  // Layer 4: Apple iTunes Books Search API
  if ((!raw || raw.length < 30) && options.title && !signal?.aborted) {
    const queries = [`${options.title}${firstAuthor ? ` ${firstAuthor}` : ''}`];
    const titlesToMatch = [options.title];
    if (workTitle && fold(workTitle) !== fold(options.title)) {
      queries.push(`${workTitle}${firstAuthor ? ` ${firstAuthor}` : ''}`);
      titlesToMatch.push(workTitle);
    }
    const itunesDesc = await fetchItunesBookDescription(queries, titlesToMatch, firstAuthor, signal);
    if (itunesDesc) raw = itunesDesc;
  }

  // Layer 5: Wikipedia REST API (tr.wikipedia.org then en.wikipedia.org with strict title match)
  if ((!raw || raw.length < 30) && options.title && !signal?.aborted) {
    const targets = [options.title, ...(workTitle ? [workTitle] : [])];
    const trQuery = `"${options.title}"${firstAuthor ? ` ${firstAuthor}` : ''}`;
    let wikiDesc = await fetchWikipediaSummary('tr', trQuery, targets, signal);
    if (!wikiDesc && !signal?.aborted) {
      const enTitle = workTitle || options.title;
      const enQuery = `"${enTitle}"${firstAuthor ? ` ${firstAuthor}` : ''}`;
      wikiDesc = await fetchWikipediaSummary('en', enQuery, targets, signal);
    }
    if (wikiDesc) raw = wikiDesc;
  }

  if (signal?.aborted) return {};

  const subjects = await translateSubjectsToTurkish(rawSubjects, signal, 6);
  if (signal?.aborted) return {};

  const original = raw ? cleanDescription(raw) : undefined;
  let result: BookDetailsResult;

  if (original && original.length >= 25) {
    if (looksTurkish(original)) {
      result = { description: original, descriptionLang: 'tr', subjects };
    } else if (options.language === 'eng') {
      result = { description: original, descriptionLang: 'en', subjects };
    } else {
      try {
        const description = await translateToTurkish(original, signal);
        result = { description, descriptionLang: 'tr', subjects };
      } catch {
        if (signal?.aborted) return { subjects };
        result = { description: original, descriptionLang: 'en', subjects };
      }
    }
  } else {
    // Layer 6: Guaranteed Turkish metadata summary fallback
    result = {
      description: buildFallbackTurkishSummary(options, subjects),
      descriptionLang: 'tr',
      subjects,
    };
  }

  detailsCache.set(cacheKey, result);
  return result;
}

export { translateSubjectsToTurkish };
