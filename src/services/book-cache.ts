import type { Book } from '@/types/book';

const cache = new Map<string, Book>();

export function cacheBooks(books: Book[]): void {
  for (const book of books) {
    cache.set(book.id, book);
  }
}

export function getCachedBook(id: string): Book | undefined {
  return cache.get(id);
}

export function getAllCachedBooks(): Book[] {
  return Array.from(cache.values());
}
