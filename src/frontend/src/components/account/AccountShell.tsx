"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/contexts/auth";
import { DEMO_MODE } from "@/lib/api";

const LINKS = [
  { href: "/dashboard", label: "Projects" },
  { href: "/congresses", label: "Congress radar" },
  { href: "/settings/ai", label: "AI connections" },
  { href: "/settings/privacy", label: "Privacy & data" },
];

/** Page frame for account-level screens (not tied to one project). */
export function AccountShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="h-full flex items-center justify-center text-sm" style={{ color: "rgba(var(--ink),0.35)" }}>
        Loading...
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto">
      <header className="flex items-center gap-4 px-8 py-3 text-sm" style={{ borderBottom: "1px solid var(--border)" }}>
        <span className="font-bold tracking-tight">Dama Evidence</span>
        <nav className="flex gap-3">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              style={{
                color: pathname === l.href ? "inherit" : "rgba(var(--ink),0.45)",
                fontWeight: pathname === l.href ? 600 : 400,
              }}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </header>
      <div className="max-w-3xl mx-auto p-8">
        <h1 className="text-xl font-bold tracking-tight">{title}</h1>
        {subtitle && (
          <p className="text-sm mt-1 mb-6" style={{ color: "rgba(var(--ink),0.45)" }}>{subtitle}</p>
        )}
        {DEMO_MODE ? <Notice tone="warn">Demo mode: this screen needs the real backend.</Notice> : children}
      </div>
    </div>
  );
}

export function Notice({ tone, children }: { tone: "ok" | "warn" | "error" | "info"; children: React.ReactNode }) {
  const color = { ok: "#2E8B57", warn: "#FBBF24", error: "#F87171", info: "#5B8FCF" }[tone];
  return (
    <div
      className="text-sm rounded px-3 py-2 my-3"
      style={{ border: `1px solid ${color}`, background: "rgba(var(--ink),0.03)" }}
      role={tone === "error" ? "alert" : "status"}
    >
      {children}
    </div>
  );
}

export const card: React.CSSProperties = {
  background: "var(--bg-surface)",
  border: "1px solid var(--border)",
  borderRadius: 8,
  padding: 16,
};

export const inputStyle: React.CSSProperties = {
  background: "transparent",
  border: "1px solid var(--border)",
  borderRadius: 6,
  padding: "6px 10px",
  width: "100%",
  fontSize: 14,
};

export const buttonStyle: React.CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: 6,
  padding: "6px 12px",
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer",
};

export function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : "Something went wrong";
}
