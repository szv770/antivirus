import { Timer, FileText, Users } from "lucide-react";

const FEATURES = [
  {
    icon: Timer,
    heading: "Mark a class of 40 in 30 seconds",
    body: "Swipe through the roster, tap once per student. Saved the second you tap. Works offline.",
    stat: "30 seconds average",
  },
  {
    icon: FileText,
    heading: "Report cards auto-generated",
    body: "Pull grades from the gradebook. Customize comments. Publish to parents in one click.",
    stat: "Zero manual formatting",
  },
  {
    icon: Users,
    heading: "Parents stay looped in",
    body: "Absences, grades, and messages in one parent feed. No app install required.",
    stat: "Real-time delivery",
  },
] as const;

export function Features() {
  return (
    <section
      id="features"
      className="mx-auto px-6"
      style={{
        maxWidth: 1200,
        paddingTop: 80,
        paddingBottom: 80,
        borderTop: "1px solid var(--line)",
      }}
    >
      <div className="grid gap-12 lg:grid-cols-3">
        {FEATURES.map(({ icon: Icon, heading, body, stat }) => (
          <div key={heading}>
            <Icon
              size={20}
              strokeWidth={1.5}
              style={{ color: "var(--ink-3)", marginBottom: 16 }}
            />
            <h3
              style={{
                fontFamily: "var(--serif)",
                fontSize: 20,
                fontWeight: 500,
                color: "var(--ink)",
                marginBottom: 10,
                lineHeight: 1.25,
              }}
            >
              {heading}
            </h3>
            <p
              style={{
                fontSize: 13,
                color: "var(--ink-2)",
                lineHeight: 1.65,
                marginBottom: 12,
              }}
            >
              {body}
            </p>
            <span
              style={{
                fontSize: 11,
                color: "var(--ink-3)",
                textTransform: "uppercase",
                letterSpacing: "0.07em",
                fontFamily: "var(--sans)",
              }}
            >
              {stat}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
