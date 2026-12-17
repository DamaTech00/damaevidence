"use client";

import { useState } from "react";
import { api } from "@/lib/api";

const FIELD_STYLE = {
  background: "rgba(var(--ink),0.07)",
  border: "1px solid rgba(var(--ink),0.1)",
  color: "rgba(var(--ink),0.88)",
} as const;

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [devLink, setDevLink] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const email = (new FormData(e.currentTarget).get("email") as string).trim();
    try {
      const res = await api.auth.requestMagicLink(email);
      setSentTo(email);
      setDevLink(res.dev_link ?? null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not send the link");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="h-full flex items-center justify-center">
      <div className="w-full max-w-sm">

        <div className="flex items-center gap-3 mb-10 justify-center">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold text-lg"
            style={{ background: "#244E86" }}
          >
            d
          </div>
          <span className="text-2xl font-bold tracking-tight" style={{ color: "#F0EEFF" }}>
            Dama Evidence
          </span>
        </div>

        {sentTo ? (
          <div className="text-center">
            <p className="text-sm mb-2" style={{ color: "rgba(var(--ink),0.88)" }}>
              Check your inbox
            </p>
            <p className="text-sm leading-6" style={{ color: "rgba(var(--ink),0.45)" }}>
              If <span style={{ color: "rgba(var(--ink),0.7)" }}>{sentTo}</span> has a Dama
              account, a sign-in link is on its way. It works once and expires shortly.
            </p>

            {devLink && (
              <div
                className="mt-6 p-3 rounded-lg text-left"
                style={{ background: "rgba(var(--ink),0.06)", border: "1px dashed rgba(var(--ink),0.18)" }}
              >
                <p className="text-xs mb-2" style={{ color: "rgba(var(--ink),0.35)" }}>
                  Development — no email was sent:
                </p>
                <a
                  href={devLink}
                  className="text-xs break-all underline"
                  style={{ color: "#7AA2F7" }}
                >
                  {devLink}
                </a>
              </div>
            )}

            <button
              onClick={() => { setSentTo(null); setDevLink(null); }}
              className="mt-6 text-xs underline"
              style={{ color: "rgba(var(--ink),0.35)" }}
            >
              Use a different address
            </button>
          </div>
        ) : (
          <>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                name="email"
                type="email"
                placeholder="you@institution.edu"
                autoComplete="email"
                required
                className="w-full px-3 py-2.5 rounded-lg text-sm outline-none"
                style={FIELD_STYLE}
              />
              {error && <p className="text-sm" style={{ color: "#F87171" }}>{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg text-sm font-semibold transition-all disabled:opacity-50"
                style={{ background: "#244E86", color: "#fff" }}
              >
                {loading ? "Sending..." : "Email me a sign-in link"}
              </button>
            </form>

            <p className="text-center text-xs mt-4 leading-5" style={{ color: "rgba(var(--ink),0.28)" }}>
              No password to remember, and none for us to lose.
            </p>

            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px" style={{ background: "rgba(var(--ink),0.08)" }} />
              <span className="text-xs" style={{ color: "rgba(var(--ink),0.25)" }}>or</span>
              <div className="flex-1 h-px" style={{ background: "rgba(var(--ink),0.08)" }} />
            </div>

            <a
              href={api.auth.googleLoginUrl()}
              className="flex items-center justify-center gap-3 w-full py-3 px-4 rounded-lg font-medium text-sm transition-all"
              style={{
                background: "rgba(var(--ink),0.07)",
                color: "rgba(var(--ink),0.82)",
                border: "1px solid rgba(var(--ink),0.1)",
              }}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/>
                <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/>
                <path fill="#FBBC05" d="M3.964 10.706A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.038l3.007-2.332z"/>
                <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.962L3.964 7.294C4.672 5.163 6.656 3.58 9 3.58z"/>
              </svg>
              Sign in with Google
            </a>
          </>
        )}
      </div>
    </div>
  );
}
