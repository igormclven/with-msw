"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

import { useApp } from "@/app/app-provider";
import { pluralize } from "@/lib/format";
import { getRatingSummary } from "@/lib/ratings";
import type { Review } from "../../mocks/types";

import { ReviewForm } from "./review-form";
import { ReviewList } from "./review-list";
import styles from "./book-detail.module.css";

export function BookDetail({ slug }: { slug: string }) {
  const { books, reviews, favorites, toggleFavorite, ready } = useApp();
  const [editing, setEditing] = useState<Review | "new" | null>(null);
  const book = books.find((candidate) => candidate.slug === slug);
  const bookReviews = useMemo(
    () =>
      reviews
        .filter((review) => review.bookId === book?.id)
        .sort(
          (left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime(),
        ),
    [book?.id, reviews],
  );
  const summary = getRatingSummary(bookReviews);

  if (!book) {
    return (
      <div className={styles.notFound}>
        <span className="eyebrow">Not on this shelf</span>
        <h1>We couldn’t find that book.</h1>
        <p>It may have been removed from the mock catalog.</p>
        <Link href="/" className="button button--accent">
          Back to the library
        </Link>
      </div>
    );
  }

  const favorite = favorites.includes(book.id);

  return (
    <div className={styles.detail}>
      <Link href="/" className={styles.backLink}>
        ← Back to the library
      </Link>
      <section className={styles.bookHero}>
        <div className={styles.coverWrap}>
          <Image
            src={book.coverUrl}
            alt={`Cover of ${book.title}`}
            width={480}
            height={660}
            unoptimized
            priority
            className={styles.cover}
          />
        </div>
        <div className={styles.bookInfo}>
          <span className="eyebrow">{book.genre}</span>
          <h1>{book.title}</h1>
          <p className={styles.author}>by {book.author}</p>
          <p className={styles.description}>{book.description}</p>
          <dl className={styles.facts}>
            <div>
              <dt>Published</dt>
              <dd>{book.publishedYear}</dd>
            </div>
            <div>
              <dt>Average rating</dt>
              <dd>{summary.average.toFixed(1)} / 5</dd>
            </div>
            <div>
              <dt>Reviews</dt>
              <dd>{summary.count}</dd>
            </div>
          </dl>
          <div className={styles.heroActions}>
            <button
              type="button"
              className="button button--accent"
              disabled={!ready}
              onClick={() => setEditing("new")}
            >
              Write a review
            </button>
            <button
              type="button"
              className="button button--secondary"
              aria-pressed={favorite}
              disabled={!ready}
              onClick={() => toggleFavorite(book.id)}
            >
              {favorite ? "★ Favorited" : "☆ Add to favorites"}
            </button>
          </div>
        </div>
      </section>

      <div className={styles.contentGrid}>
        <section className={styles.reviewsSection} aria-labelledby="reviews-title">
          <div className={styles.sectionHeading}>
            <div>
              <span className="eyebrow">Reader notes</span>
              <h2 id="reviews-title">
                {summary.count} {pluralize(summary.count, "review")}
              </h2>
            </div>
          </div>

          {editing ? (
            <ReviewForm
              key={editing === "new" ? "new" : editing.id}
              slug={book.slug}
              review={editing === "new" ? undefined : editing}
              onCancel={() => setEditing(null)}
              onSaved={() => setEditing(null)}
            />
          ) : null}

          <ReviewList reviews={bookReviews} onEdit={setEditing} />
        </section>

        <aside className={styles.ratingPanel}>
          <span className="eyebrow">Rating breakdown</span>
          <strong className={styles.bigRating}>{summary.average.toFixed(1)}</strong>
          <span className={styles.outOf}>out of 5</span>
          <div className={styles.bars}>
            {[5, 4, 3, 2, 1].map((rating) => {
              const count = summary.distribution[rating as 1 | 2 | 3 | 4 | 5];
              const percentage = summary.count ? (count / summary.count) * 100 : 0;
              return (
                <div key={rating} className={styles.barRow}>
                  <span>{rating} ★</span>
                  <div className={styles.barTrack} aria-hidden="true">
                    <div className={styles.barFill} style={{ width: `${percentage}%` }} />
                  </div>
                  <small>{count}</small>
                </div>
              );
            })}
          </div>
          <p>Ratings update instantly through the shared MSW handlers.</p>
        </aside>
      </div>
    </div>
  );
}
