import type { Book } from '@/types/book';

/**
 * Okur Reading-Book Recommendation & Classification Engine
 *
 * Standalone algorithm designed exclusively for Google Books API results.
 * Filters out exam prep, question banks, textbooks, official/legal documents,
 * encyclopedias, indexes, magazines, academic/criticism studies, and low-quality
 * self-published spam, then scores and diversifies reading books for each
 * curated Okur Discover category.
 */

const NON_READING_TITLE_OR_DESC_PATTERNS: RegExp[] = [
  // Turkish exam prep & textbooks
  /\bsoru\s*bankas[ıi]\b/i,
  /\btest\s*kitab[ıi]\b/i,
  /\bdeneme\s*s[ıi]nav[ıi]?\b/i,
  /\b(tyt|ayt|yks|kpss|lgs|ales|dgs|yds|yökdil|yokdil|öabt|oabt|tus|dus)\b/i,
  /\bç[ıi]km[ıi]ş\s*sorular\b/i,
  /\bkonu\s*anlat[ıi]ml[ıi]\b/i,
  /\bçözümlü\s*(soru|test|deneme)\b/i,
  /\byaprak\s*test\b/i,
  /\bfasikül\b/i,
  /\bmüfredat\b/i,
  /\bders\s*kitab[ıi]\b/i,
  /\bçal[ıi]şma\s*kitab[ıi]\b/i,
  /\bs[ıi]nav[ıi]na\s*haz[ıi]rl[ıi]k\b/i,
  /\büniversiteye\s*haz[ıi]rl[ıi]k\b/i,
  // English exam prep & textbooks
  /\b(workbook|study\s*guide|exam\s*prep|test\s*prep|textbook|syllabus|lecture\s*notes)\b/i,
  // Official documents, laws, reports, manuals, theses
  /\bresmi\s*gazete\b/i,
  /\bmevzuat\b/i,
  /\byönetmelik\b/i,
  /\bgenelge\b/i,
  /\b(tbmm|tutanak|kalk[ıi]nma\s*plan[ıi]|faaliyet\s*raporu|istatistik\s*y[ıi]ll[ıi]ğ[ıi])\b/i,
  /\by[ıi]ll[ıi]k\s*rapor\b/i,
  /\bkullan[ıi]m\s*k[ıi]lavuzu\b/i,
  /\bteknik\s*şartname\b/i,
  /\b(doktora|yüksek\s*lisans)\s*tezi\b/i,
  /\b(annual\s*report|proceedings|symposium|gazette|statute|bibliography|catalog|directory)\b/i,
  // Encyclopedias, indexes, dictionaries, handbooks, magazines (note: avoid trailing \b after Turkish chars)
  /(?:^|\s)(ansiklopedi(?:si)?|encyclopedia|sözlü(?:k|ğü)|dictionary|yearbook|handbook|companion\s+to|atlas[ıi])(?=$|[\s.,:;!?)])/i,
  /(?:^|\s)(master\s*index|biography\s*index|complete\s*works\s*of)(?=$|[\s.,:;!?)])/i,
  /(?:^|\s)(dergi(?:si)?|magazine|say[ıi]\s*:|notos\s*öykü|varl[ıi]k\s*dergi|kitap-l[ıi]k)(?=$|[\s.,:;!?)])/i,
  /(?:^|\s)(ocak-şubat|mart-nisan|may[ıi]s-haziran|temmuz-ağustos|eylül-ekim|kas[ıi]m-aral[ıi]k)\s+\d{4}/i,
  // Secondary academic / literary criticism / symposiums / movie guides / activity books
  /(?:^|\s)(hayat[ıi],\s*sanat[ıi],\s*eseri|üzerine\s*incelemeler|üzerine\s*yaz[ıi]lar|karş[ıi]l[ıi]kl[ıi]\s*etkileşimi)/i,
  /(?:^|\s|:)(inceleme|insan\s+ve\s+eser|hayat[ıi]\s+hikâyeleri|romanlar[ıi]:\s*inceleme)(?=$|[\s.,:;!?)])/i,
  /(?:^|\s)(roman[ıi]nda\s+.*\s+imgesi|yönüyle\s+orhan\s+pamuk|eleştiri\s*günlüğü|roman\s*incelemesi)/i,
  /(?:^|\s)(sempozyum(?:u)?(?:\s*bildiri(?:leri)?)?|uluslararas[ıi]\s+.*\s+sempozyumu|romanlarda\s+kayg[ıi])/i,
  /(?:^|\s)(sözdizimi|kaynakça\s*denemesi|popüler\s*kültür\s*haritas[ıi]|100\s*büyük\s*romanc[ıi]|100\s*y[ıi]l[ıi]n\s*100)/i,
  /(?:^|\s)(turkish\s*books\s*pi|turkish\s*biographies|s[iİ]z\s*de\s*ba[şs]ar[ıi]l[ıi]\s*olab[iİ]l[iİ]rs[iİ]n[iİ]z)/i,
  /(?:^|\s)(activity\s*book|coloring\s*book|movie\s*guide|the\s+making\s+of|the\s+science\s+of|coastal\s+.*\s+management)/i,
  /(?:^|\s)(early\s+soap\s+opera|feminist\s+novel\?|on\s+stage,\s*\d{4})/i,
];

