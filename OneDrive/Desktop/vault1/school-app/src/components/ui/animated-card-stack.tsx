"use client";

/**
 * Animated Card Stack — hero-section cycling card stack with depth effect.
 * Sourced from 21st.dev (MIT), token-swapped for VortMarking design system.
 *
 * Usage:
 *   <AnimatedCardStack
 *     cards={[
 *       { id: "1", content: <img src="/marketing/attendance.png" /> },
 *       { id: "2", content: <img src="/marketing/reports.png" /> },
 *     ]}
 *     autoAdvanceMs={4000}
 *   />
 */

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface StackCard {
  id: string;
  content: React.ReactNode;
  /** Optional label shown at bottom of card */
  label?: string;
}

interface AnimatedCardStackProps {
  cards: StackCard[];
  /** Auto-advance interval in ms. Set 0 to disable. Default: 4000 */
  autoAdvanceMs?: number;
  className?: string;
  cardClassName?: string;
  /** Number of cards visible behind the front card (default: 2) */
  stackDepth?: number;
}

// ─── Stack position definitions ───────────────────────────────────────────────

function getStackTransform(idx: number): { y: number; scale: number; opacity: number; zIndex: number } {
  // idx 0 = front card
  const positions = [
    { y: 0,   scale: 1,     opacity: 1,    zIndex: 30 },
    { y: 18,  scale: 0.96,  opacity: 0.75, zIndex: 20 },
    { y: 32,  scale: 0.92,  opacity: 0.45, zIndex: 10 },
    { y: 42,  scale: 0.88,  opacity: 0.2,  zIndex: 5  },
  ];
  return positions[Math.min(idx, positions.length - 1)];
}

// ─── Component ────────────────────────────────────────────────────────────────

export function AnimatedCardStack({
  cards,
  autoAdvanceMs = 4000,
  className,
  cardClassName,
  stackDepth = 2,
}: AnimatedCardStackProps) {
  const [activeIdx, setActiveIdx] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const count = cards.length;

  // Auto-advance
  React.useEffect(() => {
    if (!autoAdvanceMs || paused || count < 2) return;
    const id = setInterval(() => {
      setActiveIdx(i => (i + 1) % count);
    }, autoAdvanceMs);
    return () => clearInterval(id);
  }, [autoAdvanceMs, paused, count]);

  function advance() {
    setActiveIdx(i => (i + 1) % count);
  }

  // Build ordered card list: active card first, then rest in order
  const ordered = React.useMemo(() => {
    const result: { card: StackCard; stackPos: number }[] = [];
    for (let i = 0; i <= stackDepth; i++) {
      const cardIdx = (activeIdx + i) % count;
      result.push({ card: cards[cardIdx], stackPos: i });
    }
    return result.reverse(); // render back-to-front
  }, [activeIdx, cards, count, stackDepth]);

  return (
    <div
      className={cn("relative select-none", className)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Card stack */}
      <div className="relative h-full w-full">
        {ordered.map(({ card, stackPos }) => {
          const pos = getStackTransform(stackPos);
          return (
            <motion.div
              key={card.id}
              layout
              animate={{
                y: pos.y,
                scale: pos.scale,
                opacity: pos.opacity,
                zIndex: pos.zIndex,
              }}
              transition={{
                duration: 0.45,
                type: "spring",
                stiffness: 180,
                damping: 24,
              }}
              className={cn(
                "absolute inset-0 origin-top overflow-hidden",
                "rounded-[var(--radius)] border border-[var(--line)]",
                "bg-[var(--bg-2)] shadow-[var(--shadow-lg)]",
                stackPos === 0 && "cursor-pointer",
                cardClassName,
              )}
              onClick={stackPos === 0 ? advance : undefined}
            >
              {card.content}

              {/* Label overlay */}
              {card.label && (
                <div className={cn(
                  "absolute bottom-0 inset-x-0 px-4 py-3",
                  "bg-gradient-to-t from-[var(--bg-2)] to-transparent",
                  "text-sm font-medium text-[var(--ink)]",
                )}>
                  {card.label}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Dot navigation */}
      {count > 1 && (
        <div className="relative z-40 mt-4 flex items-center justify-center gap-2">
          {cards.map((card, i) => (
            <button
              key={card.id}
              onClick={() => setActiveIdx(i)}
              aria-label={`Go to card ${i + 1}`}
              className={cn(
                "rounded-full transition-all duration-300",
                i === activeIdx
                  ? "w-5 h-2 bg-[var(--accent)]"
                  : "w-2 h-2 bg-[var(--line-2)] hover:bg-[var(--ink-3)]",
              )}
            />
          ))}
        </div>
      )}

      {/* "Click to advance" hint on front card */}
      {count > 1 && (
        <p className="mt-2 text-center text-[11px] text-[var(--ink-3)]">
          Click card to advance
        </p>
      )}
    </div>
  );
}
