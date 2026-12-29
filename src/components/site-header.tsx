"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useApp } from "@/app/app-provider";
import { classNames } from "@/lib/format";

import styles from "./site-header.module.css";

const links = [
  { href: "/", label: "Library" },
  { href: "/playground", label: "MSW Playground" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { ready } = useApp();

  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand} aria-label="Shelf home">
        <span className={styles.brandMark} aria-hidden="true">
          S
        </span>
        <span>
          <strong>Shelf</strong>
          <small>Books, reviews &amp; mocked APIs</small>
        </span>
      </Link>
      <nav className={styles.nav} aria-label="Main navigation">
        {links.map((link) => {
          const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={classNames(styles.link, active && styles.linkActive)}
              aria-current={active ? "page" : undefined}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      <output
        className={classNames(
          styles.connection,
          ready ? styles.connectionReady : styles.connectionPending,
        )}
      >
        <span aria-hidden="true" />
        {ready ? "MSW live" : "MSW starting"}
      </output>
    </header>
  );
}
