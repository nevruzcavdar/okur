import { Href } from 'expo-router';

import { DISCOVER_CATEGORIES, fetchCategoryBooks, searchBooks } from '@/services/book-api';
import { cacheBooks } from '@/services/book-cache';
import {
  affinity,
  buildIndex,
  buildTasteProfile,
  diversify,
  LogEvent,
  Work,
} from '@/services/kitap-kesfet';
import { BlogPost, Book, BookLog, LibraryStats } from '@/types/book';
import { formatBookTitle } from '@/utils/format-title';

export interface AssistantAction {
  label: string;
  href: Href;
}

export interface AssistantMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  books?: Book[];
  actions?: AssistantAction[];
  poweredBy?: 'llm' | 'local';
}

export interface AssistantContextData {
  profileName: string;
  logs: Record<string, BookLog>;
  stats: LibraryStats;
  blogPosts?: BlogPost[];
  apiKey?: string;
}

const ENV_GEMINI_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';

export function resolveGeminiKey(userKey?: string): string {
  const cleanUser = (userKey ?? '').trim();
  if (cleanUser) return cleanUser;
  const cleanEnv = ENV_GEMINI_KEY.trim();
  if (cleanEnv && !cleanEnv.includes('YOUR-')) return cleanEnv;
  return '';
}

function foldTr(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c');
}

function pickVariant<T>(items: T[], seed: number): T {
  return items[Math.abs(seed) % items.length];
}

function shuffleList<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getWelcomeMessage(profileName: string): AssistantMessage {
  const hour = new Date().getHours();
  const name = profileName && profileName !== 'Okuyucu' ? `, ${profileName}` : '';

  const text =
    hour >= 5 && hour < 12
      ? `Günaydın${name}! Ben Meyav, Okumeow’un kitap dostu kedisi. Kahveni aldıysan bugün nasıl bir hikâye aradığını ya da ruh halini paylaş, sana tam moduna göre bir kitap seçelim.`
      : hour >= 12 && hour < 18
        ? `Selam${name}! Ben Meyav. Aklında belirli bir yazar, merak ettiğin bir tür ya da sadece kısa bir kitap sohbeti varsa yaz, hemen raflara bakalım.`
        : `İyi akşamlar${name}! Ben Meyav. Gece okuması için sürükleyici bir roman mı arıyorsun, yoksa okuduğun bir kitap hakkında fikir alışverişi mi yapalım?`;

  return {
    id: 'welcome',
    role: 'assistant',
    text,
  };
}

/**
 * Extracts `[[KITAP: ...]]` tags emitted by the LLM so we can hydrate real clickable
 * book covers from Open Library while keeping the visible reply clean.
 */
function parseBookTags(rawText: string): { cleanText: string; bookQueries: string[] } {
  const bookQueries: string[] = [];
  const cleanText = rawText
    .replace(/\[\[KITAP:\s*([^\]]+)\]\]/gi, (_, inner: string) => {
      const q = inner.trim();
      if (q) bookQueries.push(q);
      return '';
    })
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return { cleanText, bookQueries: bookQueries.slice(0, 3) };
}

async function hydrateBookQueries(queries: string[]): Promise<Book[]> {
  if (queries.length === 0) return [];
  const settled = await Promise.all(
    queries.map(async (q) => {
      try {
        const res = await searchBooks(q);
        return res[0] ?? null;
      } catch {
        return null;
      }
    })
  );
  const seen = new Set<string>();
  const books: Book[] = [];
  for (const b of settled) {
    if (b && !seen.has(b.id)) {
      seen.add(b.id);
      books.push(b);
    }
  }
  if (books.length) cacheBooks(books);
  return books;
}

