import { formatBookTitle } from '@/utils/format-title';

const JUNK_PATTERNS = [
  'accessible book',
  'protected daisy',
  'in library',
  'lending library',
  'overdrive',
  'internet archive',
  'large type',
  'open_library',
  'nyt:',
  'reading level',
  'lexile',
  'award:',
  'translations into',
  'series:',
  'collection',
  'open syllabus',
  'new york times',
  'bestseller',
  'staff picks',
  'long now',
  'fiction in ',
  'books',
  'general',
];

export const SUBJECT_DICT_TR: Record<string, string> = {
  fiction: 'Kurgu',
  literature: 'Edebiyat',
  novels: 'Roman',
  novel: 'Roman',
  'short stories': 'Öykü',
  poetry: 'Şiir',
  drama: 'Tiyatro',
  plays: 'Tiyatro',
  essays: 'Deneme',
  'classic literature': 'Klasik Edebiyat',
  classics: 'Klasikler',
  contemporary: 'Çağdaş Edebiyat',
  'contemporary fiction': 'Çağdaş Edebiyat',
  'historical fiction': 'Tarihi Roman',
  'science fiction': 'Bilim Kurgu',
  fantasy: 'Fantastik',
  'fantasy fiction': 'Fantastik',
  mystery: 'Polisiye',
  'mystery fiction': 'Polisiye',
  'detective and mystery stories': 'Polisiye',
  thriller: 'Gerilim',
  thrillers: 'Gerilim',
  suspense: 'Gerilim',
  'suspense fiction': 'Gerilim',
  horror: 'Korku',
  'horror tales': 'Korku',
  'horror fiction': 'Korku',
  romance: 'Aşk',
  'love stories': 'Aşk',
  love: 'Aşk',
  adventure: 'Macera',
  'adventure stories': 'Macera',
  'adventure and adventurers': 'Macera',
  dystopia: 'Distopya',
  dystopian: 'Distopya',
  dystopias: 'Distopya',
  utopias: 'Ütopya',
  satire: 'Hiciv',
  humor: 'Mizah',
  'humorous stories': 'Mizah',
  philosophy: 'Felsefe',
  psychology: 'Psikoloji',
  'psychological fiction': 'Psikolojik Roman',
  history: 'Tarih',
  'world history': 'Dünya Tarihi',
  biography: 'Biyografi',
  'biography & autobiography': 'Biyografi',
  autobiography: 'Otobiyografi',
  memoir: 'Anı',
  memoirs: 'Anı',
  'self-help': 'Kişisel Gelişim',
  'personal finance': 'Kişisel Finans',
  business: 'İş ve Ekonomi',
  'business & economics': 'İş ve Ekonomi',
  economics: 'Ekonomi',
  politics: 'Siyaset',
  'political science': 'Siyaset',
  'political fiction': 'Siyasi Kurgu',
  sociology: 'Sosyoloji',
  science: 'Bilim',
  religion: 'Din',
  spirituality: 'Maneviyat',
  art: 'Sanat',
  music: 'Müzik',
  travel: 'Gezi',
  "children's fiction": 'Çocuk Edebiyatı',
  'juvenile fiction': 'Çocuk Edebiyatı',
  'young adult': 'Genç Yetişkin',
  'young adult fiction': 'Genç Yetişkin',
  'coming of age': 'Büyüme Hikayesi',
  'coming-of-age': 'Büyüme Hikayesi',
  crime: 'Suç',
  'crime fiction': 'Suç',
  murder: 'Cinayet',
  war: 'Savaş',
  'war stories': 'Savaş',
  family: 'Aile',
  families: 'Aile',
  'family life': 'Aile',
  'domestic fiction': 'Aile',
  friendship: 'Dostluk',
  memory: 'Hafıza',
  identity: 'Kimlik',
  existentialism: 'Varoluşçuluk',
  stoicism: 'Stoacılık',
  mythology: 'Mitoloji',
  folklore: 'Halk Bilimi',
  magic: 'Büyü',
  space: 'Uzay',
  'outer space': 'Uzay',
  'time travel': 'Zaman Yolculuğu',
  robots: 'Robotlar',
  'artificial intelligence': 'Yapay Zeka',
  'mental health': 'Ruh Sağlığı',
  success: 'Başarı',
  habits: 'Alışkanlıklar',
  leadership: 'Liderlik',
  communication: 'İletişim',
  'decision making': 'Karar Verme',
  'collectors and collecting': 'Koleksiyonculuk',
  'social life and customs': 'Toplumsal Yaşam ve Gelenekler',
  'man-woman relationships': 'Kadın-Erkek İlişkileri',
  'interpersonal relations': 'İnsan İlişkileri',
  'turkish literature': 'Türk Edebiyatı',
  'turkish fiction': 'Türk Edebiyatı',
  'russian literature': 'Rus Edebiyatı',
  'russian fiction': 'Rus Edebiyatı',
  'english literature': 'İngiliz Edebiyatı',
  'english fiction': 'İngiliz Edebiyatı',
  'french literature': 'Fransız Edebiyatı',
  'french fiction': 'Fransız Edebiyatı',
  'american literature': 'Amerikan Edebiyatı',
  'american fiction': 'Amerikan Edebiyatı',
  'german literature': 'Alman Edebiyatı',
  'german fiction': 'Alman Edebiyatı',
  'japanese literature': 'Japon Edebiyatı',
  'japanese fiction': 'Japon Edebiyatı',
  'latin american literature': 'Latin Amerika Edebiyatı',
  'brazilian literature': 'Brezilya Edebiyatı',
  'istanbul (turkey)': 'İstanbul',
  istanbul: 'İstanbul',
  turkey: 'Türkiye',
  'gothic fiction': 'Gotik Roman',
  allegories: 'Alegori',
  fables: 'Fabl',
  'fairy tales': 'Masal',
  'comics & graphic novels': 'Çizgi Roman',
  'graphic novels': 'Çizgi Roman',
  manga: 'Manga',
  nonfiction: 'Kurgu Dışı',
  'non-fiction': 'Kurgu Dışı',
  modernism: 'Modernizm',
  postmodernism: 'Postmodernizm',
  realism: 'Gerçekçilik',
  romanticism: 'Romantizm',
  totalitarianism: 'Totalitarizm',
  freedom: 'Özgürlük',
  liberty: 'Özgürlük',
  justice: 'Adalet',
  death: 'Ölüm',
  grief: 'Yas',
  survival: 'Hayatta Kalma',
  revenge: 'İntikam',
  betrayal: 'İhanet',
  secrets: 'Sırlar',
  marriage: 'Evlilik',
  childhood: 'Çocukluk',
  adolescence: 'Ergenlik',
  education: 'Eğitim',
  nature: 'Doğa',
  animals: 'Hayvanlar',
  'sea stories': 'Deniz Hikayeleri',
  espionage: 'Casusluk',
  'spy stories': 'Casusluk',
  conspiracies: 'Komplo',
  vampires: 'Vampirler',
  dragons: 'Ejderhalar',
  witches: 'Cadılar',
  ghosts: 'Hayaletler',
  ethics: 'Etik',
  aesthetics: 'Estetik',
  logic: 'Mantık',
  metaphysics: 'Metafizik',
  'ancient history': 'Antik Tarih',
  medieval: 'Orta Çağ',
  'middle ages': 'Orta Çağ',
  'world war, 1939-1945': 'II. Dünya Savaşı',
  'world war ii': 'II. Dünya Savaşı',
  'world war, 1914-1918': 'I. Dünya Savaşı',
  'world war i': 'I. Dünya Savaşı',
  'ottoman empire': 'Osmanlı İmparatorluğu',
  journalism: 'Gazetecilik',
  cinema: 'Sinema',
  film: 'Sinema',
  architecture: 'Mimarlık',
  museums: 'Müzeler',
};

