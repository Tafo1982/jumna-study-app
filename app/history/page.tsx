"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { StaggerSection } from "../components/StaggerSection";
import { RequireAuth } from "../components/RequireAuth";
import { getHistory, type HistoryItem, type HistoryType } from "../lib/learning-history";

const TYPE_LABELS: Record<HistoryType, string> = {
  notes: "Shënimet",
  homework: "Ndihmë për Detyrat",
  quiz: "Kuiz",
  scan: "Skanim",
  assistant: "Asistenti AI"
};

function HistoryIcon({ type }: { type: HistoryType }) {
  const base = "inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-sm ";
  const styles: Record<HistoryType, string> = {
    notes: "bg-violet-500/30 text-violet-200",
    homework: "bg-amber-500/30 text-amber-200",
    quiz: "bg-emerald-500/30 text-emerald-200",
    scan: "bg-sky-500/30 text-sky-200",
    assistant: "bg-fuchsia-500/30 text-fuchsia-200"
  };
  const icons: Record<HistoryType, string> = {
    notes: "📝",
    homework: "📋",
    quiz: "❓",
    scan: "📷",
    assistant: "💬"
  };
  return (
    <span className={base + (styles[type] ?? "")} aria-hidden>
      {icons[type]}
    </span>
  );
}

export default function HistoryPage() {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    setItems(getHistory());
  }, []);

  return (
    <RequireAuth>
      <main className="page-shell min-h-screen bg-[radial-gradient(circle_at_top,_#4c1d95,_#020617_55%)] text-slate-50 flex justify-center px-4 py-8">
      <StaggerSection
        index={0}
        className="w-full max-w-3xl space-y-4 rounded-[28px] border border-white/10 bg-white/5 p-5 shadow-[0_24px_80px_rgba(15,23,42,0.9)] backdrop-blur-2xl"
      >
        <header className="flex items-baseline justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-indigo-300">
              Historia ime
            </p>
            <h1 className="mt-1 text-xl font-semibold text-slate-50">
              Aktivitetet e fundit
            </h1>
            <p className="text-xs text-violet-100/80">
              Shiko shënimet, detyrat, kuizet dhe skanimet e fundit. Kliko për të zgjeruar.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard"
              className="text-[11px] text-slate-300 hover:text-indigo-200"
            >
              ← Kthehu te paneli
            </Link>
          </div>
        </header>

        {items.length === 0 ? (
          <section className="rounded-2xl border border-white/12 bg-slate-950/50 p-6 text-center">
            <p className="text-sm text-slate-400">
              Nuk ka ende aktivitete. Përdor Shënimet, Ndihmën për Detyrat, Kuizin ose Skanimin që historia të mbushet.
            </p>
            <Link
              href="/dashboard"
              className="mt-3 inline-block text-xs font-medium text-violet-300 hover:text-violet-200"
            >
              Shko te paneli →
            </Link>
          </section>
        ) : (
          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item.id}>
                <div
                  className="rounded-2xl border border-white/12 bg-slate-950/50 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId(expandedId === item.id ? null : item.id)
                    }
                    className="flex w-full items-start gap-3 p-4 text-left hover:bg-slate-900/50 transition"
                  >
                    <HistoryIcon type={item.type} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-violet-200">
                          {TYPE_LABELS[item.type]}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {new Date(item.timestamp).toLocaleString("sq-AL")}
                        </span>
                        {(item.level || item.subject) && (
                          <span className="text-[11px] text-slate-500">
                            {[item.level, item.subject].filter(Boolean).join(" · ")}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-sm text-slate-200">
                        {item.inputShort || item.resultShort || "(pa parashikim)"}
                      </p>
                    </div>
                    <span
                      className={`flex-shrink-0 text-slate-500 transition ${expandedId === item.id ? "rotate-180" : ""}`}
                    >
                      ▼
                    </span>
                  </button>
                  {expandedId === item.id && item.resultFull && (
                    <div className="border-t border-white/10 bg-slate-900/60 p-4">
                      <p className="text-xs text-slate-400 mb-1">Rezultati</p>
                      <div className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-slate-950/80 p-3 text-sm text-slate-200">
                        {item.resultFull}
                      </div>
                    </div>
                  )}
                  {expandedId === item.id && !item.resultFull && item.resultShort && (
                    <div className="border-t border-white/10 bg-slate-900/60 p-4">
                      <p className="text-xs text-slate-400 mb-1">Parashikim</p>
                      <p className="text-sm text-slate-200">{item.resultShort}</p>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </StaggerSection>
    </main>
    </RequireAuth>
  );
}
