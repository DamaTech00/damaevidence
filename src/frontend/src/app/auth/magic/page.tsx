"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/auth";
import { api } from "@/lib/api";

function MagicInner() {
  const { login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState("");
  // Links are single use, so redeeming twice burns the token. React in
  // development mounts effects twice, hence the guard.
  const redeemed = useRef(false);

  useEffect(() => {
    if (redeemed.current) return;
    redeemed.current = true;

    const token = params.get("token");
    if (!token) {
      setError("This link is missing its token.");
      return;
    }

    api.auth
      .verifyMagicLink(token)
      .then((tokens) => login(tokens.access_token, tokens.refresh_token))
      .then(() => router.replace("/dashboard"))
      .catch((err: unknown) =>
        setError(
          err instanceof Error
            ? err.message
            : "This sign-in link is no longer valid."
        )
      );
  }, [login, params, router]);

  return (
    <div className="h-full flex items-center justify-center">
      <div className="w-full max-w-sm text-center">
        {error ? (
          <>
            <p className="text-sm mb-2" style={{ color: "rgba(var(--ink),0.88)" }}>
              Sign-in link not accepted
            </p>
            <p className="text-sm leading-6 mb-6" style={{ color: "rgba(var(--ink),0.45)" }}>
              {error}
            </p>
            <a
              href="/login"
              className="inline-block py-2.5 px-5 rounded-lg text-sm font-semibold"
              style={{ background: "#244E86", color: "#fff" }}
            >
              Request a new link
            </a>
          </>
        ) : (
          <p className="text-sm" style={{ color: "rgba(var(--ink),0.4)" }}>
            Signing you in...
          </p>
        )}
      </div>
    </div>
  );
}

export default function MagicLinkPage() {
  return (
    <Suspense>
      <MagicInner />
    </Suspense>
  );
}