const KNOWN_TURKISH_VALUES = new Set(Object.values(SUBJECT_DICT_TR));
const TURKISH_CHARS_RE = /[ğüşıöçĞÜŞİÖÇ]/;

const subjectTranslationCache = new Map<string, string>();
const translatedTurkishResults = new Set<string>();

function capitalizeTr(text: string): string {
  return formatBookTitle(text, 'tr');
}

export function isUsefulSubject(raw: string): boolean {
  const cleaned = raw.trim();
  if (!cleaned || cleaned.length > 55) return false;
  if (cleaned.includes(':') || cleaned.includes('=')) return false;
  const lower = cleaned.toLowerCase();
  return !JUNK_PATTERNS.some((pattern) => lower.includes(pattern));
}

function normalizeSubjectBase(raw: string): string {
  const trimmed = raw.trim().replace(/[.,;]+$/, '').trim();
  if (!trimmed) return '';
  const wholeLower = trimmed.toLowerCase();
  if (SUBJECT_DICT_TR[wholeLower]) return trimmed;
  const primary = trimmed.split(/\s*--\s*/)[0]?.trim() ?? trimmed;
  return primary.replace(/[.,;]+$/, '').trim();
}

export function mapKnownSubject(raw: string): string | undefined {
  const base = normalizeSubjectBase(raw);
  if (!base) return undefined;
  const lower = base.toLowerCase();

  const dictHit = SUBJECT_DICT_TR[lower];
  if (dictHit) return dictHit;

  const cached = subjectTranslationCache.get(lower);
  if (cached) return cached;

  if (KNOWN_TURKISH_VALUES.has(base) || TURKISH_CHARS_RE.test(base) || translatedTurkishResults.has(base)) {
    return base;
  }

  return undefined;
}

