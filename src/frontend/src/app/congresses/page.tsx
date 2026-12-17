"use client";

import { useEffect, useState } from "react";
import { apiExtra, type Congress } from "@/lib/api";
import { AccountShell, Notice, buttonStyle, card, errMsg, inputStyle } from "@/components/account/AccountShell";

function fmt(d: string | null) {
  return d ? new Date(d + "T00:00:00").toLocaleDateString("pt-BR") : "—";
}

export default function CongressRadarPage() {
  const [items, setItems] = useState<Congress[]>([]);
  const [q, setQ] = useState("");
  const [view, setView] = useState<"radar" | "all">("all");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const req = view === "radar" ? apiExtra.congresses.radar(180) : apiExtra.congresses.list({ q: q || undefined });
    req
      .then((r) => { if (!cancelled) { setItems(r); setError(null); } })
      .catch((e) => { if (!cancelled) setError(errMsg(e)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [view, q]);

  async function toggleWatch(c: Congress) {
    try {
      if (c.watching) await apiExtra.congresses.unwatch(c.id);
      else await apiExtra.congresses.watch(c.id);
      setItems((xs) => xs.map((x) => (x.id === c.id ? { ...x, watching: !c.watching } : x)));
    } catch (e) {
      setError(errMsg(e));
    }
  }

  return (
    <AccountShell title="Congress radar" subtitle="Only events with an official page. Always confirm dates on the official site before submitting.">
      <div className="flex flex-wrap gap-2 mb-4 items-center">
        <button style={{ ...buttonStyle, fontWeight: view === "all" ? 800 : 500 }} onClick={() => { setLoading(true); setView("all"); }}>All upcoming</button>
        <button style={{ ...buttonStyle, fontWeight: view === "radar" ? 800 : 500 }} onClick={() => { setLoading(true); setView("radar"); }}>Abstract deadline in 6 months</button>
        {view === "all" && (
          <input style={{ ...inputStyle, width: 220 }} placeholder="Search by name" value={q} onChange={(e) => { setLoading(true); setQ(e.target.value); }} />
        )}
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      {loading && <p className="text-sm" style={{ color: "rgba(var(--ink),0.45)" }}>Loading...</p>}
      {!loading && items.length === 0 && !error && (
        <Notice tone="info">
          Nothing listed yet. The list is curated by hand from official pages; an admin can add events.
        </Notice>
      )}
      <ul className="space-y-3">
        {items.map((c) => (
          <li key={c.id} style={card} className="text-sm">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <a href={c.official_url} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                  {c.name}
                </a>
                <div style={{ color: "rgba(var(--ink),0.5)" }}>
                  {[c.organizer, c.location].filter(Boolean).join(" · ")}
                </div>
                <div className="mt-1">
                  {fmt(c.start_date)} – {fmt(c.end_date)}
                  {c.format && <span className="ml-2" style={{ color: "rgba(var(--ink),0.5)" }}>({c.format.replace("_", " ")})</span>}
                </div>
                <div className="mt-1">
                  Abstract deadline: <b>{fmt(c.abstract_deadline)}</b>
                  {c.days_to_abstract_deadline != null && c.days_to_abstract_deadline >= 0 && ` (${c.days_to_abstract_deadline} days)`}
                  {c.abstract_deadline == null && <span style={{ color: "rgba(var(--ink),0.5)" }}> not published</span>}
                </div>
                <div className="mt-1 text-xs" style={{ color: c.status === "confirmed" ? "#2E8B57" : "#FBBF24" }}>
                  {c.status === "confirmed" ? `Confirmed on official page${c.verified_at ? ` (${fmt(c.verified_at)})` : ""}` : "To verify — dates may be outdated"}
                </div>
                {c.notes && <div className="mt-1 text-xs" style={{ color: "rgba(var(--ink),0.5)" }}>{c.notes}</div>}
              </div>
              <button style={buttonStyle} onClick={() => toggleWatch(c)} aria-pressed={c.watching}>
                {c.watching ? "Watching ✓" : "Watch"}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </AccountShell>
  );
}
