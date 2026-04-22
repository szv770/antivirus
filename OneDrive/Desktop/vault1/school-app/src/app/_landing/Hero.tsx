"use client";

import Link from "next/link";
import { AnimatedCardStack, type StackCard } from "@/components/ui/animated-card-stack";

// TODO: replace placeholders with real captures — marketing owes us 3 screenshots at 1280×960
const CARDS: StackCard[] = [
  {
    id: "attendance",
    label: "Attendance view",
    content: (
      <div
        className="flex h-full w-full items-center justify-center"
        style={{ background: "var(--bg-3)", minHeight: 340 }}
      >
        <span style={{ fontSize: 12, color: "var(--ink-3)", fontFamily: "var(--mono)" }}>
          /public/marketing/shot-attendance.png
        </span>
      </div>
    ),
  },
  {
    id: "report-card",
    label: "Report card",
    content: (
      <div
        className="flex h-full w-full items-center justify-center"
        style={{ background: "var(--bg-3)", minHeight: 340 }}
      >
        <span style={{ fontSize: 12, color: "var(--ink-3)", fontFamily: "var(--mono)" }}>
          /public/marketing/shot-report-card.png
        </span>
      </div>
    ),
  },
  {
    id: "parent-portal",
    label: "Parent portal",
    content: (
      <div
        className="flex h-full w-full items-center justify-center"
        style={{ background: "var(--bg-3)", minHeight: 340 }}
      >
        <span style={{ fontSize: 12, color: "var(--ink-3)", fontFamily: "var(--mono)" }}>
          /public/marketing/shot-parent.png
        </span>
      </div>
    ),
  },
];

const STATS = [
  { value: "1,284",  label: "Schools"  },
  { value: "312k",   label: "Students" },
  { value: "99.98%", label: "Uptime"   },
] as const;

export function Hero() {
  return (
    <section
      className="mx-auto px-6"
      style={{ maxWidth: 1200, paddingTop: 96, paddingBottom: 80 }}
    >
      <div className="grid gap-16 lg:grid-cols-[1fr_480px] lg:items-center">

        {/* ── Left: copy + CTAs ──────────────────────────────────────── */}
        <div>
          <h1
            style={{
              fontFamily: "var(--serif)",
              fontSize: "clamp(36px, 5vw, 56px)",
              lineHeight: 1.05,
              fontWeight: 500,
              color: "var(--ink)",
              margin: 0,
            }}
          >
            Attendance,{" "}
            <em style={{ color: "var(--accent)", fontStyle: "italic" }}>quickly.</em>
            <br />
            Grades,{" "}
            <em style={{ color: "var(--accent)", fontStyle: "italic" }}>cleanly.</em>
            <br />
            Schools,{" "}
            <em style={{ color: "var(--accent)", fontStyle: "italic" }}>together.</em>
          </h1>

          <p
            style={{
              marginTop: 24,
              fontSize: 15,
              color: "var(--ink-2)",
              maxWidth: 400,
              lineHeight: 1.6,
            }}
          >
            One login, six roles. A class of 40, marked in 30 seconds.
          </p>

          {/* CTAs */}
          <div className="flex flex-wrap gap-3" style={{ marginTop: 32 }}>
            <Link
              href="/signin"
              className="btn btn-primary btn-lg"
              style={{ textDecoration: "none" }}
            >
              Sign in
            </Link>
            <a
              href="#pricing"
              className="btn btn-ghost btn-lg"
            >
              {/* TODO: wire to Calendly or demo-request form when available */}
              Book demo
            </a>
          </div>

          {/* Social proof — mirrors login page stat row */}
          <div className="num flex gap-6" style={{ marginTop: 32 }}>
            {STATS.map(({ value, label }) => (
              <div key={label}>
                <strong style={{ color: "var(--ink)", fontSize: 20, display: "block" }}>
                  {value}
                </strong>
                <span style={{ fontSize: 11, color: "var(--ink-3)", marginTop: 2, display: "block" }}>
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Right: card stack (always visible; stacks below copy on < lg) ── */}
        <div style={{ height: 440, position: "relative" }}>
          <AnimatedCardStack
            cards={CARDS}
            autoAdvanceMs={4000}
            className="h-full w-full"
          />
        </div>

      </div>
    </section>
  );
}
