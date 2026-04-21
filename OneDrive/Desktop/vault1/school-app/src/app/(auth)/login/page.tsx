"use client";

import { useState } from "react";
import { GraduationCap, Eye, EyeOff, ChevronRight, Loader2 } from "lucide-react";

// ─── Role cards ───────────────────────────────────────────────────────────────

const ROLES = [
  { key: "dev",     label: "Dev",     heb: "מפתח",    icon: "⚙️", color: "#6366f1",
    email: "dev@shimush.app",         password: "superdev123" },
  { key: "admin",   label: "Admin",   heb: "מנהל",    icon: "🏫", color: "#e8b341",
    email: "admin@shimush.local",     password: "admin123" },
  { key: "teacher", label: "Teacher", heb: "מורה",    icon: "📚", color: "#10a074",
    email: "teacher@shimush.local",   password: "teacher123" },
  { key: "parent",  label: "Parent",  heb: "הורה",    icon: "👪", color: "#4a85d4",
    email: "parent@shimush.local",    password: "parent123" },
  { key: "student", label: "Student", heb: "תלמיד",   icon: "🎒", color: "#3fa966",
    email: "student@shimush.local",   password: "student123" },
  { key: "principal", label: "Principal", heb: "מנהל",icon: "🏛️", color: "#d63a5a",
    email: "principal@shimush.local", password: "principal123" },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LoginPage() {
  const [email,        setEmail]        = useState("");
  const [password,     setPassword]     = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error,        setError]        = useState("");
  const [loading,      setLoading]      = useState(false);
  const [hoverRole,    setHoverRole]    = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res  = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Login failed"); setLoading(false); return; }
      // Hard redirect so the browser sends the new auth cookie with the next request
      window.location.href = "/dashboard";
    } catch {
      setError("Connection error. Please try again.");
      setLoading(false);
    }
  }

  async function loginAs(role: typeof ROLES[0]) {
    setEmail(role.email);
    setPassword(role.password);
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: role.email, password: role.password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Login failed"); setLoading(false); return; }
      window.location.href = "/dashboard";
    } catch {
      setError("Connection error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen flex"
      style={{ background: "var(--bg)" }}
    >
      {/* ── Left: brand panel ───────────────────────────────────────── */}
      <div
        className="hidden lg:flex flex-col justify-between"
        style={{
          flex: "0 0 44%",
          padding: 48,
          background: "linear-gradient(160deg, var(--bg-3), var(--bg))",
          borderRight: "1px solid var(--line)",
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div
            style={{
              width: 48, height: 48, borderRadius: 12,
              background: "var(--ink)", color: "var(--bg)",
              display: "grid", placeItems: "center",
              fontFamily: "var(--serif)", fontSize: 26,
              fontStyle: "italic", fontWeight: 600,
            }}
          >
            S
          </div>
          <div>
            <div className="serif" style={{ fontSize: 26, fontWeight: 600, color: "var(--ink)" }}>
              Shimush
            </div>
            <div
              className="mono"
              style={{
                fontSize: 11, color: "var(--ink-3)",
                letterSpacing: "0.12em", textTransform: "uppercase",
              }}
            >
              School OS
            </div>
          </div>
        </div>

        {/* Tagline */}
        <div style={{ maxWidth: 460 }}>
          <h1
            className="serif"
            style={{ fontSize: 52, lineHeight: 1.05, fontWeight: 500, color: "var(--ink)" }}
          >
            Attendance,{" "}
            <em style={{ color: "var(--accent)" }}>quickly.</em>
            <br />
            Grades,{" "}
            <em style={{ color: "var(--accent)" }}>cleanly.</em>
            <br />
            Schools,{" "}
            <em style={{ color: "var(--accent)" }}>together.</em>
          </h1>
          <p style={{ marginTop: 24, fontSize: 15, color: "var(--ink-2)", maxWidth: 400 }}>
            One login; six roles. Teachers can mark a class of 40 in under 30
            seconds — saved the second you tap.
          </p>
          <div
            className="num"
            style={{ marginTop: 32, display: "flex", gap: 24, fontSize: 13, color: "var(--ink-3)" }}
          >
            <div>
              <strong style={{ color: "var(--ink)", fontSize: 20 }}>1,284</strong>
              <div style={{ fontSize: 11, marginTop: 2 }}>Schools</div>
            </div>
            <div>
              <strong style={{ color: "var(--ink)", fontSize: 20 }}>312k</strong>
              <div style={{ fontSize: 11, marginTop: 2 }}>Students</div>
            </div>
            <div>
              <strong style={{ color: "var(--ink)", fontSize: 20 }}>99.98%</strong>
              <div style={{ fontSize: 11, marginTop: 2 }}>Uptime</div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ fontSize: 11, color: "var(--ink-3)", display: "flex", gap: 18 }}>
          <span>© 2026 Shimush</span>
          <span>Privacy</span>
          <span>Terms</span>
          <span>Status</span>
        </div>
      </div>

      {/* ── Right: sign-in form ──────────────────────────────────────── */}
      <div
        className="flex-1 flex flex-col justify-center"
        style={{ padding: 48, maxWidth: 640, margin: "0 auto" }}
      >
        {/* Mobile logo */}
        <div className="lg:hidden flex items-center gap-3 mb-8">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: "var(--ink)", color: "var(--bg)" }}
          >
            <GraduationCap size={20} />
          </div>
          <span className="serif font-semibold text-xl" style={{ color: "var(--ink)" }}>
            Shimush
          </span>
        </div>

        {/* Greeting */}
        <div style={{ marginBottom: 28 }}>
          <div className="heb" style={{ fontSize: 16, color: "var(--ink-3)" }}>
            ברוכים הבאים
          </div>
          <h2 className="serif" style={{ fontSize: 32, marginTop: 4, color: "var(--ink)" }}>
            Sign in
          </h2>
          <p style={{ color: "var(--ink-2)", marginTop: 4, fontSize: 14 }}>
            Enter your email and password to continue.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div
            className="animate-fade-in"
            style={{
              background: "var(--absent-soft)", color: "var(--absent)",
              border: "1px solid var(--absent)", borderRadius: 10,
              padding: "10px 14px", marginBottom: 16, fontSize: 13,
            }}
          >
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 500, color: "var(--ink-2)", marginBottom: 5 }}>
              Email
            </label>
            <input
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              required
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 500, color: "var(--ink-2)", marginBottom: 5 }}>
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                className="input"
                style={{ paddingRight: 40 }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: "absolute", right: 12, top: "50%",
                  transform: "translateY(-50%)", color: "var(--ink-3)",
                  background: "transparent", border: "none", cursor: "pointer",
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary w-full justify-center"
            style={{ padding: "11px 18px", fontSize: 14, marginTop: 4 }}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Signing in…
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        {/* Demo role cards */}
        <div
          style={{
            marginTop: 28, paddingTop: 24,
            borderTop: "1px solid var(--line)",
          }}
        >
          <p style={{ fontSize: 11, color: "var(--ink-3)", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.06em" }}>
            Demo accounts
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 8,
            }}
          >
            {ROLES.map((r) => (
              <button
                key={r.key}
                onClick={() => loginAs(r)}
                onMouseEnter={() => setHoverRole(r.key)}
                onMouseLeave={() => setHoverRole(null)}
                className="card"
                style={{
                  padding: "12px 14px",
                  textAlign: "left",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  cursor: "pointer",
                  borderColor: hoverRole === r.key ? r.color : "var(--line)",
                  transition: "border-color 0.15s, box-shadow 0.15s",
                  boxShadow: hoverRole === r.key ? `0 0 0 3px ${r.color}22` : "var(--shadow-sm)",
                }}
              >
                <div
                  style={{
                    width: 34, height: 34, borderRadius: 9,
                    background: r.color + "22", color: r.color,
                    display: "grid", placeItems: "center",
                    fontSize: 18, flexShrink: 0,
                  }}
                >
                  {r.icon}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, color: "var(--ink)" }}>{r.label}</div>
                  <div className="heb" style={{ fontSize: 11, color: "var(--ink-3)" }}>{r.heb}</div>
                </div>
                <ChevronRight size={14} style={{ color: "var(--ink-3)", flexShrink: 0 }} />
              </button>
            ))}
          </div>
        </div>

        {/* SSO footer */}
        <div style={{ marginTop: 16, fontSize: 12, color: "var(--ink-3)", display: "flex", gap: 12 }}>
          <span>🔐 SSO: Google · Microsoft · Apple</span>
          <span style={{ marginLeft: "auto" }}>
            Need help?{" "}
            <span style={{ color: "var(--ink)", fontWeight: 500 }}>support@shimush.app</span>
          </span>
        </div>
      </div>
    </div>
  );
}
