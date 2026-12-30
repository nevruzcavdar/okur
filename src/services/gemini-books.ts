import { loadGeminiApiKey } from '@/services/storage';
import type { Book } from '@/types/book';

const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash'] as const;
const summaryCache = new Map<string, string>();
const categoryGeminiCache = new Map<string, string[]>();
const coverChoiceCache = new Map<string, string>();
const similarPicksCache = new Map<string, { title: string; author: string }[]>();

async function resolveGeminiApiKey(): Promise<string> {
  const envKey =
    process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    '';
  if (envKey) return envKey;
  const stored = await loadGeminiApiKey();
  return stored.trim();
}

async function callGemini(
  systemInstruction: string,
  userPrompt: string,
  options?: {
    temperature?: number;
    maxOutputTokens?: number;
    jsonMode?: boolean;
    signal?: AbortSignal;
  },
): Promise<string | undefined> {
  const apiKey = await resolveGeminiApiKey();
  if (!apiKey) return undefined;

  for (const model of GEMINI_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: options?.signal,
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature: options?.temperature ?? 0.6,
              maxOutputTokens: options?.maxOutputTokens ?? 550,
              ...(options?.jsonMode ? { responseMimeType: 'application/json' } : {}),
            },
          }),
        },
      );
      if (!res.ok) continue;
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (text) return text;
    } catch (err) {
      if ((err as Error).name === 'AbortError') throw err;
    }
  }
  return undefined;
}

/**
 * Generates an average-length (2-3 paragraphs, ~110-160 words), spoiler-free
 * literary Turkish summary for a book using Gemini.
 */
export async function generateBookSummaryWithGemini(
  book: {
    id?: string;
    title: string;
    authors: string[];
    publisher?: string;
    publishYear?: number;
    subjects?: string[];
    existingDescription?: string;
  },
  signal?: AbortSignal,
): Promise<string | undefined> {
  const cacheKey = book.id || `${book.title}::${book.authors[0] ?? ''}`;
  const cached = summaryCache.get(cacheKey);
  if (cached) return cached;

  const systemInstruction = [
    'Sen "Okur" adlı edebi kitap takip uygulamasının editörüsün.',
    'Görevin verilen kitap için akıcı, edebi, spoiler içermeyen, ORTALAMA UZUNLUKTA (2 paragraf, toplam yaklaşık 100-150 kelime) Türkçe bir kitap özeti yazmak.',
    'Sadece özeti yaz; başlık, yıldız, markdown, emoji veya "İşte özet:" gibi giriş cümleleri ekleme.',
    'Eğer kitabın konusu hakkında kesin bilgin yoksa uydurma detay ekleme; verilen mevcut açıklamayı temel alarak özetle.',
  ].join(' ');

  const parts = [
    `Kitap: ${book.title}`,
    `Yazar: ${book.authors.join(', ')}`,
    book.publishYear ? `Yayın Yılı: ${book.publishYear}` : null,
    book.publisher ? `Yayınevi: ${book.publisher}` : null,
    book.subjects?.length ? `Kategoriler: ${book.subjects.slice(0, 4).join(', ')}` : null,
    book.existingDescription
      ? `Mevcut Açıklama (bağlam için): ${book.existingDescription.slice(0, 800)}`
      : null,
  ].filter(Boolean);

  const result = await callGemini(systemInstruction, parts.join('\n'), {
    temperature: 0.55,
    maxOutputTokens: 450,
    signal,
  });

  if (result) {
    summaryCache.set(cacheKey, result);
  }
  return result;
}

/**
 * Uses Gemini to audit and re-rank pre-filtered reading book candidates for a
 * specific Discover category, removing any remaining off-topic or non-literary items.
 */
export async function curateCategoryWithGemini(
  categoryId: string,
  categoryLabel: string,
  candidates: Book[],
  options?: { force?: boolean; signal?: AbortSignal },
): Promise<Book[]> {
  if (candidates.length === 0) return candidates;

  const byId = new Map(candidates.map((b) => [b.id, b]));
  const cachedIds = !options?.force ? categoryGeminiCache.get(categoryId) : undefined;
  if (cachedIds && cachedIds.length > 0) {
    const restored = cachedIds.map((id) => byId.get(id)).filter((b): b is Book => Boolean(b));
    if (restored.length >= Math.min(5, candidates.length)) {
      return restored;
    }
  }

  const compact = candidates.slice(0, 24).map((b) => ({
    id: b.id,
    title: b.title,
    author: b.authors[0] ?? '',
    publisher: b.publisher ?? '',
    categories: (b.subjects ?? []).slice(0, 2).join(', '),
  }));

  const systemInstruction = [
    'Sen "Okur" uygulamasının edebi kürasyon algoritmasısın.',
    'Sana verilen kitap adaylarını yalnızca OKUMA KİTABI olacak şekilde denetle ve seçilen kategoriye en uygun olandan başlayarak sırala.',
    'Ders kitabı, soru bankası, akademik inceleme/eleştiri kitabı, sempozyum bildirisi, ansiklopedi, kaynakça/dizin veya kategoriyle alakasız kitapları listeden çıkar.',
    'Yanıtı YALNIZCA şu JSON formatında ver: {"ids": ["...", "..."]}',
  ].join(' ');

  const userPrompt = `Kategori: ${categoryLabel} (${categoryId})\nAdaylar:\n${JSON.stringify(compact)}`;

  const raw = await callGemini(systemInstruction, userPrompt, {
    temperature: 0.2,
    maxOutputTokens: 512,
    jsonMode: true,
    signal: options?.signal,
  });

  if (!raw) return candidates;

  try {
    const parsed = JSON.parse(raw) as { ids?: unknown };
    if (!Array.isArray(parsed.ids)) return candidates;

    const validIds = parsed.ids.filter(
      (id): id is string => typeof id === 'string' && byId.has(id),
    );

    if (validIds.length < 4) return candidates;

    categoryGeminiCache.set(categoryId, validIds);
    const ordered = validIds.map((id) => byId.get(id)!);
    return ordered;
  } catch {
    return candidates;
  }
}

