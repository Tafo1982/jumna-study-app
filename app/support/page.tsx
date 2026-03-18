"use client";

import React, { useState } from "react";
import Link from "next/link";
import { StaggerSection } from "../components/StaggerSection";
import { useAuth } from "../context/AuthContext";
import { RequireAuth } from "../components/RequireAuth";
import { callAssistant } from "../lib/assistant-api";

export default function SupportPage() {
  const { user } = useAuth();
  const [input, setInput] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSend = async () => {
    const text = input.trim();
    if (!text) {
      setError("Ju lutem shkruani diçka.");
      return;
    }
    setError(null);
    setReply(null);
    setLoading(true);
    try {
      const result = await callAssistant({
        message: text,
        mode: "support",
        user
      });
      if (result.ok && result.reply) {
        setReply(result.reply);
      } else {
        setError(result.error ?? "Ndodhi një gabim.");
      }
    } catch {
      setError("Ndodhi një gabim.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <RequireAuth>
      <main className="page-shell min-h-screen bg-[radial-gradient(circle_at_top,_#4c1d95,_#020617_55%)] text-slate-50 flex justify-center px-4 py-8">
      <StaggerSection index={0} className="w-full max-w-3xl space-y-4 rounded-[28px] border border-white/10 bg-white/5 p-5 shadow-[0_24px_80px_rgba(15,23,42,0.9)] backdrop-blur-2xl">
        <header className="flex items-baseline justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-indigo-300">
              Këshilla &amp; Mbështetje
            </p>
            <h1 className="mt-1 text-xl font-semibold text-slate-50">
              Një hapësirë e qetë për ty
            </h1>
            <p className="text-xs text-violet-100/80">
              Këshilla të lehta për stresin e studimit, pushim dhe mbështetje emocionale.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard"
              className="text-[11px] text-slate-300 hover:text-indigo-200"
            >
              ← Kthehu te paneli
            </Link>
            <span className="text-slate-600">|</span>
            <Link
              href="/"
              className="text-[11px] text-slate-300 hover:text-indigo-200"
            >
              Faqja kryesore
            </Link>
          </div>
        </header>

        <section className="space-y-3 rounded-2xl border border-white/12 bg-slate-950/50 p-4">
          <label className="text-xs text-slate-300">
            Shkruaj çfarë ndjeni ose çfarë këshille dëshironi (pushim, stres, motivim, zakone studimi…):
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Shembull: 'Nuk di si të filloj për provimin', 'Më lodh shumë studimi', 'Dua këshilla për pushim'..."
              className="mt-1 min-h-[100px] w-full resize-y rounded-xl border border-violet-500/40 bg-slate-950/70 p-3 text-sm text-slate-50 outline-none focus:border-violet-300 focus:ring-1 focus:ring-violet-400/70"
            />
          </label>
          <button
            type="button"
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="btn-glass inline-flex items-center justify-center rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-sky-500 px-4 py-1.5 text-xs font-medium text-white shadow-[0_10px_30px_rgba(129,140,248,0.6)] hover:brightness-110 disabled:opacity-60"
          >
            {loading ? "Po mendoj…" : "Dërgo"}
          </button>
          {error && <p className="text-xs text-red-300">{error}</p>}
          {reply && (
            <div className="mt-3 rounded-xl border border-violet-500/30 bg-slate-900/70 p-3 text-sm whitespace-pre-wrap text-slate-100">
              {reply}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-amber-500/20 bg-amber-950/20 p-4">
          <p className="text-[11px] text-amber-200/90">
            <strong>Shënim:</strong> Kjo faqe ofron vetëm mbështetje të përgjithshme dhe këshilla për studim. Nuk zëvendëson këshillën e një profesionisti të shëndetit mendor (psikolog, psikiatër) apo mjeku. Nëse ndjeni nevojë për ndihmë profesionale, ju lutemi kthehuni te një specialist.
          </p>
        </section>
      </StaggerSection>
    </main>
    </RequireAuth>
  );
}
