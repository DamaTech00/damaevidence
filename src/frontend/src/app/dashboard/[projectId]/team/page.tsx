"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { apiExtra, DEMO_MODE, type Invitation } from "@/lib/api";
import { Notice, buttonStyle, card, errMsg, inputStyle } from "@/components/account/AccountShell";

export default function TeamPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"reviewer" | "observer">("reviewer");
  const [invites, setInvites] = useState<Invitation[]>([]);
  const [msg, setMsg] = useState<{ tone: "ok" | "error" | "info"; text: string } | null>(null);
  const [canManage, setCanManage] = useState(true);

  const load = useCallback(async () => {
    try {
      setInvites(await apiExtra.team.invitations(projectId));
      setCanManage(true);
    } catch {
      setCanManage(false); // only the PI can list invitations
    }
  }, [projectId]);

  useEffect(() => {
    if (DEMO_MODE) return;
    apiExtra.team.invitations(projectId).then(setInvites).catch(() => setCanManage(false));
  }, [projectId]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    try {
      const r = await apiExtra.team.invite(projectId, email.trim(), role);
      setMsg({ tone: r.email_sent ? "ok" : "info", text: r.email_sent ? "Invitation sent. The person signs in with that email address and joins automatically." : "Invitation saved, but the email could not be sent. Ask the person to sign in with that address." });
      setEmail("");
      load();
    } catch (err) {
      setMsg({ tone: "error", text: errMsg(err) });
    }
  }

  async function revoke(i: Invitation) {
    try { await apiExtra.team.revoke(projectId, i.id); load(); } catch (err) { setMsg({ tone: "error", text: errMsg(err) }); }
  }

  return (
    <div className="h-full overflow-y-auto p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-xl font-bold tracking-tight">Team</h1>
        <p className="text-sm mt-1 mb-4" style={{ color: "rgba(var(--ink),0.45)" }}>
          Invite collaborators by email. Reviewers screen and extract; observers can only read. Only the PI can invite.
        </p>
        {DEMO_MODE && <Notice tone="warn">Demo mode: this screen needs the real backend.</Notice>}
        {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
        {!canManage && <Notice tone="info">Only the project&apos;s PI can manage invitations.</Notice>}
        {canManage && (
          <form onSubmit={send} style={card} className="flex flex-wrap gap-2 items-end text-sm">
            <label className="flex-1 min-w-56">
              Email
              <input style={inputStyle} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label>
              Role
              <select style={inputStyle} value={role} onChange={(e) => setRole(e.target.value as "reviewer" | "observer")}>
                <option value="reviewer">Reviewer</option>
                <option value="observer">Observer</option>
              </select>
            </label>
            <button type="submit" style={{ ...buttonStyle, background: "#244E86", color: "white" }}>Invite</button>
          </form>
        )}
        {invites.length > 0 && (
          <>
            <h2 className="font-semibold mt-6 mb-2 text-sm uppercase tracking-widest" style={{ color: "rgba(var(--ink),0.4)" }}>Open invitations</h2>
            <ul className="space-y-2 text-sm">
              {invites.map((i) => (
                <li key={i.id} style={card} className="flex items-center gap-3">
                  <span className="flex-1">{i.email} · {i.role} · expires {new Date(i.expires_at).toLocaleDateString()}</span>
                  <button style={buttonStyle} onClick={() => revoke(i)}>Revoke</button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