async function askGemini(
  prompt: string,
  history: AssistantMessage[],
  ctx: AssistantContextData
): Promise<{ text: string; books: Book[]; actions?: AssistantAction[] } | null> {
  const apiKey = resolveGeminiKey(ctx.apiKey);
  if (!apiKey) return null;

  const entries = Object.values(ctx.logs);
  const readList = entries
    .filter((l) => l.shelf === 'read')
    .slice(0, 12)
    .map((l) => {
      const t = formatBookTitle(l.book.title, l.book.language);
      return l.rating ? `${t} (${l.rating}/5)` : t;
    });
  const wantList = entries
    .filter((l) => l.shelf === 'want_to_read')
    .slice(0, 10)
    .map((l) => formatBookTitle(l.book.title, l.book.language));
  const favList = entries
    .filter((l) => l.isFavorite)
    .slice(0, 4)
    .map((l) => formatBookTitle(l.book.title, l.book.language));
  const blogList = (ctx.blogPosts ?? [])
    .slice(0, 5)
    .map((p) => `"${p.title}" (${formatBookTitle(p.book.title, p.book.language)})`);
  const alreadyRecommended = Array.from(
    new Set(
      history
        .flatMap((m) => m.books ?? [])
        .map((b) => formatBookTitle(b.title, b.language))
    )
  ).slice(0, 20);

  const systemInstruction = [
    'Sen "Meyav" adlı, Okumeow logosundaki kara kediden ilham alan, samimi, zeki, esprili ve edebiyatı çok seven bir okuma asistanısın.',
    'ÖNEMLİ: Gerçek, akıllı ve özgür bir dil modeli gibi konuş. Kullanıcının yazdığı HER şeye (kitap, yazar, felsefe, ruh hali, günlük sohbet, blog yazısı fikri, edebi analiz, alıntı, merak ettiği herhangi bir konu, takip soruları) bağlamı koruyarak doğal, yaratıcı ve derinlikli yanıt ver. Asla zorlama veya yapay kalıplar kullanma.',
    'Üslubun: Sıcak, doğal, meraklı ve kullanıcı dostu; arada çok hafif tatlı bir kedi dokunuşu katabilirsin ama konuşmayı her zaman akıcı ve samimi tut.',
    'Okumeow özellikleri: Keşfet (Türkçe basım keşfi), Ara (kitap/yazar arama), Kitaplığım (Okudum / Okuyacağım / Favoriler), Blog (yalnızca Okudum olarak loglanan kitaplar için uzun blog yazısı yayınlama), Profil & Hesap Ayarları (4 favori kitap, avatar, arkadaş ekleme).',
    'Eğer yanıtında somut kitap öneriyorsan, önerdiğin en fazla 3 kitabı metnin en sonuna her biri ayrı satırda olacak şekilde şu etiketle ekle: [[KITAP: Kitap Adı - Yazar]] (bu etiket kullanıcıya görünmez, otomatik tıklanabilir kitap kartı oluşturur). Kitap önermiyorsan etiket ekleme.',
    'ÇOK ÖNEMLİ: Her seferinde geniş ve çeşitli bir kitap havuzundan (Türk ve dünya edebiyatı, çağdaş ve klasik yazarlar) taze öneriler sun; aynı popüler birkaç kitabı tekrarlayıp durma.',
    'Yanıtların daima akıcı Türkçe olsun; sorunun derinliğine göre kısa (2-4 cümle) veya gerekiyorsa biraz daha doyurucu yanıt ver.',
    `Kullanıcı: ${ctx.profileName}. Okunan: ${ctx.stats.totalRead}, Okuyacağım: ${ctx.stats.totalWantToRead}, Favoriler: ${ctx.stats.totalFavorites}, Ort. Puan: ${ctx.stats.averageRating || '-'}.`,
    readList.length ? `Okuduğu kitaplar: ${readList.join(', ')}.` : '',
    wantList.length ? `Okuyacağım rafı: ${wantList.join(', ')}.` : '',
    favList.length ? `Favorileri: ${favList.join(', ')}.` : '',
    blogList.length ? `Yayınladığı blog yazıları: ${blogList.join(', ')}.` : '',
    alreadyRecommended.length
      ? `Bu sohbette daha önce önerdiğin kitaplar (bunları KESİNLİKLE tekrar önerme): ${alreadyRecommended.join(', ')}.`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  // Exclude the welcome message and current prompt if already appended, keep last 14 turns for rich memory
  const priorTurns = history
    .filter((m) => m.id !== 'welcome')
    .slice(-14)
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text }],
    }));

  // Ensure the last turn is the user's current prompt
  const contents =
    priorTurns.length > 0 &&
    priorTurns[priorTurns.length - 1].role === 'user' &&
    priorTurns[priorTurns.length - 1].parts[0].text === prompt
      ? priorTurns
      : [...priorTurns, { role: 'user', parts: [{ text: prompt }] }];

  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemInstruction }] },
            contents,
            generationConfig: { temperature: 0.85, maxOutputTokens: 650 },
          }),
        }
      );
      if (!res.ok) continue;
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!rawText) continue;

      const { cleanText, bookQueries } = parseBookTags(rawText);
      const books = await hydrateBookQueries(bookQueries);

      const foldedPrompt = foldTr(prompt);
      const actions: AssistantAction[] = [];
      if (foldedPrompt.includes('blog') || foldedPrompt.includes('yazi')) {
        actions.push({ label: 'Blog Sekmesine Git', href: '/(tabs)/blog' });
      } else if (foldedPrompt.includes('ayar') || foldedPrompt.includes('avatar')) {
        actions.push({ label: 'Hesap Ayarları', href: '/settings' });
      }

      return { text: cleanText, books, actions: actions.length ? actions : undefined };
    } catch {
      continue;
    }
  }
  return null;
}

