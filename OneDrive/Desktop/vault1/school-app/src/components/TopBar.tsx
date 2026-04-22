"use client";

import { useState, useEffect } from "react";
import { Bell, Search } from "lucide-react";
import { ThemeControls } from "./ThemeControls";
import { Avatar } from "./ui/avatar";
import { Tooltip } from "./ui/tooltip";
import { KbdHint, useCommandPalette } from "./ui/command-palette";

const STAFF_ROLES = ["TEACHER", "PRINCIPAL", "ADMIN", "SUPERDEV", "DEV"];

interface TopBarProps {
  title?: string;
}

function SearchButton() {
  const { setOpen } = useCommandPalette();
  return (
    <Tooltip content="Search (⌘K)" side="bottom">
      <button
        onClick={() => setOpen(true)}
        aria-label="Open command palette"
        className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--line)] bg-[var(--bg-3)] px-2.5 py-1.5 text-xs text-[var(--ink-3)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
      >
        <Search size={13} />
        <span className="hidden sm:inline">Search</span>
        <span className="hidden md:inline">
          <KbdHint keys={["⌘", "K"]} />
        </span>
      </button>
    </Tooltip>
  );
}

export function TopBar({ title }: TopBarProps) {
  const [userName, setUserName] = useState("");
  const [userRole, setUserRole] = useState("");
  const [unread,   setUnread]   = useState(0);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setUserName(`${d.user.firstName} ${d.user.lastName}`);
          setUserRole(d.user.role ?? "");
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch("/api/notifications?unread=1")
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.unreadCount === "number") setUnread(d.unreadCount);
      })
      .catch(() => {});
  }, []);

  const isStaff = STAFF_ROLES.includes(userRole);

  return (
    <header
      className="h-14 flex items-center justify-between px-5 gap-4 shrink-0 border-b"
      style={{ background: "var(--bg-2)", borderColor: "var(--line)" }}
    >
      {/* Left: page title + search */}
      <div className="flex flex-1 items-center gap-3 min-w-0">
        {title && (
          <h1
            className="text-[15px] font-semibold truncate"
            style={{ color: "var(--ink)", fontFamily: "var(--sans)" }}
          >
            {title}
          </h1>
        )}
        {/* Search button — only renders for staff once role is known */}
        {isStaff && <SearchButton />}
      </div>

      {/* Right: controls */}
      <div className="flex items-center gap-2">
        <ThemeControls />

        {/* Notification bell */}
        <Tooltip content="Notifications" side="bottom">
          <a
            href="/notifications"
            className="btn btn-ghost btn-icon relative"
            aria-label={`Notifications${unread > 0 ? ` (${unread} unread)` : ""}`}
            style={{ color: "var(--ink-2)" }}
          >
            <Bell size={16} />
            {unread > 0 && (
              <span
                className="absolute top-0 right-0 flex items-center justify-center text-[9px] font-bold rounded-full min-w-[14px] h-[14px] px-0.5"
                style={{ background: "var(--absent)", color: "#fff" }}
                aria-hidden
              >
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </a>
        </Tooltip>

        {/* User avatar */}
        {userName && (
          <Tooltip content={`${userName} · ${userRole}`} side="bottom">
            <a href="/settings" aria-label="Your profile">
              <Avatar name={userName} size="sm" />
            </a>
          </Tooltip>
        )}
      </div>
    </header>
  );
}
