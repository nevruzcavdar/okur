export interface GoogleBooksImageLinks {
  smallThumbnail?: string;
  thumbnail?: string;
  small?: string;
  medium?: string;
  large?: string;
  extraLarge?: string;
}

export interface GoogleBooksIndustryIdentifier {
  type: 'ISBN_10' | 'ISBN_13' | 'ISSN' | 'OTHER' | string;
  identifier: string;
}

export interface GoogleBooksVolumeInfo {
  title?: string;
  subtitle?: string;
  authors?: string[];
  publisher?: string;
  publishedDate?: string;
  description?: string;
  industryIdentifiers?: GoogleBooksIndustryIdentifier[];
  pageCount?: number;
  categories?: string[];
  averageRating?: number;
  ratingsCount?: number;
  language?: string;
  imageLinks?: GoogleBooksImageLinks;
  infoLink?: string;
  previewLink?: string;
}

export interface GoogleBooksVolume {
  kind?: string;
  id: string;
  etag?: string;
  selfLink?: string;
  volumeInfo?: GoogleBooksVolumeInfo;
}

export interface GoogleBooksSearchResponse {
  kind: string;
  totalItems: number;
  items?: GoogleBooksVolume[];
}

export type GoogleBooksSearchFilter = 'all' | 'title' | 'author' | 'isbn';

export interface SearchGoogleBooksOptions {
  maxResults?: number;
  startIndex?: number;
  filter?: GoogleBooksSearchFilter;
  langRestrict?: string;
  orderBy?: 'relevance' | 'newest';
  printType?: 'all' | 'books' | 'magazines';
}
