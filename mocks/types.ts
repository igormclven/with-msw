export type FailureMode = "none" | "server" | "network";

export type SortOrder = "relevance" | "title" | "rating" | "newest";

export interface Book {
  id: string;
  slug: string;
  title: string;
  author: string;
  description: string;
  genre: string;
  publishedYear: number;
  coverUrl: string;
  featured: boolean;
}

export interface Review {
  id: string;
  bookId: string;
  author: string;
  title: string;
  body: string;
  rating: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewInput {
  author: string;
  title: string;
  body: string;
  rating: number;
}

export interface BookSummary extends Book {
  averageRating: number;
  reviewCount: number;
}

export interface RatingSummary {
  average: number;
  count: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface BookDetails {
  book: Book;
  reviews: Review[];
  ratingSummary: RatingSummary;
}

export interface MockConfig {
  latencyMs: number;
  failureMode: FailureMode;
}

export interface RequestLogEntry {
  id: string;
  method: string;
  path: string;
  status: number;
  durationMs: number;
  timestamp: string;
}

export interface BootstrapData {
  books: Book[];
  reviews: Review[];
  config: MockConfig;
}

export interface BooksResponse {
  items: BookSummary[];
  total: number;
}

export interface BookQuery {
  q?: string;
  genre?: string;
  minRating?: number;
  sort: SortOrder;
}

export interface MockDatabase {
  books: Book[];
  reviews: Review[];
}
