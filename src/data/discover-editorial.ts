export interface FeaturedAuthor {
  name: string;
  wikiTitle: string;
  era: string;
  query: string;
}

export interface LiteraryMovement {
  id: string;
  tag: string;
  title: string;
  description: string;
  summary: string;
  keyAuthors: string[];
  searchQuery: string;
  categoryId: string;
  accentHex: string;
}

export const FEATURED_AUTHORS: FeaturedAuthor[] = [
  { name: 'Sabahattin Ali', wikiTitle: 'Sabahattin_Ali', era: 'Türk Edebiyatı · 1907–1948', query: 'Sabahattin Ali' },
  { name: 'Dostoyevski', wikiTitle: 'Fyodor_Dostoyevski', era: 'Rus Klasikleri · 1821–1881', query: 'Fyodor Dostoevsky' },
  { name: 'Virginia Woolf', wikiTitle: 'Virginia_Woolf', era: 'Modernizm · 1882–1941', query: 'Virginia Woolf' },
  { name: 'Oğuz Atay', wikiTitle: 'Oğuz_Atay', era: 'Türk Modernizmi · 1934–1977', query: 'Oğuz Atay' },
  { name: 'Albert Camus', wikiTitle: 'Albert_Camus', era: 'Varoluşçuluk · 1913–1960', query: 'Albert Camus' },
  { name: 'Franz Kafka', wikiTitle: 'Franz_Kafka', era: 'Modernizm · 1883–1924', query: 'Franz Kafka' },
  { name: 'Ursula K. Le Guin', wikiTitle: 'Ursula_K._Le_Guin', era: 'Fantastik & Bilim Kurgu', query: 'Ursula K. Le Guin' },
  { name: 'Ahmet Hamdi Tanpınar', wikiTitle: 'Ahmet_Hamdi_Tanpınar', era: 'Türk Edebiyatı · 1901–1962', query: 'Ahmet Hamdi Tanpınar' },
  { name: 'Stefan Zweig', wikiTitle: 'Stefan_Zweig', era: 'Avusturya Edebiyatı · 1881–1942', query: 'Stefan Zweig' },
  { name: 'Tezer Özlü', wikiTitle: 'Tezer_Özlü', era: 'Türk Edebiyatı · 1943–1986', query: 'Tezer Özlü' },
  { name: 'George Orwell', wikiTitle: 'George_Orwell', era: 'Distopya · 1903–1950', query: 'George Orwell' },
  { name: 'Sait Faik Abasıyanık', wikiTitle: 'Sait_Faik_Abasıyanık', era: 'Öykü · 1906–1954', query: 'Sait Faik Abasıyanık' },
];

export const LITERARY_MOVEMENTS: LiteraryMovement[] = [
  {
    id: 'turkish-modernism',
    tag: 'Edebiyat Akımı',
    title: 'Türk Modernizmi',
    description: 'Bireyin iç dünyasını, yabancılaşmayı ve İstanbul’un dönüşümünü anlatan başyapıtlar.',
    summary:
      '1950 sonrası Türk edebiyatında klasik olay örgüsünün yerini bilinç akışı, iç monolog ve ironik anlatım aldı. Doğu-Batı gerilimi, zaman algısı ve modern kentte bireyin yalnızlığı bu dönemin temel izleklerini oluşturur.',
    keyAuthors: ['Oğuz Atay', 'Ahmet Hamdi Tanpınar', 'Tezer Özlü', 'Sait Faik Abasıyanık'],
    searchQuery: 'Oğuz Atay Ahmet Hamdi Tanpınar Yusuf Atılgan',
    categoryId: 'turkish',
    accentHex: '#7A1C2E',
  },
  {
    id: 'existentialism',
    tag: 'Felsefe & Kurgu',
    title: 'Varoluşçuluk',
    description: 'Özgürlük, anlam arayışı ve insanın kendi seçimleriyle yüzleşmesini işleyen metinler.',
    summary:
      'Varoluşçuluk, insanın dünyaya önceden belirlenmiş bir özle gelmediğini; kendi eylemleri ve seçimleriyle kimliğini kurduğunu savunur. Saçma, özgürlük, sorumluluk ve yabancılaşma kavramları hem felsefe metinlerinde hem de romanlarda derin izler bırakmıştır.',
    keyAuthors: ['Albert Camus', 'Franz Kafka', 'Dostoyevski'],
    searchQuery: 'Albert Camus Sartre Kierkegaard',
    categoryId: 'philosophy',
    accentHex: '#4F5D3B',
  },
  {
    id: 'dystopia-scifi',
    tag: 'Koleksiyon',
    title: 'Distopya & Uzak Yarınlar',
    description: 'Toplumsal düzeni, teknolojiyi ve insan doğasını sorgulayan karanlık ve çarpıcı dünyalar.',
    summary:
      'Distopya edebiyatı, bugünün politik, teknolojik ve ekolojik eğilimlerini uç noktalara taşıyarak okura bir uyarı aynası tutar. Gözetim toplumları, bellek silinmesi ve özgürlük mücadelesi bu seçkinin merkezindedir.',
    keyAuthors: ['George Orwell', 'Ursula K. Le Guin'],
    searchQuery: 'George Orwell Aldous Huxley Ray Bradbury',
    categoryId: 'scifi',
    accentHex: '#3B5266',
  },
  {
    id: 'world-classics',
    tag: 'Seçki',
    title: 'Zamansız Dünya Klasikleri',
    description: 'Yüzyıllar geçse de insan ruhunun derinliklerine ayna tutmaya devam eden büyük romanlar.',
    summary:
      '19. ve erken 20. yüzyıl dünya edebiyatının zirveleri; vicdan, tutku, toplumsal adalet ve insan psikolojisinin en ince katmanlarını evrensel bir dille işler.',
    keyAuthors: ['Dostoyevski', 'Stefan Zweig', 'Virginia Woolf'],
    searchQuery: 'Dostoyevski Tolstoy Stefan Zweig',
    categoryId: 'classics',
    accentHex: '#6B4423',
  },
  {
    id: 'short-stories',
    tag: 'Koleksiyon',
    title: 'Kısa Öykü Ustaları',
    description: 'Az sözcükle koca bir hayatı sığdıran, tek oturuşta iz bırakan öykü kitapları.',
    summary:
      'Modern öykücülük, büyük olaylardan ziyade sıradan bir anın içindeki sarsıntıyı, insan yüzlerindeki kısa parıltıyı ve gündelik hayatın şiirselliğini yakalar.',
    keyAuthors: ['Sait Faik Abasıyanık', 'Sabahattin Ali'],
    searchQuery: 'Sait Faik Abasıyanık Anton Çehov Sabahattin Ali',
    categoryId: 'short_stories',
    accentHex: '#5C3A58',
  },
];

export interface AuthorProfileSummary {
  imageUrl?: string;
  bio?: string;
}

const authorSummaryCache = new Map<string, AuthorProfileSummary>();

export async function fetchAuthorSummary(
  wikiTitle: string,
  signal?: AbortSignal
): Promise<AuthorProfileSummary> {
  const cached = authorSummaryCache.get(wikiTitle);
  if (cached) return cached;

  try {
    const res = await fetch(
      `https://tr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiTitle)}`,
      { signal }
    );
    if (!res.ok) return {};
    const data = (await res.json()) as {
      thumbnail?: { source?: string };
      extract?: string;
    };
    const result: AuthorProfileSummary = {
      imageUrl: data.thumbnail?.source,
      bio: data.extract?.trim(),
    };
    authorSummaryCache.set(wikiTitle, result);
    return result;
  } catch {
    return {};
  }
}
