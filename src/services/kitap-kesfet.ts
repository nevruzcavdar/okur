/**
 * kitap-kesfet.ts
 * Letterboxd tarzı kitap uygulaması için: keşfet rafları, arama ve edition birleştirme.
 * Bağımlılık yok, saf TypeScript. Backend'de de istemcide de çalışır.
 *
 * ÖNEMLİ KAVRAM: "Work" = kitabın kendisi (Suç ve Ceza). "Edition" = baskı (Can Yayınları 2019, İş Bankası 2015...).
 * Kullanıcı log'ları, puanlar, keşfet, arama hep WORK üzerinden çalışır. Edition sadece detay sayfasında görünür.
 */

// ───────────────────────── TİPLER ─────────────────────────

export interface Edition {
  id: string;
  isbn13?: string;
  isbn10?: string;
  title: string;
  publisher?: string;
  publishDate?: string; // BASKI tarihi (ISO: "2019", "2019-05", "2019-05-14")
  language?: string;    // "tr", "en"...
  pageCount?: number;
  coverUrl?: string;
  format?: string;      // ciltli, karton kapak, e-kitap...
}

export interface Work {
  id: string;
  title: string;
  originalTitle?: string;
  authors: string[];
  firstPublishDate?: string; // İLK yayın tarihi. "Yeni çıkanlar" sadece buna bakar, baskı tarihine değil.
  subjects: string[];        // normalize slug: "felsefe", "turk-edebiyati", "psikoloji"
  language?: string;
  description?: string;
  ratingSum: number;         // 0-5 ölçeği, tüm puanların toplamı
  ratingCount: number;
  logCount: number;          // kaç kişi okudu/logladı (toplam)
  editions: Edition[];
}

export type EventType = 'read' | 'review' | 'rate' | 'like' | 'want';

export interface LogEvent {
  userId: string;
  workId: string;
  type: EventType;
  rating?: number; // 0-5
  at: number;      // ms timestamp
}

export interface Ctx {
  works: Work[];
  events: LogEvent[];
  now?: number;
  userId?: string;
  friendIds?: Set<string>;
}

// ───────────────────────── YARDIMCILAR ─────────────────────────

const DAY = 86_400_000;

const decay = (at: number, now: number, halfLifeDays: number) =>
  Math.pow(0.5, Math.max(0, now - at) / DAY / halfLifeDays);

export function parseDate(s?: string): number | undefined {
  if (!s) return undefined;
  const [y, m = '1', d = '1'] = s.split('-');
  const t = Date.UTC(+y, +m - 1, +d);
  return Number.isNaN(t) ? undefined : t;
}

/** Türkçe uyumlu normalize: İ/ı, ş, ğ, ç, ö, ü, noktalama hepsi düzleşir. */
export function fold(s: string): string {
  return s
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const tokenize = (s: string) => fold(s).split(' ').filter(Boolean);

function withinDistance(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return false;
    prev = cur;
  }
  return prev[b.length] <= max;
}

/** Bayes ortalaması: 2 oyla 5.0 olan kitap, 2000 oyla 4.6 olanı geçemesin. */
function bayesRating(w: Work, C: number, m = 20): number {
  const v = w.ratingCount;
  if (!v) return C;
  return (v / (v + m)) * (w.ratingSum / v) + (m / (v + m)) * C;
}

// ───────────────────────── İNDEKS ─────────────────────────

export interface Index {
  now: number;
  byId: Map<string, Work>;
  globalMean: number;
  authorPop: Map<string, number>;
  maxAuthorPop: number;
}

export function buildIndex(ctx: Ctx): Index {
  const now = ctx.now ?? Date.now();
  const byId = new Map(ctx.works.map((w) => [w.id, w]));
  let sum = 0;
  let cnt = 0;
  const authorPop = new Map<string, number>();
  for (const w of ctx.works) {
    sum += w.ratingSum;
    cnt += w.ratingCount;
    for (const a of w.authors) authorPop.set(fold(a), (authorPop.get(fold(a)) ?? 0) + w.logCount);
  }
  return {
    now,
    byId,
    globalMean: cnt ? sum / cnt : 3.6,
    authorPop,
    maxAuthorPop: Math.max(1, ...authorPop.values()),
  };
}

const EVENT_WEIGHT: Record<EventType, number> = { read: 1, review: 2, rate: 1, like: 1.5, want: 0.7 };

