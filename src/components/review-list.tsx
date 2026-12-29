"use client";

import { useState } from "react";

import { useApp } from "@/app/app-provider";
import { formatDate } from "@/lib/format";
import type { Review } from "../../mocks/types";

import styles from "./book-detail.module.css";

type ReviewListProps = {
  reviews: Review[];
  onEdit: (review: Review) => void;
};

export function ReviewList({ reviews, onEdit }: ReviewListProps) {
  const { deleteReview, ready } = useApp();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const remove = async (review: Review) => {
    if (!window.confirm(`Delete “${review.title}”?`)) return;
    setDeletingId(review.id);
    setError(null);
    try {
      await deleteReview(review.id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete review");
    } finally {
      setDeletingId(null);
    }
  };

  if (reviews.length === 0) {
    return (
      <div className={styles.emptyReviews}>
        <h3>No reviews yet.</h3>
        <p>Be the first to leave a note for the next reader.</p>
      </div>
    );
  }

  return (
    <div className={styles.reviewList}>
      {error ? (
        <div className="notice notice--error" role="alert">
          {error}
        </div>
      ) : null}
      {reviews.map((review) => (
        <article key={review.id} className={styles.review}>
          <div className={styles.reviewTop}>
            <div>
              <span className={styles.reviewRating} aria-label={`${review.rating} out of 5 stars`}>
                <span aria-hidden="true">★</span> {review.rating.toFixed(1)}
              </span>
              <h3>{review.title}</h3>
            </div>
            <div className={styles.reviewActions}>
              <button
                type="button"
                className="button button--secondary button--small"
                disabled={!ready}
                onClick={() => onEdit(review)}
              >
                Edit
              </button>
              <button
                type="button"
                className="button button--danger button--small"
                disabled={!ready || deletingId === review.id}
                onClick={() => remove(review)}
              >
                {deletingId === review.id ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
          <p>{review.body}</p>
          <footer>
            <strong>{review.author}</strong>
            <span>{formatDate(review.updatedAt)}</span>
          </footer>
        </article>
      ))}
    </div>
  );
}
