import Link from "next/link";

const LINKS = [
  { label: "Privacy", href: "#" },
  { label: "Terms",   href: "#" },
  { label: "Status",  href: "#" },
  { label: "Contact", href: "mailto:support@vortmarking.com" },
  { label: "Sign in", href: "/signin" },
] as const;

export function LandingFooter() {
  return (
    <footer
      id="footer"
      className="mx-auto px-6"
      style={{
        maxWidth: 1200,
        paddingTop: 40,
        paddingBottom: 40,
        borderTop: "1px solid var(--line)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Left: copyright + links */}
        <div
          className="flex flex-wrap items-center gap-5"
          style={{ fontSize: 12, color: "var(--ink-3)" }}
        >
          <span>&copy; 2026 VortMarking</span>
          {LINKS.map(({ label, href }) => (
            <Link
              key={label}
              href={href}
              style={{ color: "var(--ink-3)", textDecoration: "none" }}
            >
              {label}
            </Link>
          ))}
        </div>

        {/* Right: Hebrew year */}
        <span
          className="heb"
          dir="rtl"
          style={{ fontSize: 12, color: "var(--ink-3)" }}
        >
          &copy; {"\u05EA\u05E9\u05E4\u0022\u05D5"}
        </span>
      </div>
    </footer>
  );
}
