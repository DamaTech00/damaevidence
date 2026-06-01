"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/auth";
import { Suspense } from "react";

function CallbackInner() {
  const { login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();

  useEffect(() => {
    const access = params.get("access_token");
    const refresh = params.get("refresh_token");

    if (access && refresh) {
      login(access, refresh)
        .then(() => router.replace("/dashboard"))
        .catch(() => router.replace("/login?error=auth_failed"));
    } else {
      router.replace("/login?error=missing_tokens");
    }
  }, []);

  return (
    <div className="h-full flex items-center justify-center">
      <div className="text-sm" style={{ color: "rgba(255,255,255,0.4)" }}>
        Autenticando...
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense>
      <CallbackInner />
    </Suspense>
  );
}