/* ---------- Smart Context-Aware Local Fallback Engine ---------- */

const STOP_WORDS = new Set([
  'bana',
  'bir',
  'sey',
  'kitap',
  'kitaplar',
  'oner',
  'onerir',
  'onerir misin',
  'misin',
  'musun',
  'mısın',
  'tavsiyesi',
  'tavsiye',
  'hakkinda',
  'benzer',
  'benzeri',
  'gibi',
  'olan',
  'cok',
  'daha',
  'biraz',
  'guzel',
  'iyi',
  'var',
  'mi',
  'ne',
  'nasil',
  'neden',
  'icin',
  'ile',
  'ama',
  'fakat',
  'veya',
  'ya',
  'da',
  'de',
  'bu',
  'su',
  'o',
  'ben',
  'sen',
  'biz',
  'okumak',
  'istiyorum',
  'ariyorum',
  'bul',
  'ver',
  'yaz',
  'soyle',
  'anlat',
]);

function extractSearchTopic(raw: string): string {
  const words = raw
    .replace(/[?!.,:;"'()]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(foldTr(w)));
  return words.slice(0, 4).join(' ').trim();
}

const MOOD_PROFILES: {
  keywords: string[];
  categoryId?: string;
  searchQuery?: string;
  replies: string[];
}[] = [
  {
    keywords: ['yalniz', 'huzun', 'agla', 'melankoli', 'duygusal', 'kirik', 'ozlem', 'nostalji'],
    categoryId: 'turkish',
    replies: [
      'İçin biraz burkulmuş belli… Kucağına kıvrılıp sessizce yanında oturdum. Böyle gecelerde insanı yargılamadan anlayan, sıcak şu kitaplar iyi gelir:',
      'Miyav… Kalbin biraz ağırlaşmış demek. Bazen en iyi teselli, başka birinin hikâyesinde soluklanmaktır. Raflardan şunları seçtim:',
    ],
  },
  {
    keywords: ['korku', 'karanlik', 'gotik', 'urpert', 'gerilim', 'kabus', 'vampir', 'perili'],
    searchQuery: 'gotik korku gizem',
    replies: [
      'Gece yarısı kulaklarım dikildi! Karanlık köşelerden senin için şu ürpertici kitapları çıkardım:',
      'Karanlık ve tekinsiz bir şeyler arıyorsun demek… Loş ışıkta okumalık tam havasına göre şunlara bir bak:',
    ],
  },
  {
    keywords: ['fantastik', 'buyu', 'masal', 'ejderha', 'peri', 'elf', 'diyar', 'mitoloji'],
    searchQuery: 'fantastik kurgu büyü',
    replies: [
      'Bambaşka dünyalara dalmak gibisi yok! Patimle rafları karıştırıp şu fantastik serileri seçtim:',
      'Büyü ve macera mı? Kuyruğum keyiften kıpırdadı bile. Al bakalım, şu kitapların kapağını arala:',
    ],
  },
  {
    keywords: ['romantik', 'ask', 'sevgi', 'kalp', 'tutku'],
    searchQuery: 'aşk romanı edebiyat',
    replies: [
      'Kalp ısıtan bir şeyler arıyorsun belli… Klişeye boğmayan, gerçekten güzel yazılmış şu hikâyeleri ayırdım:',
    ],
  },
  {
    keywords: ['bilim kurgu', 'uzay', 'distopya', 'gelecek', 'scifi', 'yapay zeka', 'zaman'],
    categoryId: 'scifi',
    replies: [
      'Yıldızların ötesine mi kaçıyoruz? Bilim kurgu ve distopya rafından senin için şu üç kitabı indirdim:',
    ],
  },
  {
    keywords: ['polisiye', 'gizem', 'suc', 'cinayet', 'dedektif', 'katil', 'sir'],
    categoryId: 'mystery',
    replies: [
      'Sırlar, ipuçları ve gölgeler… Tam meraklı bir kediye göre! Zihnini çalıştıracak şu polisiyelere göz gezdir bakalım:',
    ],
  },
  {
    keywords: ['felsefe', 'varolus', 'dusundurucu', 'stoaci', 'anlam', 'psikoloji', 'zihin', 'insan'],
    categoryId: 'philosophy',
    replies: [
      'Derin düşüncelere dalmışsın… Üst raflardan zihin açıcı şu eserleri senin için aşağı indirdim:',
    ],
  },
  {
    keywords: ['tarih', 'gecmis', 'medeniyet', 'savas', 'osmanli', 'antik'],
    categoryId: 'history',
    replies: [
      'Geçmişin izini sürmek her zaman keyiflidir. Tarih rafından senin için şu üç kitabı seçtim:',
    ],
  },
  {
    keywords: ['sikildim', 'akici', 'kisa', 'hizli', 'bir oturus', 'kolay', 'hafif', 'eglenceli'],
    searchQuery: 'kısa roman hikaye',
    replies: [
      'Sıkıntıdan patlamadan yetiştim! Seni ilk sayfadan yakalayıp tek nefeste bitirebileceğin şu kitaplara bak:',
    ],
  },
  {
    keywords: ['yagmur', 'kahve', 'cay', 'sonbahar', 'kis', 'battaniye', 'gece', 'huzur'],
    categoryId: 'turkish',
    replies: [
      'Sıcak bir fincan, loş bir lamba ve ağır ağır akan cümleler… Tam o ana yakışacak şu kitapları bıraktım:',
    ],
  },
];

function toKesfetWork(b: Book): Work {
  return {
    id: b.id,
    title: b.title,
    authors: b.authors,
    firstPublishDate: b.publishYear ? String(b.publishYear) : undefined,
    subjects: b.subjects ?? [],
    language: b.language,
    ratingSum: 0,
    ratingCount: 0,
    logCount: 1,
    editions: [],
  };
}

function pickPersonalizedTop(candidates: Book[], logs: Record<string, BookLog>, count = 3): Book[] {
  if (candidates.length <= count) return candidates;
  const logEntries = Object.values(logs);
  if (logEntries.length === 0) return shuffleList(candidates).slice(0, count);

  const byId = new Map<string, Book>();
  const works: Work[] = [];
  for (const b of candidates) {
    if (!byId.has(b.id)) {
      byId.set(b.id, b);
      works.push(toKesfetWork(b));
    }
  }
  const events: LogEvent[] = [];
  for (const l of logEntries) {
    if (!byId.has(l.book.id)) {
      byId.set(l.book.id, l.book);
      works.push(toKesfetWork(l.book));
    }
    const at = Date.parse(l.updatedAt) || Date.now();
    events.push({
      userId: 'me',
      workId: l.book.id,
      type: l.isFavorite ? 'like' : l.shelf === 'read' ? 'read' : 'want',
      rating: l.rating,
      at,
    });
  }

  const ctx = { works, events, userId: 'me' };
  const idx = buildIndex(ctx);
  const profile = buildTasteProfile(ctx, idx);
  const candidateSet = new Set(candidates.map((b) => b.id));
  const scored = works
    .filter((w) => candidateSet.has(w.id))
    .map((w) => ({
      work: w,
      score: affinity(profile, w) * 0.75 + Math.random() * 0.25,
    }));

  const picked = diversify(scored, count, 1, 0.12)
    .map((w) => byId.get(w.id))
    .filter((b): b is Book => Boolean(b));
  return picked.length > 0 ? picked : shuffleList(candidates).slice(0, count);
}

async function pickCategoryBooks(
  categoryId: string,
  excludeIds: Set<string>,
  logs: Record<string, BookLog> = {}
): Promise<Book[]> {
  const cat = DISCOVER_CATEGORIES.find((c) => c.id === categoryId) ?? DISCOVER_CATEGORIES[0];
  try {
    let fetched = await fetchCategoryBooks(cat);
    let filtered = fetched.filter((b) => !excludeIds.has(b.id));
    if (filtered.length < 3) {
      const freshPage = await fetchCategoryBooks(cat, { force: true });
      const merged = [...filtered, ...freshPage.filter((b) => !excludeIds.has(b.id))];
      const seen = new Set<string>();
      filtered = merged.filter((b) => {
        if (seen.has(b.id)) return false;
        seen.add(b.id);
        return true;
      });
      if (filtered.length === 0) fetched = freshPage;
    }
    const pool = filtered.length > 0 ? filtered : fetched;
    const chosen = pickPersonalizedTop(pool, logs, 3);
    if (chosen.length) cacheBooks(chosen);
    return chosen;
  } catch {
    return [];
  }
}

export async function generateAssistantReply(
  userText: string,
  history: AssistantMessage[],
  ctx: AssistantContextData
): Promise<AssistantMessage> {
  const id = `bot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const cleanPrompt = userText.trim();
  const folded = foldTr(cleanPrompt);
  const turnSeed = history.length + cleanPrompt.length;

  // 1. Real LLM path (Gemini 2.5 Flash) whenever an API key is configured
  const geminiResult = await askGemini(cleanPrompt, history, ctx);
  if (geminiResult) {
    return {
      id,
      role: 'assistant',
      text: geminiResult.text,
      books: geminiResult.books.length ? geminiResult.books : undefined,
      actions: geminiResult.actions,
      poweredBy: 'llm',
    };
  }

  // 2. Smart, context-aware local conversational engine
  const entries = Object.values(ctx.logs);
  const readLogs = entries.filter((l) => l.shelf === 'read');
  const readIds = new Set(readLogs.map((l) => l.book.id));
  const shownIds = new Set([
    ...readIds,
    ...history.flatMap((m) => m.books?.map((b) => b.id) ?? []),
  ]);

  // 2a. Follow-up intent ("başka", "devam", "yenile", "beğenmedim", "bir tane daha")
  if (
    folded.includes('baska') ||
    folded.includes('daha fazla') ||
    folded.includes('begenmedim') ||
    folded.includes('bir tane daha') ||
    folded === 'devam' ||
    folded === 'farkli'
  ) {
    const randomCat =
      DISCOVER_CATEGORIES[Math.floor(Math.random() * DISCOVER_CATEGORIES.length)];
    const fresh = await pickCategoryBooks(randomCat.id, shownIds, ctx.logs);
    return {
      id,
      role: 'assistant',
      text: pickVariant(
        [
          `Pekâlâ, zevkin oldukça seçici! Bu sefer ${randomCat.label.toLocaleLowerCase('tr-TR')} rafından patimle bambaşka üç kitap seçtim:`,
          `Miyav, bunlar içine sinmedi demek… Hemen başka bir rafa zıplayıp taze seçkiler getirdim:`,
        ],
        turnSeed
      ),
      books: fresh,
      poweredBy: 'local',
    };
  }

  // 2b. Blog writing / brainstorming helper
  if (
    folded.includes('blog') ||
    folded.includes('yazi yaz') ||
    folded.includes('inceleme yaz') ||
    folded.includes('baslik oner') ||
    folded.includes('taslak')
  ) {
    if (readLogs.length === 0) {
      return {
        id,
        role: 'assistant',
        text: 'Blog yazmak harika fikir ama kural belli: önce en az bir kitabı "Okudum" olarak loglamalısın! Bir kitap seçip Okudum işaretledikten sonra Blog sekmesine gel, sana başlık ve giriş paragrafı bile fısıldarım.',
        actions: [
          { label: 'Kitap Ara', href: '/(tabs)/search' },
          { label: 'Blog Sekmesi', href: '/(tabs)/blog' },
        ],
        poweredBy: 'local',
      };
    }
    const latestRead = [...readLogs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    const title = formatBookTitle(latestRead.book.title, latestRead.book.language);
    return {
      id,
      role: 'assistant',
      text: `Madem “${title}” kitabını bitirdin, bunun üzerine şahane bir blog yazısı çıkar! Şu açılardan birini deneyebilirsin:\n• Başlık fikri: “${title} Bittiğinde Aklımda Kalan Sessiz Yankılar”\n• Akış: Seni en çok sarsan sahne → altını çizdiğin bir cümle → kime tavsiye edersin.\nHazırsan Blog sekmesinden hemen yayınlayabilirsin!`,
      actions: [{ label: 'Blog Sekmesini Aç', href: '/(tabs)/blog' }],
      poweredBy: 'local',
    };
  }

  // 2c. Reading stats / diary reflection
  if (
    folded.includes('ozet') ||
    folded.includes('istatistik') ||
    folded.includes('kac kitap') ||
    folded.includes('ne kadar okudum') ||
    folded.includes('defter') ||
    folded.includes('durumum')
  ) {
    const topRated = entries
      .filter((l) => l.rating)
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0];
    const topPart = topRated
      ? ` En yüksek yıldızın ${topRated.rating}/5 ile “${formatBookTitle(topRated.book.title, topRated.book.language)}”.`
      : '';
    const blogCount = ctx.blogPosts?.length ?? 0;
    const blogPart = blogCount > 0 ? ` Ayrıca ${blogCount} blog yazın yayında.` : '';

    return {
      id,
      role: 'assistant',
      text:
        ctx.stats.totalRead === 0
          ? 'Okuma defterin henüz tertemiz — tek bir kitap bile Okudum olarak işaretlenmemiş! Hadi Keşfet’ten bir kitap seçip ilk sayfayı açalım.'
          : `Okuma defterine göz attım: ${ctx.stats.totalRead} kitap bitirdin, ${ctx.stats.totalWantToRead} kitap Okuyacağım rafında bekliyor, ${ctx.stats.totalFavorites} favorin var.${
              ctx.stats.averageRating ? ` Ortalama puanın ${ctx.stats.averageRating}/5.` : ''
            }${topPart}${blogPart}`,
      actions: [
        { label: 'Profile Git', href: '/(tabs)/profile' },
        { label: 'Kitaplığım', href: '/(tabs)/library' },
      ],
      poweredBy: 'local',
    };
  }

  // 2d. Persona / casual banter ("kimsin", "nasılsın", "ne yapıyorsun", "yaşın", "espri")
  if (
    folded.includes('kimsin') ||
    folded.includes('adin ne') ||
    folded.includes('kendinden bahset') ||
    folded.includes('kac yas')
  ) {
    return {
      id,
      role: 'assistant',
      text: 'Ben Meyav! Okumeow’un okuma arkadaşı kedisiyim. Sana ruh haline göre kitap önermek, yeni yazarlar keşfetmek ve kitaplar hakkında sohbet etmek için buradayım. Üstteki anahtar ikonundan ücretsiz bir Gemini API anahtarı eklersen her konuda sınırsız sohbet edebiliriz.',
      poweredBy: 'local',
    };
  }

  if (
    folded.includes('nasilsin') ||
    folded.includes('naber') ||
    folded.includes('ne yapiyorsun') ||
    folded.includes('ne haber')
  ) {
    return {
      id,
      role: 'assistant',
      text: pickVariant(
        [
          'Harikayım, yeni çıkan kitaplara göz gezdiriyordum! Sen nasılsın, bugün nasıl bir kitap iyi gelir sana?',
          'Gayet iyiyim, keyfim yerinde. Bugün neler okuyorsun ya da aklında nasıl bir hikâye var?',
        ],
        turnSeed
      ),
      poweredBy: 'local',
    };
  }

  if (
    folded.includes('merhaba') ||
    folded.includes('selam') ||
    folded.includes('gunaydin') ||
    folded.includes('iyi aksam') ||
    folded.includes('iyi geceler')
  ) {
    return {
      id,
      role: 'assistant',
      text: pickVariant(
        [
          'Selamlar, hoş geldin! Bugün nasıl bir kitap arıyorsun, birlikte seçelim mi?',
          'Merhaba! Aklında bir yazar, tür ya da ruh hali varsa söyle, hemen güzel öneriler çıkarayım.',
        ],
        turnSeed
      ),
      poweredBy: 'local',
    };
  }

  if (folded.includes('tesekkur') || folded.includes('sag ol') || folded.includes('eyvallah')) {
    return {
      id,
      role: 'assistant',
      text: 'Ne demek, her zaman! Başka bir kitap önerisi ya da sohbet için buradayım.',
      poweredBy: 'local',
    };
  }

  // 2e. Site help / settings / friends
  if (
    folded.includes('nasil kullan') ||
    folded.includes('yardim') ||
    folded.includes('ozellik') ||
    folded.includes('diyar') ||
    folded.includes('site')
  ) {
    return {
      id,
      role: 'assistant',
      text: 'Kısaca anlatayım: Keşfet’te Türkçe basımları gezersin, kitaba tıklayınca Okudum / Beğen / Okuyacağım işaretleyip yarım yıldızlı puan ve not bırakırsın. Okuduğun kitaplar için Blog sekmesinde uzun yazılar yayınlayabilir, Profil -> Profili Düzenle’den 4 favorini ve avatarını ayarlayabilirsin.',
      actions: [
        { label: 'Blog', href: '/(tabs)/blog' },
        { label: 'Hesap Ayarları', href: '/settings' },
      ],
      poweredBy: 'local',
    };
  }

  if (folded.includes('ayar') || folded.includes('avatar') || folded.includes('profil')) {
    return {
      id,
      role: 'assistant',
      text: 'Profilindeki “Profili Düzenle” kapısından girip adını, şehrini, biyografini, avatarını ve vitrindeki 4 favori kitabını düzenleyebilirsin.',
      actions: [{ label: 'Hesap Ayarlarını Aç', href: '/settings' }],
      poweredBy: 'local',
    };
  }

  if (folded.includes('arkadas') || folded.includes('takip')) {
    return {
      id,
      role: 'assistant',
      text: 'Profil sekmesinde giriş yapıp “Arkadaş Ekle” üzerinden kullanıcı adı arayabilir, arkadaşlarının okuma raflarını ve aktivitelerini görebilirsin.',
      actions: [{ label: 'Profile Git', href: '/(tabs)/profile' }],
      poweredBy: 'local',
    };
  }

  // 2f. Mood & genre understanding
  for (const mood of MOOD_PROFILES) {
    if (mood.keywords.some((k) => folded.includes(k))) {
      let picks: Book[] = [];
      if (mood.categoryId) {
        picks = await pickCategoryBooks(mood.categoryId, shownIds, ctx.logs);
      } else if (mood.searchQuery) {
        try {
          const found = await searchBooks(mood.searchQuery);
          const unseen = found.filter((b) => !shownIds.has(b.id));
          picks = shuffleList(unseen.length >= 3 ? unseen : found).slice(0, 3);
          if (picks.length) cacheBooks(picks);
        } catch {
          picks = [];
        }
      }
      return {
        id,
        role: 'assistant',
        text: pickVariant(mood.replies, turnSeed),
        books: picks.length ? picks : undefined,
        poweredBy: 'local',
      };
    }
  }

  // 2g. General recommendation intent
  if (
    folded.includes('bugun ne oku') ||
    folded.includes('ne okuyayim') ||
    folded.includes('buyulu') ||
    folded.includes('kitap sec') ||
    folded.includes('oner') ||
    folded.includes('tavsiye') ||
    folded.includes('ruh hal') ||
    folded.includes('fisilda')
  ) {
    const topic = extractSearchTopic(cleanPrompt);
    if (topic.length >= 3) {
      try {
        const found = await searchBooks(topic);
        const unseen = found.filter((b) => !shownIds.has(b.id));
        const finalBooks = shuffleList(unseen.length ? unseen : found).slice(0, 3);
        if (finalBooks.length > 0) {
          cacheBooks(finalBooks);
          return {
            id,
            role: 'assistant',
            text: `“${topic}” izini sürüp rafları karıştırdım — senin için şunları seçtim:`,
            books: finalBooks,
            poweredBy: 'local',
          };
        }
      } catch {
        // Fall through
      }
    }

    const wantBooks = entries.filter((l) => l.shelf === 'want_to_read').map((l) => l.book);
    if (wantBooks.length > 0 && turnSeed % 2 === 0) {
      const pick = pickVariant(wantBooks, turnSeed);
      cacheBooks([pick]);
      return {
        id,
        role: 'assistant',
        text: `Yeni kitap istemeden önce kendi Okuyacağım rafına baksana! “${formatBookTitle(pick.title, pick.language)}” orada seni bekliyor. Bugün ilk sayfasını arala bakalım:`,
        books: [pick],
        poweredBy: 'local',
      };
    }

    const variedCat =
      DISCOVER_CATEGORIES[Math.floor(Math.random() * DISCOVER_CATEGORIES.length)];
    const picks = await pickCategoryBooks(variedCat.id, shownIds, ctx.logs);
    return {
      id,
      role: 'assistant',
      text: `Bu sefer ${variedCat.label.toLocaleLowerCase('tr-TR')} rafından taze bir seçki çıkardım. Daha spesifik bir şey istersen bana ruh halini ya da sevdiğin bir yazarı söylemen yeterli:`,
      books: picks,
      poweredBy: 'local',
    };
  }

  // 2h. Smart free-text topic search + conversational reflection (never dead-end!)
  const extracted = extractSearchTopic(cleanPrompt);
  if (extracted.length >= 2) {
    try {
      const found = await searchBooks(extracted);
      const unseen = found.filter((b) => !shownIds.has(b.id));
      const top = shuffleList(unseen.length ? unseen : found).slice(0, 3);
      if (top.length > 0) {
        cacheBooks(top);
        return {
          id,
          role: 'assistant',
          text: `“${extracted}” dediğinde aklıma hemen şu raflar geldi — bir göz at, aradığın bunlardan biri değilse biraz daha detay ver:`,
          books: top,
          actions: [{ label: 'Tüm Sonuçları Ara', href: '/(tabs)/search' }],
          poweredBy: 'local',
        };
      }
    } catch {
      // Fall through to conversational prompt
    }
  }

  return {
    id,
    role: 'assistant',
    text: `“${cleanPrompt}” hakkında konuşmayı çok isterim! Şu an yerel kütüphane modundayım; bana sevdiğin bir yazar, tür ya da ruh hali söylersen hemen kitap önerebilirim. Her konuda gerçek bir yapay zeka gibi sohbet etmem için üstteki anahtar ikonundan ücretsiz Gemini API anahtarı ekleyebilirsin ✦`,
    poweredBy: 'local',
  };
}
