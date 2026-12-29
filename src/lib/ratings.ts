import type { RatingSummary, Review } from "../../mocks/types";

export function getRatingSummary(reviews: Review[]): RatingSummary {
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

export function toBookSummary<T extends { id: string }>(book: T, reviews: Review[]) {
  const summary = getRatingSummary(reviews.filter((review) => review.bookId === book.id));
  return {
    ...book,
    averageRating: summary.average,
    reviewCount: summary.count,
  };
}