const NON_READING_CATEGORY_PATTERNS: RegExp[] = [
  /\bliterary\s*criticism\b/i,
  /\bstudy\s*aids?\b/i,
  /\beducation\b/i,
  /\breference\b/i,
  /\blaw\b/i,
  /\bmedical\b/i,
  /\bcomputers\b/i,
  /\bjuvenile\s*nonfiction\b/i,
];

const SPAM_OR_ACADEMIC_PUBLISHERS: string[] = [
  'books on demand',
  'bod – books on demand',
  'independently published',
  'hiperlink',
  'hiperyayın',
  'lap lambert',
  'createspace',
  'walter de gruyter',
  'gale cengage',
  'infobase publishing',
  'oxford university press',
  'cambridge university press',
  'princeton university press',
  'springer',
  'routledge',
  'palgrave',
  'grin verlag',
  'ashgate publishing',
  'mercer university press',
  'liverpool university press',
  'benbella books',
  'alpha & omega sapiens',
  'coles notes',
  'andrii ponomarenko',
  'bir milyar bilgili',
  'ekitap projesi',
  'cheapest books',
  'r technologies',
  'fatih büte',
  'ilbilge yayıncılık',
  'eğitim yayınevi',
  'kafekültür',
  'cinius yayınları',
  'lamure',
  'bestyle magazine',
];

const TRUSTED_LITERARY_PUBLISHERS: string[] = [
  'yapı kredi',
  'yapi kredi',
  'iş bankası',
  'is bankasi',
  'can yayın',
  'can yayin',
  'can sanat',
  'ithaki',
  'metis',
  'iletişim',
  'iletisim',
  'everest',
  'doğan kitap',
  'dogan kitap',
  'doğan yayınları',
  'ayrıntı',
  'ayrinti',
  'sel yayıncılık',
  'alfa',
  'kronik',
  'kırmızı kedi',
  'kirmizi kedi',
  'ketebe',
  'tellekt',
  'jaguar',
  'holden',
  'domingo',
  'kolektif',
  'april',
  'pegasus',
  'epsilon',
  'mundi',
  'dex',
  'remzi',
  'altın kitaplar',
  'inkılap',
  'bilgi yayınevi',
  'varlık yayınları',
  'özyürek',
  'salon yayınları',
];

interface CategoryProfile {
  keywords: string[];
  subjectHints: string[];
  authorHints: string[];
  preferRecentAfterYear?: number;
}

