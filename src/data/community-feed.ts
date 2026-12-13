export type CommunityEntryKind = 'quote' | 'review' | 'blog';

export interface CommunityReader {
  id: string;
  name: string;
  username: string;
  city: string;
  avatarColor: string;
  bio: string;
  booksRead: number;
  followingCount: number;
  followersCount: number;
  followsYou?: boolean;
  favoriteBooks: string[];
  recentReadBooks: string[];
  wantToReadBooks: string[];
}

export interface CommunityFeedItem {
  id: string;
  kind: CommunityEntryKind;
  reader: CommunityReader;
  bookTitle: string;
  bookAuthor: string;
  rating?: number;
  headline?: string; // Used for blog posts
  text: string;
  page?: string; // Used for quotes
  timeAgo: string;
  likes: number;
}

export const COMMUNITY_READERS: Record<string, CommunityReader> = {
  defne: {
    id: 'r_defne',
    name: 'Defne Karaca',
    username: 'defnekaraca',
    city: 'İstanbul',
    avatarColor: '#7A1C2E',
    bio: 'Türk edebiyatı, eski sahaflar ve gece yarısı altını çizilen satırlar.',
    booksRead: 142,
    followingCount: 64,
    followersCount: 89,
    followsYou: true,
    favoriteBooks: ['Kürk Mantolu Madonna', 'Huzur', 'Sırça Fanus', 'Masumiyet Müzesi'],
    recentReadBooks: ['İnce Memed', 'Aylak Adam', 'İçimizdeki Şeytan', 'Bilinmeyen Bir Kadının Mektubu'],
    wantToReadBooks: ['Saatleri Ayarlama Enstitüsü', 'Puslu Kıtalar Atlası'],
  },
  kerem: {
    id: 'r_kerem',
    name: 'Kerem Yıldırım',
    username: 'keremyldrm',
    city: 'Ankara',
    avatarColor: '#586342',
    bio: 'Modern klasikler, tarih denemeleri ve uzun kahve molaları.',
    booksRead: 98,
    followingCount: 41,
    followersCount: 53,
    followsYou: true,
    favoriteBooks: ['Saatleri Ayarlama Enstitüsü', 'Karamazov Kardeşler', '1984', 'Suç ve Ceza'],
    recentReadBooks: ['Hayvan Çiftliği', 'Cesur Yeni Dünya', 'Dönüşüm', 'Satranç'],
    wantToReadBooks: ['Puslu Kıtalar Atlası', 'Körlük'],
  },
  eylul: {
    id: 'r_eylul',
    name: 'Eylül Demirtaş',
    username: 'eyluldmrts',
    city: 'İzmir',
    avatarColor: '#9B2743',
    bio: 'Şiir, psikolojik roman ve okuma günlüğü notları.',
    booksRead: 116,
    followingCount: 78,
    followersCount: 112,
    followsYou: true,
    favoriteBooks: ['Sırça Fanus', 'Kendine Ait Bir Oda', 'Aylak Adam', 'Bilinmeyen Bir Kadının Mektubu'],
    recentReadBooks: ['Küçük Prens', 'Yabancı', 'Şeker Portakalı', 'Uçurtma Avcısı'],
    wantToReadBooks: ['Sevgili Arsız Ölüm', 'Dönüşüm'],
  },
  arda: {
    id: 'r_arda',
    name: 'Arda Sönmez',
    username: 'ardasonmez',
    city: 'Eskişehir',
    avatarColor: '#6C584C',
    bio: 'Oğuz Atay, bilim kurgu ve yeraltı edebiyatı.',
    booksRead: 84,
    followingCount: 35,
    followersCount: 47,
    followsYou: false,
    favoriteBooks: ['Tutunamayanlar', 'Dune', 'Otomatik Portakal', 'Fahrenheit 451'],
    recentReadBooks: ['1984', 'Cesur Yeni Dünya', 'Dönüşüm', 'Körlük'],
    wantToReadBooks: ['Vakıf', 'Yeraltından Notlar'],
  },
  zeynep: {
    id: 'r_zeynep',
    name: 'Zeynep Aksoy',
    username: 'zeynepaksoy',
    city: 'Bursa',
    avatarColor: '#4A5D4E',
    bio: 'Fantastik dünyalar, Ursula K. Le Guin ve uzun seriler.',
    booksRead: 163,
    followingCount: 92,
    followersCount: 134,
    followsYou: true,
    favoriteBooks: ['Dune', 'Yerdeniz Büyücüsü', 'Yüzüklerin Efendisi', 'Hobbit'],
    recentReadBooks: ['Silmarillion', 'Harry Potter ve Felsefe Taşı', 'Puslu Kıtalar Atlası', 'Simyacı'],
    wantToReadBooks: ['Rüzgârın Adı', 'Sissoylu'],
  },
  mert: {
    id: 'r_mert',
    name: 'Mert Çelik',
    username: 'mertcelik',
    city: 'İstanbul',
    avatarColor: '#8B4A3A',
    bio: 'Rus edebiyatı, felsefe ve pazar sabahı denemeleri.',
    booksRead: 109,
    followingCount: 52,
    followersCount: 68,
    followsYou: false,
    favoriteBooks: ['Yeraltından Notlar', 'Suç ve Ceza', 'Yabancı', 'Böyle Buyurdu Zerdüşt'],
    recentReadBooks: ['Budala', 'Anna Karenina', 'Kumarbaz', 'Savaş ve Barış'],
    wantToReadBooks: ['Bulantı', 'Kendime Düşünceler'],
  },
  selin: {
    id: 'r_selin',
    name: 'Selin Öztürk',
    username: 'selinozturk',
    city: 'Kadıköy',
    avatarColor: '#8C6239',
    bio: 'Deneme, öykü ve bağımsız yayınevlerinin yeni basımları.',
    booksRead: 127,
    followingCount: 83,
    followersCount: 105,
    followsYou: true,
    favoriteBooks: ['Kendine Ait Bir Oda', 'Puslu Kıtalar Atlası', 'Sevgili Arsız Ölüm', 'Çavdar Tarlasında Çocuklar'],
    recentReadBooks: ['Kürk Mantolu Madonna', 'Masumiyet Müzesi', 'Kara Kitap', 'Sırça Fanus'],
    wantToReadBooks: ['Anayurt Oteli', 'Huzur'],
  },
  emir: {
    id: 'r_emir',
    name: 'Emir Kaya',
    username: 'emirkaya',
    city: 'Antalya',
    avatarColor: '#5B4F43',
    bio: 'Latin Amerika edebiyatı, polisiye ve kısa novellalar.',
    booksRead: 73,
    followingCount: 29,
    followersCount: 38,
    followsYou: false,
    favoriteBooks: ['Kırmızı Pazartesi', 'Yüzyıllık Yalnızlık', 'Beyoğlu Rapsodisi', 'Doğu Ekspresinde Cinayet'],
    recentReadBooks: ['Satranç', 'On Kişiydiler', 'Hayvan Çiftliği', 'Fareler ve İnsanlar'],
    wantToReadBooks: ['Dracula', 'Simyacı'],
  },
};

