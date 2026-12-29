import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>Built with Next.js 16, React 19, TypeScript, and MSW 3. No real backend was harmed.</p>
      <p>
        <Link href="/playground">Inspect the mock network</Link>
        <span aria-hidden="true"> · </span>
        <a href="https://mswjs.io/docs" rel="noreferrer" target="_blank">
          MSW docs
        </a>
      </p>
    </footer>
  );
}
