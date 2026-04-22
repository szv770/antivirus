"use client";

import Link from "next/link";

export function Nav() {
  return (
    <nav
      className="sticky top-0 z-50 border-b"
      style={{
        background: "color-mix(in srgb, var(--bg) 90%, transparent)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderColor: "var(--line)",
      }}
    >
      <div
        className="mx-auto flex items-center justify-between px-6 py-3"
        style={{ maxWidth: 1200 }}
      >
        {/* Wordmark */}
        <Link
          href="/"
          className="flex items-center gap-3"
          style={{ textDecoration: "none" }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "var(--ink)",
              color: "var(--bg)",
              display: "grid",
              placeItems: "center",
              fontFamily: "var(--serif)",
              fontSize: 20,
              fontStyle: "italic",
              fontWeight: 600,
              flexShrink: 0,
            }}
          >
            V
          </div>
          <span
            style={{
              fontFamily: "var(--serif)",
              fontSize: 18,
              fontWeight: 600,
              color: "var(--ink)",
            }}
          >
            VortMarking
          </span>
        </Link>

        {/* Right side */}
        <div className="flex items-center gap-5">
          {/* Anchor links — hidden on mobile */}
          <a
            href="#features"
            className="hidden md:inline"
            style={{ fontSize: 13, color: "var(--ink-2)", textDecoration: "none" }}
          >
            Features
          </a>
          <a
            href="#pricing"
            className="hidden md:inline"
            style={{ fontSize: 13, color: "var(--ink-2)", textDecoration: "none" }}
          >
            Pricing
          </a>

          {/* Sign in — always visible */}
          <Link
            href="/signin"
            style={{
              display: "inline-flex",
              alignItems: "center",
              fontSize: 13,
              padding: "7px 16px",
              background: "transparent",
              color: "var(--ink)",
              border: "1.5px solid var(--line)",
              borderRadius: 10,
              fontWeight: 500,
              textDecoration: "none",
              whiteSpace: "nowrap",
              transition: "border-color 0.15s, background 0.15s",
              fontFamily: "var(--sans)",
            }}
          >
            Sign in
          </Link>
        </div>
      </div>
    </nav>
  );
}
