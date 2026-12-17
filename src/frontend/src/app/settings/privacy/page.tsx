"use client";

import { useState } from "react";
import { useAuth } from "@/contexts/auth";
import { apiExtra } from "@/lib/api";
import { AccountShell, Notice, buttonStyle, card, errMsg, inputStyle } from "@/components/account/AccountShell";

export default function PrivacyPage() {
  const { user, logout } = useAuth();
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [soleToo, setSoleToo] = useState(false);

  async function download() {
    try {
      const data = await apiExtra.account.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "dama-my-data.json";
      a.click();
      URL.revokeObjectURL(url);
      setMsg({ tone: "ok", text: "File downloaded." });
    } catch (e) {
      setMsg({ tone: "error", text: errMsg(e) });
    }
  }

  async function remove(e: React.FormEvent) {
    e.preventDefault();
    if (!window.confirm("Anonymise your account? This cannot be undone.")) return;
    try {
      await apiExtra.account.remove(confirmEmail, soleToo);
      logout();
    } catch (err) {
      setMsg({ tone: "error", text: errMsg(err) });
    }
  }

  return (
    <AccountShell title="Privacy & data" subtitle="What Dama holds about you, and how to take it out.">
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <section style={card} className="text-sm mb-6">
        <h2 className="font-semibold mb-1">Download my data</h2>
        <p className="mb-3" style={{ color: "rgba(var(--ink),0.5)" }}>Everything stored about your account, as a JSON file.</p>
        <button style={buttonStyle} onClick={download}>Download</button>
      </section>
      <section style={card} className="text-sm">
        <h2 className="font-semibold mb-1" style={{ color: "#F87171" }}>Delete my account</h2>
        <p className="mb-3" style={{ color: "rgba(var(--ink),0.5)" }}>
          Your name and email are removed and your AI keys, watched congresses and invitations are deleted. Your past
          screening decisions stay (as &ldquo;Deleted user&rdquo;) so your team&apos;s review remains consistent. Not possible while you
          are PI of a project with other members: hand it over first.
        </p>
        <form onSubmit={remove} className="space-y-3">
          <label className="block">
            Type your email ({user?.email}) to confirm
            <input style={inputStyle} type="email" value={confirmEmail} onChange={(e) => setConfirmEmail(e.target.value)} required />
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={soleToo} onChange={(e) => setSoleToo(e.target.checked)} />
            Also delete projects where I am the only member
          </label>
          <button type="submit" style={{ ...buttonStyle, color: "#F87171" }}>Delete account</button>
        </form>
      </section>
    </AccountShell>
  );
}
