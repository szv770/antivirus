import Link from "next/link";
import { CvuiBadge } from "@/components/ui/cvui-badge";

// TODO: real pricing from sales — placeholder $X/mo values below
const TIERS = [
  {
    name: "Starter",
    price: "$0",
    period: "forever",
    description: "Single class, up to 40 students. Everything you need to get started.",
    cta: "Get started",
    ctaHref: "/signin",
    highlight: false,
  },
  {
    name: "School",
    price: "$X",
    period: "/ mo",
    description: "Unlimited classes, one building, all six roles. Full feature access.",
    cta: "Start free trial",
    ctaHref: "/signin",
    highlight: true,
  },
  {
    name: "District",
    price: "Custom",
    period: "",
    description: "Multi-school, SSO, custom domain, dedicated support, and SLA.",
    cta: "Contact sales",
    ctaHref: "mailto:sales@vortmarking.com",
    highlight: false,
  },
] as const;

export function Pricing() {
  return (
    <section
      id="pricing"
      className="mx-auto px-6"
      style={{
        maxWidth: 1200,
        paddingTop: 80,
        paddingBottom: 80,
        borderTop: "1px solid var(--line)",
      }}
    >
      {/* Section heading */}
      <div className="mb-12 text-center">
        <h2
          style={{
            fontFamily: "var(--serif)",
            fontSize: 32,
            fontWeight: 500,
            color: "var(--ink)",
            margin: 0,
          }}
        >
          Simple pricing
        </h2>
        <p style={{ fontSize: 14, color: "var(--ink-2)", marginTop: 8 }}>
          Start free. Scale when you&apos;re ready.
        </p>
      </div>

      {/* Tier cards */}
      <div className="grid gap-6 lg:grid-cols-3">
        {TIERS.map((tier) => (
          <div
            key={tier.name}
            className="card flex flex-col"
            style={{
              padding: 24,
              border: tier.highlight
                ? "2px solid var(--accent)"
                : "1px solid var(--line)",
            }}
          >
            {/* Most popular badge — reserved height so non-highlighted cards don't shift */}
            <div style={{ minHeight: 28, marginBottom: 8 }}>
              {tier.highlight && (
                <CvuiBadge variant="accent" appearance="subtle" size="sm">
                  Most popular
                </CvuiBadge>
              )}
            </div>

            <div
              style={{
                fontFamily: "var(--serif)",
                fontSize: 22,
                fontWeight: 500,
                color: "var(--ink)",
              }}
            >
              {tier.name}
            </div>

            <div
              className="num flex items-baseline gap-1"
              style={{ marginTop: 10, marginBottom: 16 }}
            >
              <span style={{ fontSize: 36, fontWeight: 600, color: "var(--ink)" }}>
                {tier.price}
              </span>
              {tier.period && (
                <span style={{ fontSize: 13, color: "var(--ink-3)" }}>
                  {tier.period}
                </span>
              )}
            </div>

            <p
              style={{
                fontSize: 13,
                color: "var(--ink-2)",
                lineHeight: 1.6,
                flexGrow: 1,
                marginBottom: 20,
              }}
            >
              {tier.description}
            </p>

            <Link
              href={tier.ctaHref}
              className={`btn w-full justify-center ${tier.highlight ? "btn-primary" : "btn-ghost"}`}
              style={{ textDecoration: "none", textAlign: "center" }}
            >
              {tier.cta}
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