const CATEGORY_PROFILES: Record<string, CategoryProfile> = {
  trending: {
    keywords: ['roman', 'edebiyat', 'hikaye', 'öykü', 'klasik', 'bestseller'],
    subjectHints: ['fiction', 'literature', 'novel'],
    authorHints: ['sabahattin ali', 'orhan pamuk', 'stefan zweig', 'george orwell', 'fyodor dostoyevski'],
  },
  new: {
    keywords: ['roman', 'öykü', 'deneme', 'edebiyat'],
    subjectHints: ['fiction', 'literature'],
    authorHints: [],
    preferRecentAfterYear: 2018,
  },
  turkish: {
    keywords: ['türk edebiyatı', 'roman', 'öykü', 'anadolu', 'istanbul'],
    subjectHints: ['turkish', 'fiction', 'literature'],
    authorHints: [
      'sabahattin ali',
      'orhan pamuk',
      'yaşar kemal',
      'oğuz atay',
      'ahmet hamdi tanpınar',
      'elif şafak',
      'ahmet ümit',
      'yusuf atılgan',
      'sait faik',
      'peyami safa',
      'zülfü livaneli',
      'ihsan oktay anar',
      'tezer özlü',
      'reşat nuri',
      'halide edib',
    ],
  },
  classics: {
    keywords: ['klasik', 'roman', 'dünya klasikleri', 'classic'],
    subjectHints: ['classics', 'fiction', 'literature'],
    authorHints: [
      'dostoyevski',
      'dostoevsky',
      'tolstoy',
      'kafka',
      'stefan zweig',
      'victor hugo',
      'george orwell',
      'john steinbeck',
      'jack london',
      'jane austen',
      'oscar wilde',
      'çehov',
      'chekhov',
      'gogol',
      'charles dickens',
      'virginia woolf',
      'hermann hesse',
    ],
  },
  fantasy: {
    keywords: ['fantastik', 'büyü', 'ejderha', 'krallık', 'destan', 'fantasy', 'magic'],
    subjectHints: ['fantasy', 'epic', 'magic'],
    authorHints: [
      'tolkien',
      'ursula k. le guin',
      'ursula le guin',
      'brandon sanderson',
      'patrick rothfuss',
      'neil gaiman',
      'andrzej sapkowski',
      'george r. r. martin',
      'terry pratchett',
      'madeline miller',
    ],
  },
  scifi: {
    keywords: ['bilim kurgu', 'uzay', 'gelecek', 'distopya', 'yapay zeka', 'science fiction', 'sci-fi'],
    subjectHints: ['science fiction', 'dystopian', 'cyberpunk'],
    authorHints: [
      'frank herbert',
      'isaac asimov',
      'ray bradbury',
      'philip k. dick',
      'arthur c. clarke',
      'aldous huxley',
      'andy weir',
      'cixin liu',
      'douglas adams',
      'stanisław lem',
      'jules verne',
      'kurt vonnegut',
    ],
  },
  mystery: {
    keywords: ['polisiye', 'gerilim', 'cinayet', 'dedektif', 'gizem', 'suç', 'mystery', 'thriller'],
    subjectHints: ['mystery', 'thriller', 'detective', 'crime', 'suspense'],
    authorHints: [
      'agatha christie',
      'arthur conan doyle',
      'ahmet ümit',
      'jean-christophe grangé',
      'tess gerritsen',
      'stieg larsson',
      'stephen king',
      'dan brown',
      'gillian flynn',
      'jo nesbø',
    ],
  },
  psychology: {
    keywords: ['psikoloji', 'zihin', 'terapi', 'bilinç', 'duygu', 'davranış', 'psychology'],
    subjectHints: ['psychology', 'self-help', 'mental health'],
    authorHints: [
      'irvin yalom',
      'irvin d. yalom',
      'viktor frankl',
      'doğan cüceloğlu',
      'engin geçtan',
      'sigmund freud',
      'carl gustav jung',
      'erich fromm',
      'daniel kahneman',
      'oliver sacks',
    ],
  },
  philosophy: {
    keywords: ['felsefe', 'varoluş', 'etik', 'ahlak', 'stoacı', 'düşünce', 'philosophy'],
    subjectHints: ['philosophy', 'ethics', 'stoicism'],
    authorHints: [
      'albert camus',
      'nietzsche',
      'marcus aurelius',
      'seneca',
      'sartre',
      'kierkegaard',
      'epictetus',
      'epiktetos',
      'schopenhauer',
      'montaigne',
      'spinoza',
      'byung-chul han',
      'platon',
    ],
  },
  history: {
    keywords: ['tarih', 'imparatorluk', 'osmanlı', 'uygarlık', 'cumhuriyet', 'history'],
    subjectHints: ['history', 'civilization'],
    authorHints: [
      'ilber ortaylı',
      'halil inalcık',
      'yuval noah harari',
      'emrah safa gürkan',
      'amin maalouf',
      'jared diamond',
      'celâl şengör',
      'murat bardakçı',
    ],
  },
  poetry: {
    keywords: ['şiir', 'dizeler', 'deneme', 'mısra', 'antoloji', 'poetry', 'poems', 'essays'],
    subjectHints: ['poetry', 'essays'],
    authorHints: [
      'nazım hikmet',
      'nâzım hikmet',
      'cemal süreya',
      'turgut uyar',
      'edip cansever',
      'orhan veli',
      'özdemir asaf',
      'didem madak',
      'attilâ ilhan',
      'fernando pessoa',
      'rilke',
      'pablo neruda',
    ],
  },
  short_stories: {
    keywords: ['öykü', 'hikaye', 'hikâyeler', 'öyküler', 'short stories', 'stories'],
    subjectHints: ['short stories', 'fiction'],
    authorHints: [
      'sait faik',
      'sabahattin ali',
      'çehov',
      'chekhov',
      'borges',
      'cortázar',
      'alice munro',
      'raymond carver',
      'tomris uyar',
      'edgar allan poe',
    ],
  },
  romance: {
    keywords: ['aşk', 'romantik', 'sevgi', 'tutku', 'kalp', 'romance', 'love'],
    subjectHints: ['romance', 'love stories'],
    authorHints: [
      'jane austen',
      'sally rooney',
      'jojo moyes',
      'nicholas sparks',
      'andré aciman',
      'emily henry',
      'elif şafak',
    ],
  },
  biography: {
    keywords: ['biyografi', 'anı', 'hatıra', 'yaşam öyküsü', 'mektuplar', 'günlük', 'biography', 'memoir'],
    subjectHints: ['biography', 'autobiography', 'memoir'],
    authorHints: [
      'walter isaacson',
      'stefan zweig',
      'mina urgan',
      'falih rıfkı atay',
      'tara westover',
      'patti smith',
      'anne frank',
      'primo levi',
    ],
  },
};