/**
 * Uses Gemini to choose the latest edition's cover for a given book and publisher
 * from Google Books edition candidates. Falls back to the newest candidate with a cover.
 */
export async function selectLatestEditionCoverWithGemini(
  book: Book,
  candidates: Book[],
  signal?: AbortSignal,
): Promise<string | undefined> {
  const withCovers = candidates.filter(
    (c) => Boolean(c.coverUrl) && c.language?.toLowerCase() === 'tr',
  );
  if (withCovers.length === 0) {
    return book.language?.toLowerCase() === 'tr' ? book.coverUrl : undefined;
  }
  if (withCovers.length === 1) return withCovers[0].coverUrl;

  const cacheKey = `${book.title.toLowerCase()}::${(book.publisher ?? '').toLowerCase()}`;
  const cachedId = coverChoiceCache.get(cacheKey);
  if (cachedId) {
    const hit = withCovers.find((c) => c.id === cachedId);
    if (hit?.coverUrl) return hit.coverUrl;
  }

  // Sort deterministically by newest publishYear / publishedDate first as baseline
  const sorted = [...withCovers].sort((a, b) => {
    const yearDiff = (b.publishYear ?? 0) - (a.publishYear ?? 0);
    if (yearDiff !== 0) return yearDiff;
    return (b.publishedDate ?? '').localeCompare(a.publishedDate ?? '');
  });

  const compact = sorted.slice(0, 12).map((c) => ({
    id: c.id,
    title: c.title,
    publisher: c.publisher ?? '',
    publishedDate: c.publishedDate ?? String(c.publishYear ?? ''),
    language: c.language ?? '',
    pageCount: c.pageCount ?? null,
  }));

  const systemInstruction = [
    'Sen "Okur" uygulamasının kapak ve baskı seçici algoritmasısın.',
    'Sana verilen Google Books baskı adayları arasından, belirtilen yayınevinin (veya en uygun Türkçe edebiyat yayınevinin) EN SON BASKISINA (en güncel yayın tarihine) ait gerçek kitap kapağını seç.',
    'Özet kitapları, çalışma kılavuzlarını, setleri veya alakasız dillerdeki baskıları seçme.',
    'Yanıtı YALNIZCA şu JSON formatında ver: {"id": "..."}',
  ].join(' ');

  const userPrompt = [
    `Hedef Kitap: ${book.title}`,
    `Yazar: ${book.authors.join(', ')}`,
    book.publisher ? `Hedef Yayınevi: ${book.publisher}` : null,
    `Aday Baskılar:\n${JSON.stringify(compact)}`,
  ]
    .filter(Boolean)
    .join('\n');

  const raw = await callGemini(systemInstruction, userPrompt, {
    temperature: 0.1,
    maxOutputTokens: 120,
    jsonMode: true,
    signal,
  });

  if (raw) {
    try {
      const parsed = JSON.parse(raw) as { id?: unknown };
      if (typeof parsed.id === 'string') {
        const chosen = sorted.find((c) => c.id === parsed.id);
        if (chosen?.coverUrl) {
          coverChoiceCache.set(cacheKey, chosen.id);
          return chosen.coverUrl;
        }
      }
    } catch {
      // Fall back to deterministic newest edition
    }
  }

  return sorted[0].coverUrl;
}

/**
 * Uses Gemini to suggest 8 genuinely similar reading books (by literary tone,
 * theme, genre, and era) for the "Benzer Kitaplar" section.
 */
export async function recommendSimilarBooksWithGemini(
  book: Book,
  signal?: AbortSignal,
): Promise<{ title: string; author: string }[]> {
  const cacheKey = book.id || `${book.title}::${book.authors[0] ?? ''}`;
  const cached = similarPicksCache.get(cacheKey);
  if (cached) return cached;

  const systemInstruction = [
    'Sen "Okur" adlı edebi kitap uygulamasının öneri uzmanısın.',
    'Verilen kitaba tür, atmosfer, üslup ve tema açısından gerçekten benzeyen, Türkiye’de basılmış ve sevilen 8 farklı OKUMA KİTABI öner.',
    'Aynı kitabın farklı baskılarını veya devam/özet/ders kitaplarını kesinlikle önerme.',
    'Yanıtı YALNIZCA şu JSON formatında ver: {"books": [{"title": "...", "author": "..."}]}',
  ].join(' ');

  const userPrompt = [
    `Kitap: ${book.title}`,
    `Yazar: ${book.authors.join(', ')}`,
    book.subjects?.length ? `Türler: ${book.subjects.slice(0, 4).join(', ')}` : null,
    book.description ? `Özet: ${book.description.slice(0, 400)}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const raw = await callGemini(systemInstruction, userPrompt, {
    temperature: 0.45,
    maxOutputTokens: 450,
    jsonMode: true,
    signal,
  });

  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw) as { books?: unknown };
    if (!Array.isArray(parsed.books)) return [];
    const picks = parsed.books
      .filter(
        (item): item is { title: string; author: string } =>
          Boolean(item) &&
          typeof (item as { title?: unknown }).title === 'string' &&
          typeof (item as { author?: unknown }).author === 'string',
      )
      .map((item) => ({ title: item.title.trim(), author: item.author.trim() }))
      .filter((item) => item.title.length > 0 && item.author.length > 0)
      .slice(0, 8);

    if (picks.length > 0) {
      similarPicksCache.set(cacheKey, picks);
    }
    return picks;
  } catch {
    return [];
  }
}
