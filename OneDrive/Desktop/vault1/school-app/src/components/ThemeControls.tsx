"use client";

import { Moon, Sun, AlignJustify, AlignCenter } from "lucide-react";
import { useTheme, type ThemeVariant } from "./ThemeProvider";
import { Tooltip } from "./ui/tooltip";

const THEMES: { id: ThemeVariant; label: string; color: string }[] = [
  { id: "honey",   label: "Honey",   color: "#e8b341" },
  { id: "indigo",  label: "Indigo",  color: "#6366f1" },
  { id: "emerald", label: "Emerald", color: "#10a074" },
  { id: "crimson", label: "Crimson", color: "#d63a5a" },
  { id: "slate",   label: "Slate",   color: "#1f1a14" },
];

export function ThemeControls({ compact = false }: { compact?: boolean }) {
  const { theme, dark, density, setTheme, toggleDark, setDensity } = useTheme();

  return (
    <div className={["flex items-center gap-2", compact ? "flex-col" : ""].filter(Boolean).join(" ")}>
      {/* Theme swatches */}
      <div className="flex items-center gap-1.5">
        {THEMES.map((t) => (
          <Tooltip key={t.id} content={t.label} side="bottom">
            <button
              onClick={() => setTheme(t.id)}
              aria-label={`${t.label} theme`}
              aria-pressed={theme === t.id}
              style={{
                width: 16,
                height: 16,
                borderRadius: "50%",
                background: t.color,
                border: theme === t.id ? "2px solid var(--ink)" : "2px solid transparent",
                outline: theme === t.id ? "2px solid var(--accent-soft)" : "none",
                cursor: "pointer",
                transition: "transform 0.12s",
                transform: theme === t.id ? "scale(1.2)" : "scale(1)",
              }}
            />
          </Tooltip>
        ))}
      </div>

      {/* Dark mode toggle */}
      <Tooltip content={dark ? "Light mode" : "Dark mode"} side="bottom">
        <button
          onClick={toggleDark}
          aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          className="btn btn-ghost btn-icon"
          style={{ color: "var(--ink-2)" }}
        >
          {dark ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </Tooltip>

      {/* Density toggle */}
      <Tooltip content={density === "compact" ? "Default density" : "Compact density"} side="bottom">
        <button
          onClick={() => setDensity(density === "compact" ? "default" : "compact")}
          aria-label="Toggle density"
          className="btn btn-ghost btn-icon"
          style={{ color: "var(--ink-2)" }}
        >
          {density === "compact" ? <AlignJustify size={15} /> : <AlignCenter size={15} />}
        </button>
      </Tooltip>
    </div>
  );
}
