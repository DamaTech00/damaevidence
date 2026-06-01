"use client";

import { useEffect, useState } from "react";

/**
 * Cadeado de acesso ao demo (client-side).
 * Só atua quando NEXT_PUBLIC_DEMO_MODE === "true" (a demo pública na Vercel).
 * Em dev local com backend, não bloqueia.
 *
 * Segurança: guardamos apenas o HASH (SHA-256) da senha, nunca o texto puro.
 * É um "cadeado de portão" — segura acesso casual; não substitui auth de servidor.
 * Para trocar a senha, gere um novo hash e substitua PASSWORD_HASH.
 */
const DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

// hash de "dama2026"
const PASSWORD_HASH =
  "4972a83360ec2739d5ba5fcf106905fd1f46f20424e65ae4d11f1f8f61ff485e";

const STORAGE_KEY = "dama_demo_ok";

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export default function Gate({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (!DEMO) return;
    try {
      if (sessionStorage.getItem(STORAGE_KEY) === "1") setUnlocked(true);
    } catch {}
  }, []);

  // Sem modo demo (dev local): nunca bloqueia.
  if (!DEMO) return <>{children}</>;

  // Evita flash/hydration mismatch antes de saber o estado.
  if (!mounted) return null;

  if (unlocked) return <>{children}</>;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(false);
    try {
      const h = await sha256Hex(value.trim());
      if (h === PASSWORD_HASH) {
        try {
          sessionStorage.setItem(STORAGE_KEY, "1");
        } catch {}
        setUnlocked(true);
      } else {
        setError(true);
        setValue("");
      }
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background:
          "radial-gradient(1200px 600px at 50% -10%, #14224a 0%, #0E0C1E 55%)",
        color: "#F0EEFF",
        fontFamily:
          '-apple-system, "SF Pro Display", "Inter", system-ui, sans-serif',
        padding: 24,
      }}
    >
      <form
        onSubmit={submit}
        style={{
          width: "100%",
          maxWidth: 380,
          background: "rgba(22,19,46,0.85)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 16,
          padding: "34px 30px",
          boxShadow: "0 20px 60px rgba(0,0,0,0.45)",
          backdropFilter: "blur(8px)",
        }}
      >
        {/* Logo */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            justifyContent: "center",
            marginBottom: 22,
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 9,
              background: "#244E86",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 700,
              fontSize: 17,
            }}
          >
            d
          </div>
          <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.02em" }}>
            Dama Evidence
          </span>
        </div>

        {/* Cadeado */}
        <div style={{ textAlign: "center", marginBottom: 6 }}>
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#5B8FCF"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ display: "inline-block" }}
          >
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>

        <p
          style={{
            textAlign: "center",
            fontSize: 13.5,
            color: "rgba(255,255,255,0.6)",
            margin: "4px 0 22px",
            lineHeight: 1.5,
          }}
        >
          Demonstração privada.
          <br />
          Digite a senha de acesso para continuar.
        </p>

        <input
          type="password"
          value={value}
          autoFocus
          onChange={(e) => {
            setValue(e.target.value);
            setError(false);
          }}
          placeholder="Senha"
          style={{
            width: "100%",
            padding: "12px 14px",
            borderRadius: 10,
            border: error
              ? "1px solid #F87171"
              : "1px solid rgba(255,255,255,0.14)",
            background: "rgba(255,255,255,0.04)",
            color: "#F0EEFF",
            fontSize: 14,
            outline: "none",
            marginBottom: error ? 8 : 16,
          }}
        />

        {error && (
          <p style={{ color: "#F87171", fontSize: 12.5, margin: "0 0 14px" }}>
            Senha incorreta. Tente novamente.
          </p>
        )}

        <button
          type="submit"
          disabled={busy || !value}
          style={{
            width: "100%",
            padding: "12px 14px",
            borderRadius: 10,
            border: "none",
            background: busy || !value ? "rgba(36,78,134,0.5)" : "#244E86",
            color: "#fff",
            fontSize: 14,
            fontWeight: 600,
            cursor: busy || !value ? "default" : "pointer",
            transition: "background 0.15s ease",
          }}
        >
          {busy ? "Verificando…" : "Entrar"}
        </button>

        <p
          style={{
            textAlign: "center",
            fontSize: 11,
            color: "rgba(255,255,255,0.3)",
            marginTop: 18,
          }}
        >
          © 2026 Fernanda Damasceno de Souza · Confidencial
        </p>
      </form>
    </div>
  );
}
