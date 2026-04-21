"use client";

import {
  createContext,
  useContext,
  useState,
  type HTMLAttributes,
  type ButtonHTMLAttributes,
} from "react";

// ─── Context ─────────────────────────────────────────────────────────────────

interface TabsContextValue {
  active: string;
  setActive: (v: string) => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext() {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error("Tab components must be used inside <Tabs>");
  return ctx;
}

// ─── Tabs container ───────────────────────────────────────────────────────────

export interface TabsProps extends HTMLAttributes<HTMLDivElement> {
  defaultValue: string;
  value?:       string;
  onValueChange?: (v: string) => void;
}

function Tabs({ defaultValue, value, onValueChange, children, className, ...props }: TabsProps) {
  const [internal, setInternal] = useState(defaultValue);
  const active = value ?? internal;
  const setActive = (v: string) => {
    if (!value) setInternal(v);
    onValueChange?.(v);
  };

  return (
    <TabsContext.Provider value={{ active, setActive }}>
      <div className={["flex flex-col gap-0", className].filter(Boolean).join(" ")} {...props}>
        {children}
      </div>
    </TabsContext.Provider>
  );
}

// ─── Tab list (segmented control style) ──────────────────────────────────────

function TabsList({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="tablist"
      className={["seg", className].filter(Boolean).join(" ")}
      {...props}
    />
  );
}

// ─── Individual tab trigger ───────────────────────────────────────────────────

export interface TabsTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
}

function TabsTrigger({ value, className, ...props }: TabsTriggerProps) {
  const { active, setActive } = useTabsContext();
  const isActive = active === value;

  return (
    <button
      role="tab"
      aria-selected={isActive}
      onClick={() => setActive(value)}
      className={[
        "seg-item",
        isActive ? "active" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

// ─── Tab panel ────────────────────────────────────────────────────────────────

export interface TabsContentProps extends HTMLAttributes<HTMLDivElement> {
  value: string;
}

function TabsContent({ value, className, ...props }: TabsContentProps) {
  const { active } = useTabsContext();
  if (active !== value) return null;

  return (
    <div
      role="tabpanel"
      className={["animate-fade-in pt-4", className].filter(Boolean).join(" ")}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