export function getCommunityReaderByUsername(username: string): CommunityReader | undefined {
  const target = username.trim().toLowerCase();
  return Object.values(COMMUNITY_READERS).find((r) => r.username.toLowerCase() === target);
}

export const MOCK_COMMUNITY_FEED: CommunityFeedItem[] = [
  {
    id: 'cf_1',
    kind: 'quote',
    reader: COMMUNITY_READERS.defne,
    bookTitle: 'Kürk Mantolu Madonna',
    bookAuthor: 'Sabahattin Ali',
    rating: 5,
    text: 'Dünyada en mühim şey, insanın kendi içine dönüp orada bir ses bulabilmesidir.',
    page: '114',
    timeAgo: '12 dk',
    likes: 18,
  },
  {
    id: 'cf_2',
    kind: 'review',
    reader: COMMUNITY_READERS.kerem,
    bookTitle: 'Saatleri Ayarlama Enstitüsü',
    bookAuthor: 'Ahmet Hamdi Tanpınar',
    rating: 4.5,
    text: 'İronisi o kadar ince ki gülerken bir yandan da bütün o telaşa hüzünleniyorsun. İkinci okuyuşta her detay daha da açıldı.',
    timeAgo: '38 dk',
    likes: 24,
  },
  {
    id: 'cf_3',
    kind: 'blog',
    reader: COMMUNITY_READERS.eylul,
    bookTitle: 'Sırça Fanus',
    bookAuthor: 'Sylvia Plath',
    rating: 4.5,
    headline: 'İncir Ağacı Metaforu ve Yirmili Yaşların Sessizliği',
    text: 'Plath’in dalların ucunda bekleyen hayatlar benzetmesi, karar verememe hâlini edebiyatta gördüğüm en dürüst cümlelerle anlatıyor.',
    timeAgo: '1 sa',
    likes: 31,
  },
  {
    id: 'cf_4',
    kind: 'quote',
    reader: COMMUNITY_READERS.arda,
    bookTitle: 'Tutunamayanlar',
    bookAuthor: 'Oğuz Atay',
    rating: 5,
    text: 'Kelimeler bazı anlamlara gelmiyor, albayım.',
    page: '208',
    timeAgo: '2 sa',
    likes: 42,
  },
  {
    id: 'cf_5',
    kind: 'review',
    reader: COMMUNITY_READERS.zeynep,
    bookTitle: 'Dune',
    bookAuthor: 'Frank Herbert',
    rating: 5,
    text: 'Sadece bilim kurgu değil; ekoloji, siyaset ve inanç üzerine kurulmuş devasa bir dünya. İthaki baskısıyla akıp gitti.',
    timeAgo: '3 sa',
    likes: 19,
  },
  {
    id: 'cf_6',
    kind: 'blog',
    reader: COMMUNITY_READERS.mert,
    bookTitle: 'Yeraltından Notlar',
    bookAuthor: 'Fyodor Dostoyevski',
    rating: 4.5,
    headline: 'Kendi Köşesine Çekilen İnsanın İç Savaşı',
    text: 'Kısa ama her paragrafı insanın yüzüne ayna tutuyor. Gece geç saatte, sessiz bir odada okumak bambaşka bir etki bırakıyor.',
    timeAgo: '4 sa',
    likes: 27,
  },
  {
    id: 'cf_7',
    kind: 'quote',
    reader: COMMUNITY_READERS.selin,
    bookTitle: 'Kendine Ait Bir Oda',
    bookAuthor: 'Virginia Woolf',
    rating: 5,
    text: 'Bir kadın kurmaca yazacaksa parası ve kendine ait bir odası olmalıdır.',
    page: '67',
    timeAgo: '5 sa',
    likes: 35,
  },
  {
    id: 'cf_8',
    kind: 'review',
    reader: COMMUNITY_READERS.emir,
    bookTitle: 'Kırmızı Pazartesi',
    bookAuthor: 'Gabriel García Márquez',
    rating: 4,
    text: 'Sonunu ilk cümleden bildiğin hâlde elinden bırakamadığın nadir novellalardan. Toplumsal sessizlik üzerine keskin bir anlatı.',
    timeAgo: '7 sa',
    likes: 14,
  },
];