function normalizeText(value?: string): string {
  return (value ?? '')
    .toLocaleLowerCase('tr-TR')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasUsableCover(url?: string): boolean {
  if (!url) return false;
  if (/zoom=5\b/i.test(url)) return false;
  return /^https?:\/\//i.test(url);
}

/**
 * Returns true if the volume is a genuine reading book (novel, literature, essay,
 * poetry, biography, history, philosophy, psychology, etc.) and NOT exam prep,
 * question bank, textbook, official document, encyclopedia, magazine, or academic spam.
 */
export function isReadingBook(
  book: Book,
  options?: { requireCover?: boolean; allowNonTurkish?: boolean },
): boolean {
  if (!book.title || !book.title.trim()) return false;
  if (options?.requireCover && !hasUsableCover(book.coverUrl)) return false;

  // Reject non-Turkish editions; only Turkish ('tr') editions are allowed
  if (book.language?.toLowerCase() !== 'tr') {
    return false;
  }

  // Reject tiny pamphlets/brochures when pageCount is known
  if (typeof book.pageCount === 'number' && book.pageCount > 0 && book.pageCount < 24) {
    return false;
  }

  // Reject unknown-author records (e.g. magazines, indexes, anonymous compilations)
  const hasRealAuthor =
    book.authors.length > 0 &&
    !book.authors.every((a) => {
      const n = a.trim().toLowerCase();
      return n === 'bilinmeyen yazar' || n === 'kolektif';
    });
  if (!hasRealAuthor) {
    return false;
  }

  // Reject non-Latin author names (e.g. Cyrillic/Arabic/CJK) on Turkish shelves
  if (book.authors.some((a) => /[\u0400-\u04FF\u0600-\u06FF\u4E00-\u9FFF]/.test(a))) {
    return false;
  }

  // Reject academic title prefixes (Prof. Dr. / Doç. Dr.)
  if (book.authors.some((a) => /\b(prof|doç|doc)\.\s*dr\./i.test(a))) {
    return false;
  }

  // Reject monographs whose title is just the author's name (e.g. "Sabahattin Ali")
  const firstAuthorNorm = normalizeText(book.authors[0]);
  if (firstAuthorNorm && normalizeText(book.title) === firstAuthorNorm) {
    return false;
  }

  // Reject self-published vanity entries where publisher === author
  const pubNorm = normalizeText(book.publisher);
  if (pubNorm && firstAuthorNorm && (pubNorm === firstAuthorNorm || pubNorm.includes(firstAuthorNorm))) {
    return false;
  }

  // Reject print-on-demand / academic press spam
  if (pubNorm && SPAM_OR_ACADEMIC_PUBLISHERS.some((p) => pubNorm.includes(p))) {
    return false;
  }

  const combinedText = `${book.title} ${book.description ?? ''} ${book.publisher ?? ''}`;
  for (const pattern of NON_READING_TITLE_OR_DESC_PATTERNS) {
    if (pattern.test(combinedText)) return false;
  }

  const subjectsText = (book.subjects ?? []).join(' ');
  for (const pattern of NON_READING_CATEGORY_PATTERNS) {
    if (pattern.test(subjectsText)) return false;
  }

  return true;
}

/**
 * Computes a recommendation & category relevance score for a reading book.
 */
export function scoreBookForCategory(book: Book, categoryId: string): number {
  let score = 0;

  // Cover quality signals
  if (hasUsableCover(book.coverUrl)) {
    score += 22;
    if (book.coverUrl && /zoom=2\b/i.test(book.coverUrl)) {
      score += 6;
    }
  }

  // Metadata richness
  if (book.description && book.description.trim().length >= 60) score += 16;
  if (typeof book.pageCount === 'number' && book.pageCount >= 60 && book.pageCount <= 1100) {
    score += 10;
  }

  // Trusted Turkish literary publisher bonus
  const pubNorm = normalizeText(book.publisher);
  if (pubNorm && TRUSTED_LITERARY_PUBLISHERS.some((p) => pubNorm.includes(p))) {
    score += 28;
  }

  // Strong Turkish edition preference
  if (book.language === 'tr') {
    score += 30;
  }

  // Category-specific matching
  const profile = CATEGORY_PROFILES[categoryId];
  if (profile) {
    const titleNorm = normalizeText(book.title);
    const descNorm = normalizeText(book.description);
    const subjNorm = normalizeText((book.subjects ?? []).join(' '));
    const authorsNorm = normalizeText(book.authors.join(' '));

    for (const author of profile.authorHints) {
      if (authorsNorm.includes(author)) {
        score += 34;
        break;
      }
    }

    for (const hint of profile.subjectHints) {
      if (subjNorm.includes(hint)) {
        score += 22;
        break;
      }
    }

    let keywordHits = 0;
    for (const kw of profile.keywords) {
      if (titleNorm.includes(kw) || descNorm.includes(kw) || subjNorm.includes(kw)) {
        keywordHits += 1;
      }
    }
    score += Math.min(24, keywordHits * 8);

    if (profile.preferRecentAfterYear && book.publishYear) {
      if (book.publishYear >= profile.preferRecentAfterYear) {
        score += 24;
      } else if (book.publishYear < 2010) {
        score -= 14;
      }
    }
  }

  return score;
}

function dedupeKey(book: Book): string {
  const withoutParens = book.title.replace(/\([^)]*\)/g, ' ');
  const cleanTitle = foldTurkishAscii(withoutParens.split(':')[0]);
  const authorParts = foldTurkishAscii(book.authors[0] ?? '').split(' ').filter(Boolean);
  const lastName = authorParts[authorParts.length - 1] ?? '';
  return `${cleanTitle}::${lastName}`;
}

