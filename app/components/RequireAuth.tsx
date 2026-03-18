"use client";

import React, { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "../context/AuthContext";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/notes",
  "/homework",
  "/quiz",
  "/assistant",
  "/scan",
  "/settings",
  "/history",
  "/support",
];

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const isProtected = PROTECTED_PREFIXES.some((p) =>
    pathname?.startsWith(p)
  );

  useEffect(() => {
    if (loading) return;
    if (!isProtected) return;

    if (!user) {
      if (pathname !== "/") {
        router.replace("/");
      }
    }
  }, [user, loading, pathname, router, isProtected]);

  if (!isProtected) {
    return <>{children}</>;
  }

  if (loading || !user) {
    return (
      <main className="page-shell min-h-screen bg-[radial-gradient(circle_at_top,_#4c1d95,_#020617_55%)] flex items-center justify-center px-4 py-10">
        <div className="rounded-[32px] border border-white/10 bg-white/5 px-6 py-7 text-slate-50">
          <p className="text-xs text-violet-200/90">
            Duke verifikuar hyrjen…
          </p>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}

