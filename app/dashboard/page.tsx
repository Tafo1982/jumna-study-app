"use client";

import Link from "next/link";
import React from "react";
import { StaggerSection } from "../components/StaggerSection";
import { useAuth } from "../context/AuthContext";
import { RequireAuth } from "../components/RequireAuth";

export default function DashboardPage() {
  const { user } = useAuth();
  const sotDetyra = [
    "Përsërit notat e matematikës për testin e nesërm.",
    "Shkruaj 3 pyetje që nuk i kupton mirë te fizika.",
    "Planifiko 20 minuta lexim për letërsi."
  ];

  return (
    <RequireAuth>
      <main className="page-shell min-h-screen bg-[radial-gradient(circle_at_top,_#4c1d95,_#020617_55%)] text-slate-50 flex justify-center px-4 py-8">
      <div className="w-full max-w-4xl space-y-6 rounded-[32px] border border-white/10 bg-white/5 p-5 shadow-[0_24px_80px_rgba(15,23,42,0.9)] backdrop-blur-2xl">
        <StaggerSection index={0}>
        <header className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-indigo-300">
              Paneli i studentit
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-50">
              Mirë se erdhe tek StudyMate AI
            </h1>
            <p className="text-sm text-slate-400">
              Zgjidh shpejt çfarë dëshiron të bësh sot.
            </p>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {user && (
              <span className="text-[11px] text-violet-200/90">
                Je kyçur si {user.displayName}
              </span>
            )}
            <Link
              href="/settings"
              className="inline-flex items-center justify-center rounded-full border border-violet-500/40 px-3 py-1 text-xs text-violet-200 hover:bg-violet-500/20"
            >
              Cilësimet
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300 hover:bg-slate-800"
            >
              Faqja kryesore
            </Link>
          </div>
        </header>
        </StaggerSection>

        <StaggerSection index={1}>
        <section className="grid gap-3 sm:grid-cols-2">
          <NavTile href="/notes" title="Shënimet" subtitle="Ruaj idetë dhe përmbledhjet." />
          <NavTile
            href="/homework"
            title="Ndihmë për detyrat"
            subtitle="Strukturo detyrat hap pas hapi."
          />
          <NavTile
            href="/quiz"
            title="Kuiz"
            subtitle="Krijo pyetje të shpejta për përsëritje."
          />
          <NavTile
            href="/scan"
            title="Skano Librin"
            subtitle="Lexo faqe nga libri me kamerë."
          />
          <NavTile
            href="/assistant"
            title="Asistenti AI"
            subtitle="Bisedo me një tutor virtual."
          />
          <NavTile
            href="/support"
            title="Këshilla & Mbështetje"
            subtitle="Mbështetje e qetë për stres dhe studim."
          />
          <NavTile
            href="/history"
            title="Historia ime"
            subtitle="Aktivitetet e fundit: shënime, detyra, kuiz, skanime."
          />
          <NavTile
            href="/settings"
            title="Cilësimet"
            subtitle="OpenAI çelësi dhe prompt për çdo modul."
          />
        </section>
        </StaggerSection>

        <StaggerSection index={2}>
        <section className="rounded-2xl border border-white/12 bg-white/5 p-4">
          <h2 className="mb-2 text-sm font-semibold text-slate-100">Sot</h2>
          <p className="mb-3 text-xs text-violet-100/80">
            Këto janë vetëm sugjerime. Mund t&apos;i përshtasësh sipas nevojës tënde.
          </p>
          <ul className="space-y-1 text-sm text-slate-100">
            {sotDetyra.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-[6px] h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
        </StaggerSection>
      </div>
    </main>
    </RequireAuth>
  );
}

function NavTile(props: { href: string; title: string; subtitle: string }) {
  const { href, title, subtitle } = props;
  return (
    <Link
      href={href}
      className="nav-card group rounded-2xl border border-slate-800 bg-slate-900/70 p-4 hover:border-indigo-400/70 hover:bg-slate-900"
    >
      <h3 className="mb-1 text-sm font-semibold text-slate-50">{title}</h3>
      <p className="text-xs text-slate-400">{subtitle}</p>
      <span className="mt-3 inline-flex text-[11px] font-medium text-indigo-300 group-hover:text-indigo-200">
        Hape panelin →
      </span>
    </Link>
  );
}