export function isSameBookWork(a: Book, b: Book): boolean {
  if (a.id === b.id) return true;
  return dedupeKey(a) === dedupeKey(b);
}

/**
 * Filters and deduplicates similar book candidates, excluding the source book
 * and any other edition of the same title, while capping books per author.
 */
export function curateSimilarBooks(
  sourceBook: Book,
  candidates: Book[],
  limit = 8,
): Book[] {
  const seenWorks = new Set<string>([dedupeKey(sourceBook)]);
  const authorCounts = new Map<string, number>();
  const result: Book[] = [];

  for (const cand of candidates) {
    if (cand.id === sourceBook.id) continue;
    if (!isReadingBook(cand, { requireCover: true, allowNonTurkish: false })) continue;
    const key = dedupeKey(cand);
    if (seenWorks.has(key)) continue;

    const authorKey = foldTurkishAscii(cand.authors[0] ?? 'unknown');
    const count = authorCounts.get(authorKey) ?? 0;
    if (count >= 2) continue;

    seenWorks.add(key);
    authorCounts.set(authorKey, count + 1);
    result.push(cand);
    if (result.length >= limit) break;
  }

  return result;
}

export interface CurateOptions {
  limit?: number;
  maxPerAuthor?: number;
  shuffleTop?: boolean;
  excludeIds?: Set<string>;
}

