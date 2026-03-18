"use client";

import Link from "next/link";
import { AuthForm } from "./components/AuthForm";
import { useAuth } from "./context/AuthContext";

export default function Home() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="page-shell min-h-screen bg-[radial-gradient(circle_at_top,_#4c1d95,_#020617_55%)] flex items-center justify-center px-4 py-10">
        <div className="rounded-[32px] border border-white/10 bg-white/5 px-6 py-7 text-slate-50">
          <p className="text-xs text-violet-200/90">Duke ngarkuar…</p>
        </div>
      </main>
    );
  }

  return (
    <main
      className="page-shell min-h-screen bg-[radial-gradient(circle_at_top,_#4c1d95,_#020617_55%)] flex items-center justify-center px-4 py-10"
    >
      <div
        className="relative w-full max-w-md rounded-[32px] border border-white/10 bg-white/5 px-6 py-7 text-slate-50 shadow-[0_24px_80px_rgba(15,23,42,0.9)] backdrop-blur-2xl"
      >
        <div className="absolute inset-x-10 -top-16 h-24 rounded-full bg-[conic-gradient(from_140deg,_rgba(244,114,182,0.3),_rgba(129,140,248,0.6),_rgba(56,189,248,0.3))] blur-3xl opacity-70" />

        <div className="relative space-y-5">
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-400 via-fuchsia-400 to-sky-400 shadow-[0_0_30px_rgba(129,140,248,0.7)]">
              <span className="text-sm font-bold text-slate-950">AI</span>
            </div>
            <p className="text-[11px] tracking-[0.25em] uppercase text-violet-200/90">
              StudyMate AI
            </p>
            {user ? (
              <>
                <h1 className="text-xl font-semibold text-slate-50">
                  Mirë se u ktheve, {user.displayName}
                </h1>
                <p className="max-w-xs text-xs text-violet-100/80">
                  Vazhdo aty ku e le: shënime, detyra, kuize, skanime dhe biseda me asistentin tënd.
                </p>
              </>
            ) : (
              <>
                <h1 className="text-xl font-semibold text-slate-50">
                  Mirë se vini
                </h1>
                <p className="max-w-xs text-xs text-violet-100/80">
                  Hyni ose regjistrohuni për të ruajtur progresin, ose vazhdoni pa hyrje.
                </p>
              </>
            )}
          </div>

          {user ? (
            <div className="space-y-3 text-xs text-slate-100/90">
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-violet-200/90">
                Shko direkt te
              </p>
              <div className="grid grid-cols-2 gap-2">
                <QuickLink href="/dashboard" label="Paneli" />
                <QuickLink href="/notes" label="Shënimet e Mia" />
                <QuickLink href="/homework" label="Ndihmë për Detyrat" />
                <QuickLink href="/quiz" label="Kuiz" />
                <QuickLink href="/assistant" label="Asistenti AI" />
                <QuickLink href="/scan" label="Skano Librin" />
                <QuickLink href="/support" label="Këshilla & Mbështetje" />
                <QuickLink href="/settings" label="Cilësimet" />
              </div>
            </div>
          ) : (
            <>
              <AuthForm />
              <div className="mt-4 space-y-2 text-xs">
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-violet-200/90">
                  Shko direkt te
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <QuickLink href="/dashboard" label="Paneli" />
                  <QuickLink href="/notes" label="Shënimet e Mia" />
                  <QuickLink href="/homework" label="Ndihmë për Detyrat" />
                  <QuickLink href="/quiz" label="Kuiz" />
                  <QuickLink href="/assistant" label="Asistenti AI" />
                  <QuickLink href="/scan" label="Skano Librin" />
                  <QuickLink href="/support" label="Këshilla & Mbështetje" />
                  <QuickLink href="/settings" label="Cilësimet" />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

function QuickLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="nav-card inline-flex items-center justify-center rounded-full border border-violet-400/40 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-violet-50/90 hover:bg-white/10 hover:border-violet-300/80"
    >
      {label}
    </Link>
  );
}
