export type ShelfType = 'read' | 'want_to_read';

export interface Book {
  id: string;
  title: string;
  authors: string[];
  coverId?: number;
  coverUrl?: string;
  publishYear?: number;
  /** Full publication date string when available (e.g. "2018-10-16" or "2018"). */
  publishedDate?: string;
  pageCount?: number;
  subjects?: string[];
  description?: string;
  isbn?: string;
  /** Open Library edition id (OL…M) of the displayed edition. */
  editionKey?: string;
  /** Turkish or edition publisher name (e.g. "Yapı Kredi Yayınları", "Can Yayınları"). */
  publisher?: string;
  /** Language of the displayed edition (ISO 639-2, e.g. 'tur', 'eng'). */
  language?: string;
  /** Language of `description` ('en' means translation was unavailable). */
  descriptionLang?: 'tr' | 'en';
}

export interface BookQuote {
  id: string;
  text: string;
  page?: string;
}

export interface BookLog {
  book: Book;
  shelf?: ShelfType;
  isFavorite: boolean;
  rating?: number; // 0.5 to 5
  review?: string;
  readDate?: string; // e.g. '2026-12-11'
  isReread?: boolean;
  tags?: string[];
  quotes?: BookQuote[];
  updatedAt: string;
}

export interface LocalProfileSettings {
  username: string;
  givenName: string;
  familyName: string;
  email: string;
  location: string;
  website: string;
  bio: string;
  avatarUri?: string;
  avatarColor?: string;
  /** Up to 4 ordered favorite book IDs (empty string = empty slot). */
  favoriteBookIds: string[];
  showWantOnProfile: boolean;
}

export interface LibraryStats {
  totalRead: number;
  totalWantToRead: number;
  totalFavorites: number;
  totalReviews: number;
  averageRating: number;
  ratingDistribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface BlogPost {
  id: string;
  book: Book;
  title: string;
  body: string;
  tags: string[];
  authorName: string;
  authorUsername?: string;
  authorAvatarUri?: string;
  authorAvatarColor?: string;
  rating?: number;
  containsSpoilers: boolean;
  createdAt: string;
  updatedAt: string;
}
