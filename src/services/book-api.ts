import { mapKnownSubjectsSync, translateSubjectsToTurkish } from '@/services/subjects-tr';
import { Book } from '@/types/book';
import { formatBookTitle } from '@/utils/format-title';

const OPEN_LIBRARY_BASE = 'https://openlibrary.org';
const COVERS_BASE = 'https://covers.openlibrary.org/b/id';
const ARCHIVE_BASE = 'https://archive.org';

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
  'publisher:("Yapı Kredi Yayınları" OR "Yapi Kredi Yayinlari" OR "Türkiye İş Bankası Kültür Yayınları" OR "İş Bankası Kültür Yayınları" OR "Is Bankasi Kultur Yayinlari" OR "Can Yayınları" OR "Can Yayinlari" OR "Can Sanat Yayınları" OR "İthaki Yayınları" OR "İletişim Yayınları" OR "Doğan Kitap" OR "Metis Yayınları" OR "Everest Yayınları" OR "Pegasus Yayınları" OR "Kronik Kitap" OR "Alfa Yayınları" OR "Domingo" OR "Timaş Yayınları" OR "Kırmızı Kedi" OR "Ayrıntı Yayınları" OR "Sel Yayıncılık" OR "April Yayıncılık" OR "Epsilon Yayınevi" OR "Dex Kitap" OR "Mundi" OR "Kolektif Kitap" OR "Tellekt" OR "Notos Kitap" OR "Jaguar Kitap" OR "Dedalus Kitap" OR "Holden Kitap" OR "Ketebe Yayınları" OR "Sia Kitap" OR "VakıfBank Kültür Yayınları")';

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
    query: `language:tur AND ${TURKISH_PUBLISHERS} AND first_publish_year:[2018 TO *]`,
    sort: 'readinglog',
  },
  {
    id: 'turkish',
    label: 'Türk Edebiyatı',
    kind: 'search',
    query:
      'language:tur AND author:("Sabahattin Ali" OR "Orhan Pamuk" OR "Yaşar Kemal" OR "Elif Şafak" OR "Ahmet Ümit" OR "Oğuz Atay" OR "Yusuf Atılgan" OR "Ahmet Hamdi Tanpınar" OR "Peyami Safa" OR "Aziz Nesin" OR "Zülfü Livaneli" OR "İhsan Oktay Anar" OR "Latife Tekin" OR "Sait Faik Abasıyanık" OR "Tezer Özlü" OR "Reşat Nuri Güntekin" OR "Halide Edib Adıvar" OR "Yakup Kadri Karaosmanoğlu" OR "Haldun Taner" OR "Adalet Ağaoğlu" OR "Hasan Ali Toptaş" OR "Hakan Günday" OR "Alper Canıgüz" OR "Emrah Serbes" OR "Murat Uyurkulak" OR "Barış Bıçakçı" OR "Ayfer Tunç" OR "Mine Söğüt" OR "Sevgi Soysal" OR "Füruzan" OR "Bilge Karasu" OR "Kemal Tahir" OR "Orhan Kemal" OR "Tarık Buğra")',
    sort: 'readinglog',
  },
  {
    id: 'classics',
    label: 'Dünya Klasikleri',
    kind: 'search',
    query:
      'language:tur AND author:("Fyodor Dostoevsky" OR "Leo Tolstoy" OR "Franz Kafka" OR "Stefan Zweig" OR "Victor Hugo" OR "George Orwell" OR "John Steinbeck" OR "Jack London" OR "Jane Austen" OR "Oscar Wilde" OR "Anton Chekhov" OR "Nikolai Gogol" OR "Ivan Turgenev" OR "Mikhail Bulgakov" OR "Charles Dickens" OR "Emily Brontë" OR "Charlotte Brontë" OR "Mary Shelley" OR "Hermann Hesse" OR "Thomas Mann" OR "Gabriel García Márquez" OR "Ernest Hemingway" OR "F. Scott Fitzgerald" OR "Alexandre Dumas" OR "Honoré de Balzac" OR "Gustave Flaubert" OR "Émile Zola" OR "Herman Melville" OR "Edgar Allan Poe" OR "Knut Hamsun" OR "José Saramago" OR "Italo Calvino" OR "Umberto Eco" OR "Haruki Murakami")',
    sort: 'readinglog',
  },
  {
    id: 'fantasy',
    label: 'Fantastik',
    kind: 'search',
    query:
      'language:tur AND author:("J. R. R. Tolkien" OR "J. K. Rowling" OR "George R. R. Martin" OR "Ursula K. Le Guin" OR "Brandon Sanderson" OR "Patrick Rothfuss" OR "Andrzej Sapkowski" OR "Neil Gaiman" OR "Leigh Bardugo" OR "Madeline Miller" OR "Sarah J. Maas" OR "Terry Pratchett" OR "Robin Hobb" OR "Joe Abercrombie" OR "R. F. Kuang" OR "V. E. Schwab" OR "Erin Morgenstern" OR "Susanna Clarke" OR "Robert Jordan" OR "Rick Riordan" OR "Philip Pullman" OR "Michael Ende")',
    sort: 'readinglog',
  },
  {
    id: 'scifi',
    label: 'Bilim Kurgu',
    kind: 'search',
    query:
      'language:tur AND author:("Frank Herbert" OR "Isaac Asimov" OR "Ray Bradbury" OR "Philip K. Dick" OR "Arthur C. Clarke" OR "Aldous Huxley" OR "Andy Weir" OR "Cixin Liu" OR "Douglas Adams" OR "Stanisław Lem" OR "H. G. Wells" OR "Jules Verne" OR "Yevgeny Zamyatin" OR "Kurt Vonnegut" OR "Dan Simmons" OR "Blake Crouch" OR "Ted Chiang" OR "Octavia E. Butler" OR "Neal Stephenson" OR "Adrian Tchaikovsky" OR "Arkady Strugatsky")',
    sort: 'readinglog',
  },
  {
    id: 'mystery',
    label: 'Polisiye & Gerilim',
    kind: 'search',
    query:
      'language:tur AND author:("Agatha Christie" OR "Arthur Conan Doyle" OR "Ahmet Ümit" OR "Jean-Christophe Grangé" OR "Tess Gerritsen" OR "Stieg Larsson" OR "Gillian Flynn" OR "Dan Brown" OR "Jo Nesbø" OR "Paula Hawkins" OR "Alex Michaelides" OR "Stephen King" OR "Georges Simenon" OR "Raymond Chandler" OR "Tana French" OR "Donato Carrisi" OR "Sebastian Fitzek" OR "Wulf Dorn" OR "John Verdon" OR "Harlan Coben" OR "Celil Oker")',
    sort: 'readinglog',
  },
  {
    id: 'psychology',
    label: 'Psikoloji',
    kind: 'search',
    query:
      'language:tur AND author:("Irvin D. Yalom" OR "Viktor Frankl" OR "Doğan Cüceloğlu" OR "Engin Geçtan" OR "Gülseren Budayıcıoğlu" OR "Sigmund Freud" OR "Carl Gustav Jung" OR "Erich Fromm" OR "Alfred Adler" OR "Daniel Kahneman" OR "Oliver Sacks" OR "Rollo May" OR "Karen Horney" OR "Mihaly Csikszentmihalyi" OR "Robert Sapolsky" OR "Kemal Sayar" OR "Nevzat Tarhan" OR "Bessel van der Kolk")',
    sort: 'readinglog',
  },
  {
    id: 'philosophy',
    label: 'Felsefe',
    kind: 'search',
    query:
      'language:tur AND author:("Albert Camus" OR "Friedrich Nietzsche" OR "Marcus Aurelius" OR "Jean-Paul Sartre" OR "Seneca" OR "Søren Kierkegaard" OR "Epictetus" OR "Simone de Beauvoir" OR "Arthur Schopenhauer" OR "Michel de Montaigne" OR "Plato" OR "Aristotle" OR "Immanuel Kant" OR "Baruch Spinoza" OR "Byung-Chul Han" OR "Slavoj Žižek" OR "Hannah Arendt" OR "Zygmunt Bauman" OR "Bertrand Russell" OR "Alain de Botton" OR "Emil Cioran" OR "Gilles Deleuze")',
    sort: 'readinglog',
  },
  {
    id: 'history',
    label: 'Tarih',
    kind: 'search',
    query:
      'language:tur AND author:("Yuval Noah Harari" OR "İlber Ortaylı" OR "Halil İnalcık" OR "Emrah Safa Gürkan" OR "Jared Diamond" OR "Celâl Şengör" OR "Peter Frankopan" OR "Mary Beard" OR "Amin Maalouf" OR "Stefan Zweig" OR "Eric Hobsbawm" OR "E. H. Carr" OR "Niall Ferguson" OR "Murat Bardakçı" OR "Zafer Toprak" OR "Şevket Süreyya Aydemir" OR "Fernand Braudel")',
    sort: 'readinglog',
  },
  {
    id: 'poetry',
    label: 'Şiir & Deneme',
    kind: 'search',
    query:
      'language:tur AND author:("Nâzım Hikmet" OR "Cemal Süreya" OR "Turgut Uyar" OR "Edip Cansever" OR "Orhan Veli Kanık" OR "Özdemir Asaf" OR "Didem Madak" OR "Attilâ İlhan" OR "Virginia Woolf" OR "Nilgün Marmara" OR "Birhan Keskin" OR "İsmet Özel" OR "Sezai Karakoç" OR "Ahmed Arif" OR "Behçet Necatigil" OR "Gülten Akın" OR "Fernando Pessoa" OR "Charles Bukowski" OR "Rainer Maria Rilke" OR "Pablo Neruda" OR "Furuğ Ferruhzad")',
    sort: 'readinglog',
  },
  {
    id: 'short_stories',
    label: 'Öykü',
    kind: 'search',
    query:
      'language:tur AND author:("Sait Faik Abasıyanık" OR "Sabahattin Ali" OR "Anton Chekhov" OR "Jorge Luis Borges" OR "Julio Cortázar" OR "Edgar Allan Poe" OR "Etgar Keret" OR "Raymond Carver" OR "Alice Munro" OR "Franz Kafka" OR "Memduh Şevket Esendal" OR "Tomris Uyar" OR "Vüs’at O. Bener" OR "Ferit Edgü" OR "Murathan Mungan")',
    sort: 'readinglog',
  },
  {
    id: 'romance',
    label: 'Aşk & Romantik',
    kind: 'search',
    query:
      'language:tur AND author:("Jane Austen" OR "Sally Rooney" OR "Jojo Moyes" OR "Elif Şafak" OR "Ahmet Altan" OR "Nicholas Sparks" OR "Taylor Jenkins Reid" OR "Emily Henry" OR "André Aciman" OR "David Nicholls" OR "Cecelia Ahern" OR "Colleen Hoover")',
    sort: 'readinglog',
  },
  {
    id: 'biography',
    label: 'Anı & Biyografi',
    kind: 'search',
    query:
      'language:tur AND author:("Walter Isaacson" OR "Stefan Zweig" OR "Mina Urgan" OR "Falih Rıfkı Atay" OR "Halide Edib Adıvar" OR "Michelle Obama" OR "Tara Westover" OR "Patti Smith" OR "Anne Frank" OR "Primo Levi" OR "Richard Feynman")',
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
function curate(books: Book[], limit = 45, strictTurkish = true): Book[] {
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

interface InternetArchiveDoc {
  identifier?: string;
  title?: string | string[];
  creator?: string | string[];
  date?: string | string[];
  subject?: string | string[];
  description?: string | string[];
}

const IA_SPAM_TITLE = /(dergisi|gazetesi|bülteni|bulteni|mecmuası|mecmuasi|ansiklopedisi|kataloğu|katalogu|arşivi|arsivi|kısım|kisim|cilt|sayı\s*\d+|pdf\s*arsivi)/i;

const IA_SUBJECT_BY_CATEGORY: Record<string, string> = {
  trending: '(subject:roman OR subject:edebiyat OR subject:fiction OR subject:novel)',
  new: '(subject:roman OR subject:edebiyat OR subject:fiction)',
  turkish: '(subject:"Turkish literature" OR subject:"Türk edebiyatı" OR subject:roman OR subject:edebiyat)',
  classics: '(subject:klasik OR subject:classics OR subject:literature OR subject:roman)',
  fantasy: '(subject:fantastik OR subject:fantasy OR subject:mitoloji)',
  scifi: '(subject:"science fiction" OR subject:"bilim kurgu" OR subject:distopya)',
  mystery: '(subject:polisiye OR subject:mystery OR subject:detective OR subject:gerilim)',
  psychology: '(subject:psikoloji OR subject:psychology)',
  philosophy: '(subject:felsefe OR subject:philosophy)',
  history: '(subject:tarih OR subject:history)',
  poetry: '(subject:şiir OR subject:siir OR subject:poetry OR subject:deneme)',
  short_stories: '(subject:öykü OR subject:oyku OR subject:hikaye OR subject:"short stories")',
  romance: '(subject:aşk OR subject:ask OR subject:romance)',
  biography: '(subject:biyografi OR subject:anı OR subject:ani OR subject:biography)',
};

function firstStr(val: string | string[] | undefined): string {
  if (!val) return '';
  return (Array.isArray(val) ? val[0] : val) ?? '';
}

function listStr(val: string | string[] | undefined): string[] {
  if (!val) return [];
  return (Array.isArray(val) ? val : [val]).map((s) => s.trim()).filter(Boolean);
}

function mapIaDocToBook(doc: InternetArchiveDoc): Book | null {
  const identifier = doc.identifier?.trim();
  const rawTitle = firstStr(doc.title).trim();
  const rawAuthor = firstStr(doc.creator).trim();
  if (!identifier || !rawTitle || !rawAuthor) return null;
  if (IA_SPAM_TITLE.test(rawTitle) || rawTitle.length > 90) return null;

  const yearMatch = firstStr(doc.date).match(/\b(1[5-9]\d{2}|20[0-2]\d)\b/);
  const publishYear = yearMatch ? Number(yearMatch[1]) : undefined;
  const subjects = listStr(doc.subject).slice(0, 8);
  const title = formatBookTitle(rawTitle, 'tur');

  const book: Book = {
    id: `ia_${identifier}`,
    title,
    authors: [rawAuthor],
    publishYear,
    coverUrl: `${ARCHIVE_BASE}/services/img/${encodeURIComponent(identifier)}`,
    subjects: mapKnownSubjectsSync(subjects),
    language: 'tur',
  };
  return isDisplayable(book) ? book : null;
}

async function searchInternetArchiveBooks(
  query: string,
  rows = 24,
  page = 1,
  signal?: AbortSignal
): Promise<Book[]> {
  try {
    const clean = query.replace(/[()"]/g, ' ').trim();
    if (!clean) return [];
    const iaQuery = `mediatype:texts AND (language:Turkish OR language:tur) AND (${clean}) -title:(dergisi OR gazetesi OR ansiklopedisi OR arsivi)`;
    const params = new URLSearchParams({
      q: iaQuery,
      rows: String(rows),
      page: String(page),
      output: 'json',
    });
    for (const f of ['identifier', 'title', 'creator', 'date', 'subject']) {
      params.append('fl[]', f);
    }
    params.append('sort[]', 'downloads desc');

    const data = await fetchJson<{ response?: { docs?: InternetArchiveDoc[] } }>(
      `${ARCHIVE_BASE}/advancedsearch.php?${params.toString()}`,
      signal
    );
    return (data.response?.docs ?? [])
      .map(mapIaDocToBook)
      .filter((b): b is Book => Boolean(b));
  } catch {
    return [];
  }
}

async function fetchInternetArchiveCategoryBooks(
  categoryId: string,
  page = 1,
  signal?: AbortSignal
): Promise<Book[]> {
  try {
    const subj = IA_SUBJECT_BY_CATEGORY[categoryId] ?? IA_SUBJECT_BY_CATEGORY.trending;
    const iaQuery = `mediatype:texts AND (language:Turkish OR language:tur) AND ${subj} -title:(dergisi OR gazetesi OR ansiklopedisi OR arsivi)`;
    const params = new URLSearchParams({
      q: iaQuery,
      rows: '40',
      page: String(page),
      output: 'json',
    });
    for (const f of ['identifier', 'title', 'creator', 'date', 'subject']) {
      params.append('fl[]', f);
    }
    params.append('sort[]', page % 2 === 0 ? 'publicdate desc' : 'downloads desc');

    const data = await fetchJson<{ response?: { docs?: InternetArchiveDoc[] } }>(
      `${ARCHIVE_BASE}/advancedsearch.php?${params.toString()}`,
      signal
    );
    return (data.response?.docs ?? [])
      .map(mapIaDocToBook)
      .filter((b): b is Book => Boolean(b));
  } catch {
    return [];
  }
}

/**
 * Search bar: queries Open Library AND Internet Archive in parallel for a rich Turkish & world pool.
 */
export async function searchBooks(query: string, signal?: AbortSignal): Promise<Book[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const isExplicitEnglish = looksEnglishTitle(trimmed);
  const olUrl = `${OPEN_LIBRARY_BASE}/search.json?q=${encodeURIComponent(trimmed)}&limit=36&fields=${SEARCH_FIELDS}`;

  const [olRes, iaRes] = await Promise.allSettled([
    fetchJson<{ docs?: OpenLibrarySearchDoc[] }>(olUrl, signal),
    isExplicitEnglish ? Promise.resolve([] as Book[]) : searchInternetArchiveBooks(trimmed, 24, 1, signal),
  ]);

  const olBooks =
    olRes.status === 'fulfilled'
      ? (olRes.value.docs ?? [])
          .filter((d) => d.title && d.key)
          .map((d) => {
            if (!isExplicitEnglish) {
              const trEdition = pickEdition(d, 'turkish');
              if (trEdition) return mapDocToBook(d, 'turkish');
            }
            return mapDocToBook(d, 'typed');
          })
      : [];

  const iaBooks = iaRes.status === 'fulfilled' ? iaRes.value : [];

  const seen = new Set<string>();
  const combined: Book[] = [];
  for (const b of [...olBooks, ...iaBooks]) {
    const k = fold(b.title);
    if (seen.has(k)) continue;
    seen.add(k);
    combined.push(b);
  }
  return combined.sort((a, b) => Number(Boolean(b.coverId || b.coverUrl)) - Number(Boolean(a.coverId || a.coverUrl)));
}

const CATEGORY_TTL_MS = 10 * 60 * 1000;
const categoryCache = new Map<string, { at: number; books: Book[] }>();
const categoryRefreshPage = new Map<string, number>();

/** Live Turkish-edition books for a discover category (Open Library + Internet Archive merged). */
export async function fetchCategoryBooks(
  category: DiscoverCategory,
  options: { force?: boolean; signal?: AbortSignal } = {}
): Promise<Book[]> {
  const cached = categoryCache.get(category.id);
  if (!options.force && cached && Date.now() - cached.at < CATEGORY_TTL_MS) {
    return cached.books;
  }

  // Advance page on manual refresh so the user sees fresh books instead of identical results
  const nextPage = options.force ? ((categoryRefreshPage.get(category.id) ?? 1) % 5) + 1 : 1;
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
    const sort = nextPage % 2 === 0 ? 'editions' : (category.sort ?? 'readinglog');
    const url =
      `${OPEN_LIBRARY_BASE}/search.json?q=${encodeURIComponent(category.query ?? '')}` +
      `&sort=${sort}&limit=100&page=${nextPage}&fields=${SEARCH_FIELDS}`;

    const [olRes, iaRes] = await Promise.allSettled([
      fetchJson<{ docs?: OpenLibrarySearchDoc[] }>(url, options.signal),
      fetchInternetArchiveCategoryBooks(category.id, nextPage, options.signal),
    ]);

    const olBooks =
      olRes.status === 'fulfilled'
        ? curate(
            (olRes.value.docs ?? []).filter((d) => d.title && d.key).map((d) => mapDocToBook(d, 'turkish')),
            45
          )
        : [];
    const iaBooks = iaRes.status === 'fulfilled' ? iaRes.value : [];

    // Interleave Open Library & Internet Archive books so both sources shine and top results vary
    const merged: Book[] = [];
    const seen = new Set<string>();
    const maxLen = Math.max(olBooks.length, iaBooks.length);
    for (let i = 0; i < maxLen; i += 1) {
      for (const candidate of [olBooks[i], iaBooks[i]]) {
        if (!candidate) continue;
        const k = fold(candidate.title);
        if (seen.has(k)) continue;
        seen.add(k);
        merged.push(candidate);
      }
    }
    books = merged.slice(0, 60);

    // If a deeper page had too few Turkish covers, fall back to page 1 with a rotated slice
    if (books.length < 10 && nextPage > 1) {
      categoryRefreshPage.set(category.id, 1);
      const fallbackUrl =
        `${OPEN_LIBRARY_BASE}/search.json?q=${encodeURIComponent(category.query ?? '')}` +
        `&sort=${category.sort ?? 'readinglog'}&limit=100&page=1&fields=${SEARCH_FIELDS}`;
      const fbData = await fetchJson<{ docs?: OpenLibrarySearchDoc[] }>(fallbackUrl, options.signal);
      const all = curate(
        (fbData.docs ?? []).filter((d) => d.title && d.key).map((d) => mapDocToBook(d, 'turkish')),
        60
      );
      if (all.length > 25) {
        const shift = (nextPage * 9) % all.length;
        books = [...all.slice(shift), ...all.slice(0, shift)].slice(0, 45);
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

  for (const country of ['tr', 'us'] as const) {
    for (const q of queries) {
      if (signal?.aborted) return undefined;
      try {
        const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=ebook&country=${country}&limit=5`;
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
  }
  return undefined;
}

async function fetchGoogleBooksDescription(
  title: string,
  firstAuthor?: string,
  signal?: AbortSignal
): Promise<string | undefined> {
  if (signal?.aborted) return undefined;
  try {
    const q = firstAuthor ? `intitle:${title} inauthor:${firstAuthor}` : `intitle:${title}`;
    const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=5`;
    const res = await fetch(url, { signal });
    if (!res.ok) return undefined;
    const data = (await res.json()) as {
      items?: { volumeInfo?: { title?: string; authors?: string[]; description?: string } }[];
    };
    const titleFold = fold(title);
    const authorLast = firstAuthor ? fold(firstAuthor.trim().split(/\s+/).slice(-1)[0] ?? '') : '';
    for (const item of data.items ?? []) {
      const vi = item.volumeInfo;
      const desc = vi?.description ? stripHtml(vi.description) : '';
      if (desc.length < 40) continue;
      const vt = fold(vi?.title ?? '');
      if (!vt || (!vt.includes(titleFold) && !titleFold.includes(vt))) continue;
      if (authorLast && !(vi?.authors ?? []).some((a) => fold(a).includes(authorLast))) continue;
      return desc;
    }
  } catch {
    // Ignore 429 / network errors
  }
  return undefined;
}

async function fetchGeminiContentSummary(
  title: string,
  authors: string[],
  subjects?: string[],
  signal?: AbortSignal
): Promise<string | undefined> {
  const apiKey = (process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '').trim();
  if (!apiKey || apiKey.includes('YOUR-') || signal?.aborted) return undefined;

  const authorText = authors.filter((a) => a && a !== 'Bilinmeyen Yazar').join(', ');
  const subjectText = subjects?.length ? ` Konu etiketleri: ${subjects.slice(0, 5).join(', ')}.` : '';
  const prompt =
    `Kitap: "${title}"${authorText ? ` — Yazar: ${authorText}` : ''}.${subjectText}\n` +
    'Bu kitabın içeriğini, konusunu, ana temasını ve okura ne anlattığını 2-3 akıcı Türkçe cümleyle özetle. ' +
    'Basım yılı, sayfa sayısı veya yayınevi gibi kuru künye bilgisi YAZMA; sadece kitabın içeriğine odaklan. ' +
    'Eğer bu eseri kesin olarak bilmiyorsan uydurma, yalnızca BILMIYORUM yaz.';

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.25, maxOutputTokens: 240 },
        }),
      }
    );
    if (!res.ok) return undefined;
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text || text.length < 30 || /BILMIYORUM/i.test(text)) return undefined;
    return text;
  } catch {
    return undefined;
  }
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

const JUNK_DESC_PATTERN =
  /^(source title|original title|cover title|title on cover|spine title|uniform title|translation of|translated from|first published|originally published|reprint\.|includes bibliographical|includes index|bibliography:|text in |in turkish|turkish edition|digitized by|scanned by|uploaded by|electronic reproduction|print version|addeddate|identifier|ocr |isbn\b|lccn\b|\d+\s*(p\.|pages|sayfa)\b)/i;

export function isUsableContentDescription(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const cleaned = cleanDescription(raw);
  if (cleaned.length < 45) return false;
  if (JUNK_DESC_PATTERN.test(cleaned)) return false;
  if (/tarafından kaleme alınmış.*yayımlanmış bir eserdir/i.test(cleaned)) return false;
  if (
    cleaned.length < 130 &&
    /\b(source title|original title|cover title|turkish edition|english edition|includes bibliographical|translated from)\b/i.test(
      cleaned
    )
  ) {
    return false;
  }
  return true;
}

function buildFallbackTurkishSummary(options: BookDetailsOptions, subjects?: string[]): string {
  const title = options.title?.trim() ? formatBookTitle(options.title, options.language) : 'Bu eser';
  const tags = (subjects ?? options.subjects ?? []).slice(0, 4).filter(Boolean);
  if (tags.length > 0) {
    return `${title}; ${tags.join(', ')} temaları etrafında şekillenen bir eserdir.`;
  }
  return `${title} için henüz detaylı içerik özeti bulunamadı.`;
}

export async function getBookDetails(
  workId: string,
  signal?: AbortSignal,
  options: BookDetailsOptions = {}
): Promise<BookDetailsResult> {
  if (!workId) return {};

  const cacheKey = `${workId}:${options.editionKey ?? ''}:${options.language ?? ''}`;
  const cached = detailsCache.get(cacheKey);
  if (cached) return cached;

  let raw: string | undefined;
  let rawSubjects: string[] | undefined = options.subjects;
  let workTitle: string | undefined;

  // Layer 1a: Internet Archive metadata
  if (workId.startsWith('ia_')) {
    try {
      const identifier = workId.slice(3);
      const res = await fetch(`${ARCHIVE_BASE}/metadata/${encodeURIComponent(identifier)}/metadata`, { signal });
      if (res.ok) {
        const meta = (await res.json()) as { result?: { description?: unknown; subject?: unknown; title?: unknown } };
        const resObj = meta.result;
        if (resObj) {
          const d = readTextField(resObj.description);
          const stripped = d ? d.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '';
          if (isUsableContentDescription(stripped)) raw = stripped;
          const subjList = listStr(resObj.subject as string | string[] | undefined);
          if (subjList.length) rawSubjects = subjList.slice(0, 12);
          if (typeof resObj.title === 'string') workTitle = resObj.title.trim();
        }
      }
    } catch {
      if (signal?.aborted) return {};
    }
  }

  // Layer 1a-OL: Selected edition on Open Library
  if (!workId.startsWith('ia_') && !workId.startsWith('local_') && options.editionKey) {
    try {
      const res = await fetch(`${OPEN_LIBRARY_BASE}/books/${encodeURIComponent(options.editionKey)}.json`, {
        signal,
      });
      if (res.ok) {
        const ed = (await res.json()) as { description?: unknown; notes?: unknown };
        const desc = readTextField(ed.description);
        if (isUsableContentDescription(desc)) {
          raw = desc;
        } else {
          const notes = readTextField(ed.notes);
          if (isUsableContentDescription(notes)) raw = notes;
        }
      }
    } catch {
      if (signal?.aborted) return {};
    }
  }

  // Layer 1b: Open Library work record
  if (!workId.startsWith('ia_') && !workId.startsWith('local_')) {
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
      if (!isUsableContentDescription(raw)) {
        const workDesc = readTextField(data.description);
        const excerpt = readTextField(data.excerpts?.[0]?.excerpt);
        const firstSentence = readTextField(data.first_sentence);
        const candidate = [workDesc, excerpt, firstSentence].find((s) => isUsableContentDescription(s));
        if (candidate) raw = candidate;
      }
    }
  } catch {
    if (signal?.aborted) return {};
  }
  }

  // Layer 2: Other editions of the same Open Library work (preferring Turkish)
  if (!workId.startsWith('ia_') && !workId.startsWith('local_') && !isUsableContentDescription(raw) && !signal?.aborted) {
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
          if (isUsableContentDescription(d)) candidates.push(d);
          const n = readTextField(entry.notes);
          if (isUsableContentDescription(n)) candidates.push(n);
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
  if (!isUsableContentDescription(raw) && options.title && !signal?.aborted) {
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
          if (signal?.aborted || isUsableContentDescription(raw)) break;
          const sibId = normalizeWorkId(match.key);
          try {
            const wRes = await fetch(`${OPEN_LIBRARY_BASE}/works/${encodeURIComponent(sibId)}.json`, { signal });
            if (wRes.ok) {
              const wData = (await wRes.json()) as { description?: unknown };
              const wd = readTextField(wData.description);
              if (isUsableContentDescription(wd)) {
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
                if (isUsableContentDescription(edDesc)) {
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

  // Layer 4: Apple iTunes Books Search API (TR then US) & Google Books
  if (!isUsableContentDescription(raw) && options.title && !signal?.aborted) {
    const queries = [`${options.title}${firstAuthor ? ` ${firstAuthor}` : ''}`];
    const titlesToMatch = [options.title];
    if (workTitle && fold(workTitle) !== fold(options.title)) {
      queries.push(`${workTitle}${firstAuthor ? ` ${firstAuthor}` : ''}`);
      titlesToMatch.push(workTitle);
    }
    const itunesDesc = await fetchItunesBookDescription(queries, titlesToMatch, firstAuthor, signal);
    if (isUsableContentDescription(itunesDesc)) {
      raw = itunesDesc;
    } else {
      const gDesc = await fetchGoogleBooksDescription(options.title, firstAuthor, signal);
      if (isUsableContentDescription(gDesc)) raw = gDesc;
    }
  }

  // Layer 5: Wikipedia REST API (tr.wikipedia.org then en.wikipedia.org with strict title match)
  if (!isUsableContentDescription(raw) && options.title && !signal?.aborted) {
    const targets = [options.title, ...(workTitle ? [workTitle] : [])];
    const trQuery = `"${options.title}"${firstAuthor ? ` ${firstAuthor}` : ''}`;
    let wikiDesc = await fetchWikipediaSummary('tr', trQuery, targets, signal);
    if (!wikiDesc && !signal?.aborted) {
      wikiDesc = await fetchWikipediaSummary('tr', `${options.title}${firstAuthor ? ` ${firstAuthor}` : ''}`, targets, signal);
    }
    if (!wikiDesc && !signal?.aborted) {
      const enTitle = workTitle || options.title;
      const enQuery = `"${enTitle}"${firstAuthor ? ` ${firstAuthor}` : ''}`;
      wikiDesc = await fetchWikipediaSummary('en', enQuery, targets, signal);
    }
    if (isUsableContentDescription(wikiDesc)) raw = wikiDesc;
  }

  if (signal?.aborted) return {};

  const subjects = await translateSubjectsToTurkish(rawSubjects, signal, 6);
  if (signal?.aborted) return {};

  const original = isUsableContentDescription(raw) ? cleanDescription(raw) : undefined;
  let result: BookDetailsResult;

  if (original) {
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
    // Layer 5b: Gemini factual content summary (never dry metadata if avoidable)
    const aiSummary = options.title
      ? await fetchGeminiContentSummary(options.title, options.authors ?? [], subjects, signal)
      : undefined;
    if (aiSummary) {
      result = { description: aiSummary, descriptionLang: 'tr', subjects };
    } else {
      // Layer 6: Last-resort metadata summary fallback
      result = {
        description: buildFallbackTurkishSummary(options, subjects),
        descriptionLang: 'tr',
        subjects,
      };
    }
  }

  detailsCache.set(cacheKey, result);
  return result;
}

export { translateSubjectsToTurkish };