/** Zaman azalmalı "ilgi" skoru. Spam'i önlemek için kullanıcı+kitap+tip tekilleştirilir. */
function buzzMap(
  ctx: Ctx,
  idx: Index,
  opts: { halfLifeDays?: number; windowDays?: number; onlyUsers?: Set<string> } = {}
) {
  const { halfLifeDays = 3, windowDays = 14, onlyUsers } = opts;
  const seen = new Set<string>();
  const buzz = new Map<string, number>();
  const users = new Map<string, Set<string>>();
  for (const e of ctx.events) {
    if (idx.now - e.at > windowDays * DAY) continue;
    if (onlyUsers && !onlyUsers.has(e.userId)) continue;
    const k = `${e.userId}|${e.workId}|${e.type}`;
    if (seen.has(k)) continue;
    seen.add(k);
    buzz.set(
      e.workId,
      (buzz.get(e.workId) ?? 0) + EVENT_WEIGHT[e.type] * decay(e.at, idx.now, halfLifeDays)
    );
    if (!users.has(e.workId)) users.set(e.workId, new Set());
    users.get(e.workId)!.add(e.userId);
  }
  return { buzz, users };
}

const normalizeBy = (m: Map<string, number>) => {
  const max = Math.max(1e-9, ...m.values());
  return (id: string) => Math.log1p(m.get(id) ?? 0) / Math.log1p(max);
};

// ───────────────────────── ZEVK PROFİLİ (KİŞİSELLEŞTİRME) ─────────────────────────

const bump = (m: Map<string, number>, k: string, v: number) => m.set(k, (m.get(k) ?? 0) + v);

export function buildTasteProfile(ctx: Ctx, idx: Index): Map<string, number> {
  const profile = new Map<string, number>();
  if (!ctx.userId) return profile;
  for (const e of ctx.events) {
    if (e.userId !== ctx.userId) continue;
    const w = idx.byId.get(e.workId);
    if (!w) continue;
    const base =
      e.rating != null
        ? (e.rating - 3) / 2 // 1★ → -1, 5★ → +1
        : e.type === 'like'
          ? 1
          : e.type === 'read'
            ? 0.6
            : 0.4;
    const weight = base * decay(e.at, idx.now, 365);
    const sN = Math.sqrt(Math.max(1, w.subjects.length));
    for (const s of w.subjects) bump(profile, `s:${s}`, weight / sN);
    for (const a of w.authors) bump(profile, `a:${fold(a)}`, weight * 1.5);
    if (w.language) bump(profile, `l:${w.language}`, weight * 0.3);
  }
  return profile;
}

/** 0..1 arası. Profil boşsa nötr (0.5). */
export function affinity(profile: Map<string, number>, w: Work): number {
  if (!profile.size) return 0.5;
  let dot = 0;
  const sN = Math.sqrt(Math.max(1, w.subjects.length));
  for (const s of w.subjects) dot += (profile.get(`s:${s}`) ?? 0) / sN;
  for (const a of w.authors) dot += (profile.get(`a:${fold(a)}`) ?? 0) * 1.5;
  if (w.language) dot += (profile.get(`l:${w.language}`) ?? 0) * 0.3;
  return (Math.tanh(dot / 3) + 1) / 2;
}

function userSeen(ctx: Ctx): Set<string> {
  const s = new Set<string>();
  if (!ctx.userId) return s;
  for (const e of ctx.events) if (e.userId === ctx.userId && e.type !== 'want') s.add(e.workId);
  return s;
}

// ───────────────────────── ÇEŞİTLİLİK ─────────────────────────

export interface ScoredWork {
  work: Work;
  score: number;
}

/** Aynı yazar/aynı alt tür arka arkaya dolmasın diye açgözlü seçim. */
export function diversify(
  items: ScoredWork[],
  limit: number,
  maxPerAuthor = 1,
  subjectPenalty = 0.12
): Work[] {
  const pool = [...items].sort((a, b) => b.score - a.score);
  const out: Work[] = [];
  const authorCount = new Map<string, number>();
  const subjectCount = new Map<string, number>();
  while (out.length < limit && pool.length) {
    let bestI = -1;
    let bestS = -Infinity;
    for (let i = 0; i < pool.length; i++) {
      const { work, score } = pool[i];
      if (work.authors.some((a) => (authorCount.get(fold(a)) ?? 0) >= maxPerAuthor)) continue;
      const pen = work.subjects.reduce((p, s) => p + (subjectCount.get(s) ?? 0) * subjectPenalty, 0);
      if (score - pen > bestS) {
        bestS = score - pen;
        bestI = i;
      }
    }
    if (bestI < 0) break;
    const [pick] = pool.splice(bestI, 1);
    out.push(pick.work);
    for (const a of pick.work.authors) bump(authorCount, fold(a), 1);
    for (const s of pick.work.subjects) bump(subjectCount, s, 1);
  }
  return out;
}

