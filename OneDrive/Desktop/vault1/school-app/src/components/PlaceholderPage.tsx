import { Construction } from "lucide-react";

interface PlaceholderPageProps {
  title:       string;
  description?: string;
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div
      className="flex flex-col items-center justify-center min-h-[60vh] text-center"
      style={{ color: "var(--ink-3)" }}
    >
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
        style={{ background: "var(--bg-3)" }}
      >
        <Construction size={28} style={{ color: "var(--ink-3)" }} />
      </div>
      <h2
        className="serif"
        style={{ fontSize: 24, fontWeight: 500, color: "var(--ink)", marginBottom: 8 }}
      >
        {title}
      </h2>
      <p style={{ fontSize: 14, maxWidth: 380, color: "var(--ink-2)" }}>
        {description ?? "This page is under construction and will be available soon."}
      </p>
    </div>
  );
}