/**
 * Filters, deduplicates, scores, and diversifies Google Books candidates
 * into a clean reading-book shelf for the requested Okur category.
 */
export function curateCategoryRecommendations(
  categoryId: string,
  candidates: Book[],
  options?: CurateOptions,
): Book[] {
  const limit = options?.limit ?? 20;
  const maxPerAuthor = options?.maxPerAuthor ?? 2;
  const excludeIds = options?.excludeIds;

  // 1. Strictly Turkish reading books only
  const readingBooks = candidates.filter((book) => {
    if (excludeIds?.has(book.id)) return false;
    return isReadingBook(book, { requireCover: true });
  });

  // 2. Score and deduplicate by normalized (title, author), keeping best edition
  const specializedShelf = categoryId !== 'trending' && categoryId !== 'new';
  const bestByKey = new Map<string, { book: Book; score: number }>();
  for (const book of readingBooks) {
    const key = dedupeKey(book);
    const score = scoreBookForCategory(book, categoryId);
    // Filter out off-topic items that have no category relevance on specialized shelves
    if (specializedShelf && score < 48) continue;
    const existing = bestByKey.get(key);
    if (!existing || score > existing.score) {
      bestByKey.set(key, { book, score });
    }
  }

  // 3. Sort descending by score
  const ranked = Array.from(bestByKey.values()).sort((a, b) => b.score - a.score);

  // 4. Optional light shuffle within top tier on manual refresh
  if (options?.shuffleTop && ranked.length > 6) {
    const topBand = ranked.slice(0, Math.min(ranked.length, limit + 8));
    for (let i = topBand.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = topBand[i];
      topBand[i] = topBand[j];
      topBand[j] = tmp;
    }
    ranked.splice(0, topBand.length, ...topBand);
  }

  // 5. Enforce author diversity cap
  const authorCounts = new Map<string, number>();
  const curated: Book[] = [];

  for (const entry of ranked) {
    const authorKey = normalizeText(entry.book.authors[0] ?? 'unknown');
    const count = authorCounts.get(authorKey) ?? 0;
    if (count >= maxPerAuthor) continue;
    authorCounts.set(authorKey, count + 1);
    curated.push(entry.book);
    if (curated.length >= limit) break;
  }

  return curated;
}

function foldTurkishAscii(value?: string): string {
  return normalizeText(value)
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u');
}

