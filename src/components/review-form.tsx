"use client";

import { useState, type FormEvent } from "react";

import { useApp } from "@/app/app-provider";
import { reviewInputSchema } from "../../mocks/validation";
import type { Review, ReviewInput } from "../../mocks/types";

import styles from "./book-detail.module.css";

type ReviewFormProps = {
  slug: string;
  review?: Review;
  onSaved: (review: Review) => void;
  onCancel?: () => void;
};

export function ReviewForm({ slug, review, onSaved, onCancel }: ReviewFormProps) {
  const { createReview, updateReview, ready } = useApp();
  const [values, setValues] = useState<ReviewInput>({
    author: review?.author ?? "",
    title: review?.title ?? "",
    body: review?.body ?? "",
    rating: review?.rating ?? 5,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const update = <Key extends keyof ReviewInput>(key: Key, value: ReviewInput[Key]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    const parsed = reviewInputSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? "form");
        nextErrors[field] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const saved = review
        ? await updateReview(review.id, parsed.data)
        : await createReview(slug, parsed.data);
      onSaved(saved);
      setMessage(review ? "Review updated." : "Review added to the shelf.");
      if (!review) {
        setValues({ author: "", title: "", body: "", rating: 5 });
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save review");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className={styles.reviewForm} onSubmit={submit} noValidate>
      <div className={styles.formHeading}>
        <div>
          <span className="eyebrow">{review ? "Edit review" : "Your take"}</span>
          <h3>{review ? "Update your review" : "Add a review"}</h3>
        </div>
        {onCancel ? (
          <button
            type="button"
            className="button button--secondary button--small"
            onClick={onCancel}
          >
            Cancel
          </button>
        ) : null}
      </div>

      <div className={styles.formGrid}>
        <label className="field">
          <span>Your name</span>
          <input
            className="input"
            value={values.author}
            onChange={(event) => update("author", event.target.value)}
            aria-invalid={Boolean(errors.author)}
            maxLength={60}
          />
          {errors.author ? <small className="field-error">{errors.author}</small> : null}
        </label>
        <label className="field">
          <span>Rating</span>
          <select
            className="select"
            value={values.rating}
            onChange={(event) => update("rating", Number(event.target.value))}
          >
            {[5, 4, 3, 2, 1].map((rating) => (
              <option key={rating} value={rating}>
                {rating} {rating === 1 ? "star" : "stars"}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="field">
        <span>Review title</span>
        <input
          className="input"
          value={values.title}
          onChange={(event) => update("title", event.target.value)}
          aria-invalid={Boolean(errors.title)}
          maxLength={100}
        />
        {errors.title ? <small className="field-error">{errors.title}</small> : null}
      </label>

      <label className="field">
        <span>Review</span>
        <textarea
          className="textarea"
          value={values.body}
          onChange={(event) => update("body", event.target.value)}
          aria-invalid={Boolean(errors.body)}
          maxLength={2000}
        />
        {errors.body ? <small className="field-error">{errors.body}</small> : null}
      </label>

      {message ? (
        <output
          className={
            message.startsWith("Review") ? "notice notice--success" : "notice notice--error"
          }
        >
          {message}
        </output>
      ) : null}

      <button type="submit" className="button button--accent" disabled={!ready || submitting}>
        {submitting ? "Saving…" : review ? "Save changes" : "Publish review"}
      </button>
    </form>
  );
}
