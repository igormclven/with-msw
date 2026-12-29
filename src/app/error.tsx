"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="configuration-screen">
      <div className="configuration-card">
        <span className="eyebrow">Something went wrong</span>
        <h1>The shelf needs a moment.</h1>
        <p>An unexpected error interrupted the demo. Try rendering the page again.</p>
        <button type="button" className="button button--accent" onClick={reset}>
          Try again
        </button>
      </div>
    </div>
  );
}