/**
 * Scores, deduplicates, and ranks Google Books search results for a user query,
 * with Turkish diacritic-folding, exact/prefix title priority, cover quality,
 * and trusted literary publisher signals.
 */
export function rankAndDedupeSearchResults(candidates: Book[], rawQuery: string): Book[] {
  const qFold = foldTurkishAscii(rawQuery);
  const qTokens = qFold.split(' ').filter((t) => t.length >= 2);

  const bestByKey = new Map<string, { book: Book; score: number }>();

  for (const book of candidates) {
    if (!isReadingBook(book)) continue;

    let score = 0;
    const titleFold = foldTurkishAscii(book.title.split(':')[0]);
    const authorFold = foldTurkishAscii(book.authors.join(' '));
    const pubNorm = normalizeText(book.publisher);

    if (qFold && titleFold === qFold) {
      score += 70;
    } else if (qFold && titleFold.startsWith(qFold)) {
      score += 48;
    } else if (qFold && titleFold.includes(qFold)) {
      score += 32;
    }

    if (qFold && authorFold.includes(qFold)) {
      score += 42;
    }

    for (const token of qTokens) {
      if (titleFold.includes(token)) score += 10;
      if (authorFold.includes(token)) score += 8;
    }

    if (book.language === 'tr') score += 26;
    if (hasUsableCover(book.coverUrl)) {
      score += 20;
      if (book.coverUrl && /zoom=2\b/i.test(book.coverUrl)) score += 5;
    }
    if (pubNorm && TRUSTED_LITERARY_PUBLISHERS.some((p) => pubNorm.includes(p))) {
      score += 18;
    }
    if (book.description && book.description.trim().length >= 50) {
      score += 10;
    }

    const key = dedupeKey(book);
    const existing = bestByKey.get(key);
    if (!existing || score > existing.score) {
      bestByKey.set(key, { book, score });
    }
  }

  return Array.from(bestByKey.values())
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.book);
}

/**
 * Groups candidate editions of a book by publisher so the user can switch
 * between different publishers' editions (e.g. Can Yayınları vs Yapı Kredi).
 */
export function pickBestPublisherEditions(currentBook: Book, candidates: Book[]): Book[] {
  const targetTitleFold = foldTurkishAscii(currentBook.title.replace(/\([^)]*\)/g, ' ').split(':')[0]);
  const targetTokens = targetTitleFold.split(' ').filter((t) => t.length >= 2);
  const byPublisher = new Map<string, { book: Book; score: number }>();

  const consider = (book: Book, isCurrent: boolean) => {
    const pubLabel = book.publisher?.trim() || 'Diğer Baskı';
    const pubKey = foldTurkishAscii(pubLabel);

    let score = 0;
    if (isCurrent) score += 1000;
    if (book.language === 'tr') score += 40;
    if (hasUsableCover(book.coverUrl)) score += 30;
    if (book.publishYear) score += Math.max(0, Math.min(35, book.publishYear - 1990));
    if (book.description) score += 15;
    if (book.pageCount) score += 10;
    if (TRUSTED_LITERARY_PUBLISHERS.some((p) => pubKey.includes(foldTurkishAscii(p)))) {
      score += 25;
    }

    const existing = byPublisher.get(pubKey);
    if (!existing || score > existing.score) {
      byPublisher.set(pubKey, { book, score });
    }
  };

  consider(currentBook, true);

  for (const cand of candidates) {
    if (cand.id === currentBook.id) continue;
    if (!isReadingBook(cand)) continue;

    const candTitleFold = foldTurkishAscii(cand.title.replace(/\([^)]*\)/g, ' ').split(':')[0]);
    const tokenHits = targetTokens.filter((t) => candTitleFold.includes(t)).length;
    const minRequired = Math.max(1, Math.ceil(targetTokens.length * 0.6));
    if (tokenHits < minRequired) continue;

    consider(cand, false);
  }

  return Array.from(byPublisher.values())
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.book);
}
