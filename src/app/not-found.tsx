import Link from "next/link";

export default function NotFound() {
  return (
    <div className="configuration-screen">
      <div className="configuration-card">
        <span className="eyebrow">404 · Missing from the shelf</span>
        <h1>This page isn’t here.</h1>
        <p>The link may be old, or the book may only exist in another mock universe.</p>
        <Link href="/" className="button button--accent">
          Return to the library
        </Link>
      </div>
    </div>
  );
}
