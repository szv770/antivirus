// TODO: real quotes from pilot schools — replace placeholder attribution below
const QUOTES = [
  {
    id: "q1",
    quote:
      "We used to spend 20 minutes taking attendance for each class. Now it\u2019s done before the students even sit down.",
    attribution: "Rabbi X, Mesivta Y",
  },
  {
    id: "q2",
    quote:
      "Parents actually read the report cards now. Having them come through automatically changed everything.",
    attribution: "Principal Z, School W",
  },
] as const;

export function Testimonials() {
  return (
    <section
      className="mx-auto px-6"
      style={{
        maxWidth: 1200,
        paddingTop: 80,
        paddingBottom: 80,
        borderTop: "1px solid var(--line)",
      }}
    >
      <div className="grid gap-10 lg:grid-cols-2">
        {QUOTES.map(({ id, quote, attribution }) => (
          <blockquote key={id} style={{ margin: 0 }}>
            {/* Opening mark */}
            <div
              aria-hidden="true"
              style={{
                fontFamily: "var(--serif)",
                fontSize: 48,
                lineHeight: 1,
                color: "var(--accent)",
                marginBottom: 8,
                userSelect: "none",
              }}
            >
              &ldquo;
            </div>

            {/* Quote body */}
            <p
              style={{
                fontFamily: "var(--serif)",
                fontStyle: "italic",
                fontSize: 18,
                color: "var(--ink)",
                lineHeight: 1.55,
                maxWidth: 420,
                margin: 0,
              }}
            >
              {quote}
            </p>

            {/* Attribution */}
            <footer
              style={{
                marginTop: 16,
                fontSize: 13,
                color: "var(--ink-3)",
                fontFamily: "var(--sans)",
              }}
            >
              &mdash; {attribution}
            </footer>
          </blockquote>
        ))}
      </div>
    </section>
  );
}