function dedupe(items: string[], limit: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const key = item.toLocaleLowerCase('tr-TR');
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

export function mapKnownSubjectsSync(rawSubjects?: string[], limit = 6): string[] {
  if (!rawSubjects?.length) return [];
  const mapped: string[] = [];
  for (const raw of rawSubjects) {
    if (!isUsefulSubject(raw)) continue;
    const hit = mapKnownSubject(raw);
    if (hit) mapped.push(hit);
  }
  return dedupe(mapped, limit);
}

export function hasUntranslatedSubjects(subjects?: string[]): boolean {
  if (!subjects?.length) return false;
  return subjects.some((s) => {
    const trimmed = s.trim();
    if (!trimmed) return false;
    if (KNOWN_TURKISH_VALUES.has(trimmed)) return false;
    if (TURKISH_CHARS_RE.test(trimmed)) return false;
    if (translatedTurkishResults.has(trimmed)) return false;
    return true;
  });
}

export async function translateSubjectsToTurkish(
  rawSubjects?: string[],
  signal?: AbortSignal,
  limit = 6
): Promise<string[]> {
  if (!rawSubjects?.length) return [];

  const cleanInputs: string[] = [];
  const seenInput = new Set<string>();
  for (const raw of rawSubjects) {
    if (!isUsefulSubject(raw)) continue;
    const base = normalizeSubjectBase(raw);
    if (!base) continue;
    const key = base.toLowerCase();
    if (seenInput.has(key)) continue;
    seenInput.add(key);
    cleanInputs.push(base);
    if (cleanInputs.length >= limit) break;
  }

  if (cleanInputs.length === 0) return [];

  const resolved = new Array<string | undefined>(cleanInputs.length);
  const unknownIndices: number[] = [];

  cleanInputs.forEach((item, idx) => {
    const known = mapKnownSubject(item);
    if (known) {
      resolved[idx] = known;
    } else {
      unknownIndices.push(idx);
    }
  });

  if (unknownIndices.length > 0 && !signal?.aborted) {
    const toTranslate = unknownIndices.map((idx) => cleanInputs[idx]);
    try {
      const joined = toTranslate.join('; ');
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(joined)}&langpair=en|tr`;
      const response = await fetch(url, { signal });
      if (response.ok) {
        const data = (await response.json()) as {
          responseStatus?: number | string;
          responseData?: { translatedText?: string };
        };
        const out = data.responseData?.translatedText;
        if (out && Number(data.responseStatus) === 200 && !/MYMEMORY WARNING/i.test(out)) {
          const parts = out.split(';').map((p) => capitalizeTr(p));
          if (parts.length === unknownIndices.length) {
            unknownIndices.forEach((origIdx, partIdx) => {
              const translated = parts[partIdx];
              if (translated) {
                subjectTranslationCache.set(cleanInputs[origIdx].toLowerCase(), translated);
                translatedTurkishResults.add(translated);
                resolved[origIdx] = translated;
              }
            });
          }
        }
      }
    } catch {
      // Fall back cleanly to already-known Turkish tags so English tags aren't shown
    }
  }

  return dedupe(
    resolved.filter((val): val is string => Boolean(val)),
    limit
  );
}