// ───────────────────────── KEŞFET RAFLARI ─────────────────────────

/**
 * "Yeni çıkanlar": SADECE ilk yayın tarihi son N gün içinde olanlar.
 * Tarihi bilinmeyen kitap asla girmez (15 yıllık kitabın yeni çıkanlarda görünmesinin klasik sebebi budur).
 */
export function newReleases(
  ctx: Ctx,
  opts: { windowDays?: number; limit?: number; subject?: string } = {}
): Work[] {
  const { windowDays = 365, limit = 20, subject } = opts;
  const idx = buildIndex(ctx);
  const { buzz } = buzzMap(ctx, idx, { halfLifeDays: 7, windowDays: 30 });
  const nb = normalizeBy(buzz);
  const profile = buildTasteProfile(ctx, idx);
  const seen = userSeen(ctx);

  const scored: ScoredWork[] = [];
  for (const w of ctx.works) {
    const t = parseDate(w.firstPublishDate);
    if (t === undefined) continue;
    if (t < idx.now - windowDays * DAY || t > idx.now + 30 * DAY) continue;
    if (subject && !w.subjects.includes(subject)) continue;
    if (seen.has(w.id)) continue;
    const fresh = decay(t, idx.now, 90);
    // Yeni kitabın henüz log'u yoktur (cold start): yazarın diğer kitaplarının popülerliği ön bilgi olur.
    const authorPrior =
      Math.max(0, ...w.authors.map((a) => Math.log1p(idx.authorPop.get(fold(a)) ?? 0))) /
      Math.log1p(idx.maxAuthorPop);
    const score = 0.35 * fresh + 0.25 * nb(w.id) + 0.25 * authorPrior + 0.15 * affinity(profile, w);
    scored.push({ work: w, score });
  }
  return diversify(scored, limit);
}

/** "Bu hafta popüler": son 7 günde ivme kazananlar (toplam okunma değil, hız). */
export function trendingThisWeek(
  ctx: Ctx,
  opts: { limit?: number; minUsers?: number } = {}
): Work[] {
  const { limit = 20, minUsers = 3 } = opts;
  const idx = buildIndex(ctx);
  const { buzz, users } = buzzMap(ctx, idx, { halfLifeDays: 2.5, windowDays: 7 });
  const profile = buildTasteProfile(ctx, idx);
  const seen = userSeen(ctx);
  const nb = normalizeBy(buzz);

  const scored: ScoredWork[] = [];
  for (const [id] of buzz) {
    const w = idx.byId.get(id);
    if (!w || seen.has(id)) continue;
    if ((users.get(id)?.size ?? 0) < minUsers) continue; // 1-2 kişinin spam'i trend olmasın
    const quality = (bayesRating(w, idx.globalMean) - 2.5) / 2.5;
    scored.push({
      work: w,
      score: 0.65 * nb(id) + 0.2 * Math.max(0, quality) + 0.15 * affinity(profile, w),
    });
  }
  return diversify(scored, limit);
}

/** Kategori rafı (Türk edebiyatı, felsefe, psikoloji...). Yeni + kaliteli + sana uygun, karışık. */
export function categoryShelf(
  ctx: Ctx,
  subject: string,
  opts: { limit?: number; minRatings?: number } = {}
): Work[] {
  const { limit = 20, minRatings = 5 } = opts;
  const idx = buildIndex(ctx);
  const { buzz } = buzzMap(ctx, idx, { halfLifeDays: 14, windowDays: 60 });
  const nb = normalizeBy(buzz);
  const profile = buildTasteProfile(ctx, idx);
  const seen = userSeen(ctx);

  const scored: ScoredWork[] = [];
  for (const w of ctx.works) {
    if (!w.subjects.includes(subject) || seen.has(w.id)) continue;
    if (w.ratingCount < minRatings) continue; // kalite sinyali olmayan rafa girmesin
    const quality = Math.max(0, (bayesRating(w, idx.globalMean) - 2.5) / 2.5);
    const t = parseDate(w.firstPublishDate);
    const recency = t ? decay(t, idx.now, 365 * 5) : 0.2;
    scored.push({
      work: w,
      score: 0.35 * quality + 0.25 * nb(w.id) + 0.25 * affinity(profile, w) + 0.15 * recency,
    });
  }
  return diversify(scored, limit);
}

