"use client";

import { useEffect, useState } from "react";
import { apiExtra, type AIConnection, type AIProvider } from "@/lib/api";
import { AccountShell, Notice, buttonStyle, card, errMsg, inputStyle } from "@/components/account/AccountShell";

export default function AISettingsPage() {
  const [providers, setProviders] = useState<AIProvider[]>([]);
  const [conns, setConns] = useState<AIConnection[]>([]);
  const [providerId, setProviderId] = useState("anthropic");
  const [label, setLabel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("");
  const [baseUrlEdit, setBaseUrlEdit] = useState<string | null>(null);
  const [makeDefault, setMakeDefault] = useState(true);
  const [msg, setMsg] = useState<{ tone: "ok" | "error" | "info"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const provider = providers.find((p) => p.id === providerId);
  const baseUrl = baseUrlEdit ?? provider?.default_base_url ?? "";

  async function reload() {
    const [p, c] = await Promise.all([apiExtra.ai.providers(), apiExtra.ai.list()]);
    setProviders(p);
    setConns(c);
  }

  useEffect(() => {
    Promise.all([apiExtra.ai.providers(), apiExtra.ai.list()])
      .then(([p, c]) => { setProviders(p); setConns(c); })
      .catch((e) => setMsg({ tone: "error", text: errMsg(e) }));
  }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await apiExtra.ai.create({
        provider: providerId,
        label: label.trim() || "default",
        api_key: apiKey || undefined,
        model: model.trim() || undefined,
        base_url: provider?.needs_base_url ? baseUrl.trim() || undefined : undefined,
        make_default: makeDefault,
      });
      setApiKey("");
      setLabel("");
      await reload();
      setMsg({ tone: "ok", text: "Connection saved. The key is stored encrypted and will not be shown again." });
    } catch (err) {
      setMsg({ tone: "error", text: errMsg(err) });
    } finally {
      setBusy(false);
    }
  }

  async function test(c: AIConnection) {
    setMsg({ tone: "info", text: `Testing ${c.label}...` });
    try {
      const r = await apiExtra.ai.test(c.id);
      setMsg({ tone: "ok", text: `Works: ${r.provider} / ${r.model}` });
      await reload();
    } catch (err) {
      setMsg({ tone: "error", text: errMsg(err) });
    }
  }

  async function makeDef(c: AIConnection) {
    try { await apiExtra.ai.makeDefault(c.id); await reload(); } catch (err) { setMsg({ tone: "error", text: errMsg(err) }); }
  }

  async function remove(c: AIConnection) {
    if (!window.confirm(`Remove connection "${c.label}"? The saved key is deleted.`)) return;
    try { await apiExtra.ai.remove(c.id); await reload(); } catch (err) { setMsg({ tone: "error", text: errMsg(err) }); }
  }

  return (
    <AccountShell
      title="AI connections"
      subtitle="Use your own model inside Dama: Claude, GPT, Grok, Gemini, OpenRouter, a local Ollama or any OpenAI-compatible server."
    >
      <Notice tone="info">
        Dama connects with an <b>API key</b> from the provider (or OpenRouter / a local model). Logging in with a
        Claude, ChatGPT or Gemini <i>subscription</i> is not possible: those plans do not allow third-party apps to use
        the login. Text you analyse is sent to the provider you choose.
      </Notice>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}

      <h2 className="font-semibold mt-6 mb-2 text-sm uppercase tracking-widest" style={{ color: "rgba(var(--ink),0.4)" }}>
        Your connections
      </h2>
      {conns.length === 0 && <p className="text-sm" style={{ color: "rgba(var(--ink),0.45)" }}>None yet. AI features fall back to the server&apos;s key, or to offline rules.</p>}
      <ul className="space-y-2">
        {conns.map((c) => (
          <li key={c.id} style={card} className="flex flex-wrap items-center gap-3 text-sm">
            <div className="flex-1 min-w-48">
              <div className="font-semibold">
                {providers.find((p) => p.id === c.provider)?.label ?? c.provider} — {c.label}
                {c.is_default && <span className="ml-2 text-xs" style={{ color: "#2E8B57" }}>default</span>}
              </div>
              <div style={{ color: "rgba(var(--ink),0.45)" }}>
                {c.model ?? "default model"} · {c.key_saved ? `key ••••${c.key_hint ?? ""}` : "no key"}
                {c.last_used_at && ` · used ${new Date(c.last_used_at).toLocaleDateString()}`}
              </div>
            </div>
            <button style={buttonStyle} onClick={() => test(c)}>Test</button>
            {!c.is_default && <button style={buttonStyle} onClick={() => makeDef(c)}>Make default</button>}
            <button style={{ ...buttonStyle, color: "#F87171" }} onClick={() => remove(c)}>Remove</button>
          </li>
        ))}
      </ul>

      <h2 className="font-semibold mt-8 mb-2 text-sm uppercase tracking-widest" style={{ color: "rgba(var(--ink),0.4)" }}>
        Add a connection
      </h2>
      <form onSubmit={add} style={card} className="space-y-3 text-sm">
        <label className="block">
          Provider
          <select style={inputStyle} value={providerId} onChange={(e) => { setProviderId(e.target.value); setBaseUrlEdit(null); }}>
            {providers.map((p) => (
              <option key={p.id} value={p.id} disabled={!p.available}>
                {p.label}{!p.available ? " (not allowed on this server)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          Name (optional)
          <input style={inputStyle} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. my lab key" maxLength={80} />
        </label>
        {provider?.needs_key && (
          <label className="block">
            API key
            <input
              style={inputStyle}
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              required
              maxLength={512}
            />
          </label>
        )}
        {provider?.needs_base_url && (
          <label className="block">
            Server address
            <input style={inputStyle} value={baseUrl} onChange={(e) => setBaseUrlEdit(e.target.value)} placeholder="https://..." />
          </label>
        )}
        <label className="block">
          Model {provider?.needs_model ? "" : "(optional)"}
          <input style={inputStyle} value={model} onChange={(e) => setModel(e.target.value)} required={provider?.needs_model} placeholder="e.g. a model id from the provider" />
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={makeDefault} onChange={(e) => setMakeDefault(e.target.checked)} />
          Use as default
        </label>
        <button type="submit" disabled={busy || !provider} style={{ ...buttonStyle, background: "#244E86", color: "white" }}>
          {busy ? "Saving..." : "Save connection"}
        </button>
      </form>
    </AccountShell>
  );
}
