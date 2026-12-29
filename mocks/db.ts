import { createSeedDatabase } from "./seed";
import type {
  Book,
  BookDetails,
  BookQuery,
  BookSummary,
  BooksResponse,
  MockDatabase,
  RatingSummary,
  Review,
  ReviewInput,
} from "./types";

let database = createSeedDatabase();

export function resetDatabase() {
  database = createSeedDatabase();
}

export function getDatabaseSnapshot(): MockDatabase {
  return structuredClone(database);
}

export function calculateRatingSummary(reviews: Review[]): RatingSummary {
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  for (const review of reviews) {
    const rating = Math.min(5, Math.max(1, Math.round(review.rating)));
    distribution[rating as 1 | 2 | 3 | 4 | 5] += 1;
  }

  const count = reviews.length;
  const total = reviews.reduce((sum, review) => sum + review.rating, 0);

  return {
    average: count === 0 ? 0 : Math.round((total / count) * 10) / 10,
    count,
    distribution,
  };
}

function summarizeBook(book: Book, reviews: Review[]): BookSummary {
  const bookReviews = reviews.filter((review) => review.bookId === book.id);
  const summary = calculateRatingSummary(bookReviews);

  return {
    ...book,
    averageRating: summary.average,
    reviewCount: summary.count,
  };
}

function relevanceScore(book: Book, query: string): number {
  if (!query) return 0;

  const title = book.title.toLocaleLowerCase();
  const author = book.author.toLocaleLowerCase();
  const description = book.description.toLocaleLowerCase();

  if (title === query) return 100;
  if (title.startsWith(query)) return 80;
  if (title.includes(query)) return 60;
  if (author.includes(query)) return 40;
  if (description.includes(query)) return 20;
  return 0;
}

export function listBooks(query: BookQuery): BooksResponse {
  const normalizedQuery = query.q?.trim().toLocaleLowerCase() ?? "";
  const normalizedGenre = query.genre?.trim().toLocaleLowerCase();
  const minimumRating = query.minRating ?? 0;

  const items = database.books
    .map((book) => ({ book, score: relevanceScore(book, normalizedQuery) }))
    .filter(({ book, score }) => {
      if (normalizedQuery && score === 0) return false;
      if (normalizedGenre && book.genre.toLocaleLowerCase() !== normalizedGenre) {
        return false;
      }
      return summarizeBook(book, database.reviews).averageRating >= minimumRating;
    })
    .map(({ book, score }) => ({
      summary: summarizeBook(book, database.reviews),
      score,
    }));

  items.sort((left, right) => {
    switch (query.sort) {
      case "title":
        return left.summary.title.localeCompare(right.summary.title);
      case "rating":
        return (
          right.summary.averageRating - left.summary.averageRating ||
          left.summary.title.localeCompare(right.summary.title)
        );
      case "newest":
        return (
          right.summary.publishedYear - left.summary.publishedYear ||
          left.summary.title.localeCompare(right.summary.title)
        );
      case "relevance":
      default:
        return right.score - left.score || left.summary.title.localeCompare(right.summary.title);
    }
  });

  return {
    items: items.map(({ summary }) => summary),
    total: items.length,
  };
}

export function getBookDetails(slug: string): BookDetails | null {
  const book = database.books.find((candidate) => candidate.slug === slug);
  if (!book) return null;

  const reviews = database.reviews
    .filter((review) => review.bookId === book.id)
    .sort(
      (left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime(),
    );

  return structuredClone({
    book,
    reviews,
    ratingSummary: calculateRatingSummary(reviews),
  });
}

export function createReview(slug: string, input: ReviewInput): Review | null {
  const book = database.books.find((candidate) => candidate.slug === slug);
  if (!book) return null;

  const now = new Date().toISOString();
  const review: Review = {
    id: crypto.randomUUID(),
    bookId: book.id,
    author: input.author.trim(),
    title: input.title.trim(),
    body: input.body.trim(),
    rating: input.rating,
    createdAt: now,
    updatedAt: now,
  };

  database.reviews.unshift(review);
  return structuredClone(review);
}

export function updateReview(id: string, input: ReviewInput): Review | null {
  const review = database.reviews.find((candidate) => candidate.id === id);
  if (!review) return null;

  review.author = input.author.trim();
  review.title = input.title.trim();
  review.body = input.body.trim();
  review.rating = input.rating;
  review.updatedAt = new Date().toISOString();

  return structuredClone(review);
}

export function deleteReview(id: string): boolean {
  const index = database.reviews.findIndex((candidate) => candidate.id === id);
  if (index === -1) return false;

  database.reviews.splice(index, 1);
  return true;
}