/** "Arkadaşların okuyor": arkadaş aktivitesi, taze olan ve henüz okumadıkların. */
export function friendsPicks(
  ctx: Ctx,
  opts: { limit?: number } = {}
): { work: Work; friends: string[] }[] {
  const { limit = 20 } = opts;
  if (!ctx.friendIds?.size) return [];
  const idx = buildIndex(ctx);
  const seen = userSeen(ctx);
  const score = new Map<string, number>();
  const who = new Map<string, Set<string>>();
  const dedupe = new Set<string>();
  for (const e of ctx.events) {
    if (!ctx.friendIds.has(e.userId) || seen.has(e.workId)) continue;
    if (idx.now - e.at > 30 * DAY || e.type === 'want') continue;
    const k = `${e.userId}|${e.workId}|${e.type}`;
    if (dedupe.has(k)) continue;
    dedupe.add(k);
    const ratingBoost = e.rating != null && e.rating < 3 ? 0.2 : 1;
    bump(score, e.workId, EVENT_WEIGHT[e.type] * ratingBoost * decay(e.at, idx.now, 7));
    if (!who.has(e.workId)) who.set(e.workId, new Set());
    who.get(e.workId)!.add(e.userId);
  }
  const items = [...score]
    .map(([id, s]) => ({ work: idx.byId.get(id)!, score: s + 0.5 * (who.get(id)!.size - 1) }))
    .filter((x) => x.work);
  return items
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => ({ work: x.work, friends: [...who.get(x.work.id)!] }));
}

/** Ana sayfa: hepsini tek çağrıda ver. */
export function exploreHome(
  ctx: Ctx,
  subjects: string[] = ['turk-edebiyati', 'felsefe', 'psikoloji']
) {
  return {
    trending: trendingThisWeek(ctx),
    newReleases: newReleases(ctx),
    friends: friendsPicks(ctx),
    shelves: Object.fromEntries(subjects.map((s) => [s, categoryShelf(ctx, s)])),
  };
}

// ───────────────────────── ARAMA ─────────────────────────

export interface SearchDoc {
  work: Work;
  titles: string[]; // ana + orijinal + baskı başlıkları (fold'lu)
  authors: string[];
  tokens: string[];
  isbns: Map<string, Edition>;
}

export function buildSearchIndex(works: Work[]): SearchDoc[] {
  return works.map((work) => {
    const titles = [
      ...new Set(
        [work.title, work.originalTitle, ...work.editions.map((e) => e.title)]
          .filter(Boolean)
          .map((t) => fold(t!))
      ),
    ];
    const authors = work.authors.map(fold);
    const isbns = new Map<string, Edition>();
    for (const e of work.editions) {
      if (e.isbn13) isbns.set(e.isbn13, e);
      if (e.isbn10) isbns.set(e.isbn10, e);
    }
    return {
      work,
      titles,
      authors,
      tokens: [...new Set([...titles, ...authors].flatMap((s) => s.split(' ')))],
      isbns,
    };
  });
}

function tokenScore(qt: string, tokens: string[], isLast: boolean): number {
  let best = 0;
  for (const t of tokens) {
    if (t === qt) return 10;
    if (qt.length >= 2 && t.startsWith(qt)) best = Math.max(best, isLast ? 8 : 5);
    else if (qt.length >= 4 && withinDistance(qt, t, qt.length >= 8 ? 2 : 1))
      best = Math.max(best, 4);
  }
  return best;
}

