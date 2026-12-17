"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { useAuth } from "@/contexts/auth";
import { ThemeToggle } from "./ThemeToggle";
import type { Project, ScreeningStats } from "@/lib/api";

interface SidebarProps {
  project: Project;
  stats: ScreeningStats | null;
}

const PHASES = [
  { key: "protocol",    label: "Protocol",   done: true },
  { key: "import",      label: "Import",      done: true },
  { key: "screening",   label: "Screening",   href: "screening" },
  { key: "fulltext",    label: "Full-text",   href: "fulltext" },
  { key: "extraction",  label: "Extraction",  href: "extraction" },
  { key: "analysis",    label: "Analysis",    href: "analysis" },
  { key: "manuscript",  label: "Manuscript",  href: "manuscript" },
];

export function Sidebar({ project, stats }: SidebarProps) {
  const { user, logout } = useAuth();
  const pathname = usePathname();

  function isActive(href?: string) {
    if (!href) return false;
    return pathname.includes(href);
  }

  return (
    <aside
      className="flex flex-col h-full overflow-hidden"
      style={{
        width: 208,
        minWidth: 208,
        background: "var(--bg-surface)",
        borderRight: "1px solid var(--border)",
      }}
    >
      {/* Logo */}
      <div
        className="flex items-center gap-2.5 flex-shrink-0"
        style={{ padding: "15px 17px 13px", borderBottom: "1px solid var(--border)" }}
      >
        <div
          className="w-6 h-6 rounded flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
          style={{ background: "#244E86" }}
        >
          d
        </div>
        <span className="font-bold text-lg tracking-tight">Dama Evidence</span>
      </div>

      {/* Project name */}
      <div
        className="flex-shrink-0 text-xs leading-relaxed font-medium"
        style={{
          padding: "8px 17px 6px",
          color: "rgba(var(--ink),0.38)",
          borderBottom: "1px solid var(--border)",
        }}
      >
        {project.name}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-1" style={{ scrollbarWidth: "none" }}>

        {/* PROJETO */}
        <div className="mb-0.5">
          <div className="text-xs font-semibold uppercase tracking-widest px-[17px] pt-2.5 pb-1"
            style={{ color: "rgba(var(--ink),0.2)", letterSpacing: "0.08em" }}>
            Project
          </div>
          <NavItem label="Protocol" href={`/dashboard/${project.id}/protocol`} tag="done" active={isActive("protocol")} />
          <NavItem label="Import" href={`/dashboard/${project.id}/import`} tag="done" active={isActive("import")} />
        </div>

        {/* REVISÃO */}
        <div className="mb-0.5">
          <div className="text-xs font-semibold uppercase tracking-widest px-[17px] pt-2.5 pb-1"
            style={{ color: "rgba(var(--ink),0.2)", letterSpacing: "0.08em" }}>
            Review
          </div>
          <NavItem
            label="Screening"
            href={`/dashboard/${project.id}/screening`}
            tag={stats ? `${stats.my_screened}/${stats.total}` : undefined}
            active={isActive("screening")}
          />
          <NavItem
            label="Full-text"
            href={`/dashboard/${project.id}/fulltext`}
            active={isActive("fulltext") && !isActive("screening")}
          />
          <NavItem
            label="Conflicts"
            href={`/dashboard/${project.id}/conflicts`}
            badge={stats?.conflicts ?? 0}
            active={isActive("conflicts")}
          />
          <NavItem
            label="PRISMA 2020"
            href={`/dashboard/${project.id}/prisma`}
            active={isActive("prisma")}
          />
          <NavItem label="Extraction" href={`/dashboard/${project.id}/extraction`} active={isActive("extraction")} />
          <NavItem label="Analysis" href={`/dashboard/${project.id}/analysis`} active={isActive("analysis")} />
          <NavItem label="Meta suggestions" href={`/dashboard/${project.id}/meta-suggestions`} active={isActive("meta-suggestions")} />
          <NavItem label="Manuscript" href={`/dashboard/${project.id}/manuscript`} active={isActive("manuscript")} />
        </div>

        {/* PUBLICAÇÃO */}
        <div className="mb-0.5">
          <div className="text-xs font-semibold uppercase tracking-widest px-[17px] pt-2.5 pb-1"
            style={{ color: "rgba(var(--ink),0.2)", letterSpacing: "0.08em" }}>
            Publication
          </div>
          <NavItem label="Radar" href={`/dashboard/${project.id}/radar`} aiBadge active={isActive("radar")} />
          <NavItem label="Chart by voice" href={`/dashboard/${project.id}/voice-chart`} active={isActive("voice-chart")} />
          <NavItem label="Graphical Abstract" href={`/dashboard/${project.id}/graphical`} active={isActive("graphical")} />
          <NavItem label="Poster" href={`/dashboard/${project.id}/poster`} active={isActive("poster")} />
          <NavItem label="LaTeX" href={`/dashboard/${project.id}/latex`} active={isActive("latex")} />
        </div>

        {/* EQUIPE */}
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest px-[17px] pt-2.5 pb-1"
            style={{ color: "rgba(var(--ink),0.2)", letterSpacing: "0.08em" }}>
            Team
          </div>
          <NavItem
            label="Overview"
            href={`/dashboard/${project.id}`}
            active={pathname === `/dashboard/${project.id}`}
          />
          <NavItem label="Invite team" href={`/dashboard/${project.id}/team`} active={isActive("/team")} />
          <NavItem label="Congress radar" href="/congresses" active={false} />
          <NavItem label="AI connections" href="/settings/ai" active={false} />
          <NavItem
            label="Chat"
            href={`/dashboard/${project.id}/chat`}
            active={isActive("chat")}
          />
        </div>
      </nav>

      {/* Bottom stats + user */}
      <div
        className="flex-shrink-0"
        style={{ padding: "10px 17px", borderTop: "1px solid var(--border)" }}
      >
        {stats && (
          <div className="flex flex-wrap gap-1 mb-2">
            {[
              { k: "T", v: stats.total, color: undefined },
              { k: "✓", v: stats.included, color: "#2E8B57" },
              { k: "✗", v: stats.excluded, color: "#F87171" },
              { k: "?", v: stats.conflicts, color: "#FBBF24" },
            ].map(({ k, v, color }) => (
              <div
                key={k}
                className="flex gap-1 text-xs px-1.5 py-0.5 rounded"
                style={{ background: "rgba(var(--ink),0.05)", color: "rgba(var(--ink),0.35)" }}
              >
                {k}
                <span style={{ color: color ?? "rgba(var(--ink),0.7)", fontWeight: 600 }}>{v}</span>
              </div>
            ))}
          </div>
        )}

        {/* Blind + kappa */}
        {stats && (
          <div className="flex items-center gap-1.5 mb-2">
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: "#2E5FA3", animation: "pulse 2s infinite" }}
            />
            <span className="text-xs" style={{ color: "rgba(var(--ink),0.35)" }}>
              Blind active
            </span>
            {stats.kappa !== null && (
              <span className="ml-auto text-xs font-bold" style={{ color: "#2E8B57" }}>
                κ {stats.kappa.toFixed(2)}
              </span>
            )}
          </div>
        )}

        {/* Theme toggle */}
        <div className="mb-2"><ThemeToggle /></div>

        {/* User */}
        {user && (
          <div
            className="flex items-center gap-2 pt-2 cursor-pointer group"
            style={{ borderTop: "1px solid var(--border)" }}
            onClick={logout}
            title="Click to sign out"
          >
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
              style={{ background: "linear-gradient(135deg,#1F3864,#2E5FA3)" }}
            >
              {user.name[0].toUpperCase()}
            </div>
            <div>
              <div className="text-xs font-semibold" style={{ color: "rgba(var(--ink),0.82)" }}>
                {user.name.split(" ")[0]}
              </div>
              <div className="text-xs" style={{ color: "rgba(var(--ink),0.3)" }}>
                Reviewer 1
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

function NavItem({
  label,
  href,
  active,
  tag,
  badge,
  dim,
  aiBadge,
}: {
  label: string;
  href?: string;
  active: boolean;
  tag?: string;
  badge?: number;
  dim?: boolean;
  aiBadge?: boolean;
}) {
  const base =
    "flex items-center h-[30px] px-[17px] text-[12.5px] relative transition-all select-none gap-0";

  const style: React.CSSProperties = {
    color: active
      ? "rgba(var(--ink),0.92)"
      : dim
      ? "rgba(var(--ink),0.18)"
      : "rgba(var(--ink),0.48)",
    background: active ? "rgba(46,95,163,0.16)" : undefined,
    fontWeight: active ? 500 : undefined,
    pointerEvents: dim ? "none" : undefined,
    cursor: dim ? "default" : "pointer",
  };

  const inner = (
    <>
      {active && (
        <span
          className="absolute left-0 top-[20%] bottom-[20%] w-0.5 rounded-r"
          style={{ background: "#2E5FA3" }}
        />
      )}
      <span className="flex-1">{label}</span>
      {tag && (
        <span className="text-[10px]" style={{ color: "rgba(var(--ink),0.28)" }}>
          {tag}
        </span>
      )}
      {badge !== undefined && badge > 0 && (
        <span
          className="text-[10px] font-bold text-white px-1.5 py-px rounded-full min-w-[18px] text-center"
          style={{ background: "#244E86" }}
        >
          {badge}
        </span>
      )}
      {aiBadge && (
        <span
          className="text-[10px] font-bold text-white px-1.5 py-px rounded-full"
          style={{ background: "rgba(46,95,163,0.7)" }}
        >
          AI
        </span>
      )}
    </>
  );

  if (href && !dim) {
    return (
      <Link href={href} className={base} style={style}>
        {inner}
      </Link>
    );
  }

  return (
    <div className={base} style={style}>
      {inner}
    </div>
  );
}
