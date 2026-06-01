"use client";

import { useEffect, useState } from "react";

/** Toggles between dark and light (Cochrane) theme, persisted in localStorage. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const t = (document.documentElement.getAttribute("data-theme") as "dark" | "light") || "dark";
    setTheme(t);
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("dama_theme", next); } catch {}
  }

  return (
    <button
      onClick={toggle}
      title={theme === "dark" ? "Mudar para tema claro (Cochrane)" : "Mudar para tema escuro"}
      className="flex items-center gap-2 w-full px-2 py-1.5 rounded text-xs transition-all"
      style={{ background: "rgba(var(--ink),0.05)", color: "rgba(var(--ink),0.55)" }}
    >
      {theme === "dark" ? (
        // sun
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
      ) : (
        // moon
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>
      )}
      <span className="flex-1 text-left">{theme === "dark" ? "Tema: escuro" : "Tema: claro (Cochrane)"}</span>
    </button>
  );
}