export function searchIndexedWorks(
  docs: SearchDoc[],
  query: string,
  opts: { limit?: number; globalMean?: number } = {}
): { work: Work; edition?: Edition; score: number }[] {
  const { limit = 20, globalMean = 3.6 } = opts;
  const raw = query.replace(/[-\s]/g, '');

  // 1) ISBN araması
  if (/^\d{10}(\d{3})?$/.test(raw) || /^\d{9}[\dXx]$/.test(raw)) {
    return docs.flatMap((d) => {
      const ed = d.isbns.get(raw);
      return ed ? [{ work: d.work, edition: ed, score: 1000 }] : [];
    });
  }

  const qTokens = tokenize(query);
  if (!qTokens.length) return [];
  const phrase = qTokens.join(' ');
  const results: { work: Work; score: number }[] = [];

  for (const d of docs) {
    let text = 0;

    // tam ifade eşleşmeleri
    for (const t of d.titles) {
      if (t === phrase) text = Math.max(text, 100);
      else if (t.startsWith(phrase)) text = Math.max(text, 85);
      else if (t.includes(phrase)) text = Math.max(text, 65);
    }
    for (const a of d.authors) {
      if (a === phrase) text = Math.max(text, 75);
      else if (a.includes(phrase)) text = Math.max(text, 60);
    }

    // token bazlı eşleşme (sıra bağımsız, yazım hatasına toleranslı)
    if (text === 0) {
      let sum = 0;
      let matched = 0;
      qTokens.forEach((qt, i) => {
        const s = tokenScore(qt, d.tokens, i === qTokens.length - 1);
        if (s > 0) {
          matched++;
          sum += s;
        }
      });
      const allowMiss = qTokens.length >= 4 ? 1 : 0;
      if (matched < qTokens.length - allowMiss) continue;
      text = Math.min(55, (sum / qTokens.length) * 5);
    }
    if (text <= 0) continue;

    // popülerlik: bilinmeyen bir baskı değil, herkesin aradığı kitap öne çıksın
    const w = d.work;
    const pop = Math.min(
      15,
      Math.log1p(w.logCount) * 2 + (bayesRating(w, globalMean) - globalMean) * 2
    );
    results.push({ work: w, score: text + pop });
  }
  return results.sort((a, b) => b.score - a.score).slice(0, limit);
}

// ───────────────────────── EDITION → WORK BİRLEŞTİRME ─────────────────────────

export interface RawEdition extends Edition {
  authors: string[];
  externalWorkId?: string;
  firstPublishYear?: number;
  subjects?: string[];
  description?: string;
}

const EDITION_NOISE =
  /\b(ciltli|ciltsiz|karton kapak|sert kapak|bez cilt|cep boy|kutulu|yeni baski|ozel baski|\d+ ?baski|baski|e ?kitap|kindle|sesli kitap|audiobook|paperback|hardcover)\b/g;

export function workKey(title: string, authors: string[]): string {
  const cleanTitle = fold(title.replace(/[(\[].*?[)\]]/g, ' ').split(':')[0])
    .replace(EDITION_NOISE, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  let a = authors[0] ?? '';
  if (a.includes(',')) a = a.split(',').reverse().join(' ');
  const surname = fold(a).split(' ').filter(Boolean).pop() ?? '';
  return `${cleanTitle}|${surname}`;
}

function pickRepresentative<T extends Edition>(eds: T[], preferLang: string): T {
  const score = (e: Edition) =>
    (e.coverUrl ? 4 : 0) +
    (e.language === preferLang ? 3 : 0) +
    (e.pageCount ? 1 : 0) +
    (e.isbn13 ? 1 : 0) +
    (parseDate(e.publishDate) ?? 0) / (DAY * 365 * 100);
  return [...eds].sort((a, b) => score(b) - score(a))[0];
}

export function groupEditionsIntoWorks(
  raw: RawEdition[],
  preferLang = 'tr'
): Omit<Work, 'ratingSum' | 'ratingCount' | 'logCount'>[] {
  const parent = raw.map((_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const union = (a: number, b: number) => {
    parent[find(a)] = find(b);
  };
  const seenKey = new Map<string, number>();

  raw.forEach((r, i) => {
    const keys = [
      r.externalWorkId && `ext:${r.externalWorkId}`,
      r.isbn13 && `isbn:${r.isbn13}`,
      `tak:${workKey(r.title, r.authors)}`,
    ].filter(Boolean) as string[];
    for (const k of keys) {
      if (seenKey.has(k)) union(i, seenKey.get(k)!);
      else seenKey.set(k, i);
    }
  });

  const groups = new Map<number, RawEdition[]>();
  raw.forEach((r, i) => {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root)!.push(r);
  });

  return [...groups.values()].map((eds) => {
    const rep = pickRepresentative(eds, preferLang);
    const years = eds.map((e) => e.firstPublishYear).filter((y): y is number => !!y);
    const dates = eds.map((e) => e.publishDate).filter(Boolean).sort() as string[];
    const firstPublishDate = years.length ? String(Math.min(...years)) : dates[0];
    return {
      id: eds.find((e) => e.externalWorkId)?.externalWorkId ?? `w_${rep.id}`,
      title: rep.title.split(':')[0].trim(),
      authors: rep.authors,
      firstPublishDate,
      subjects: [...new Set(eds.flatMap((e) => e.subjects ?? []))],
      language: rep.language,
      description: eds.find((e) => e.description)?.description,
      editions: eds.map(
        ({ authors: _a, externalWorkId: _e, firstPublishYear: _f, subjects: _s, description: _d, ...ed }) =>
          ed
      ),
    };
  });
}
