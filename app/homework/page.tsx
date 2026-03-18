"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { StaggerSection } from "../components/StaggerSection";
import { VoiceInputButton } from "../components/VoiceInputButton";
import { useAuth } from "../context/AuthContext";
import { RequireAuth } from "../components/RequireAuth";
import { getHomeworkPrefill } from "../lib/scan-handoff";
import { STORAGE_KEY_STUDENT_LEVEL } from "../lib/student-level";
import { STORAGE_KEY_SUBJECT } from "../lib/subject";
import { addHistoryItem } from "../lib/learning-history";
import { buildClientAiContext } from "../lib/ai-context";

type HomeworkResult = {
  hint: string;
  steps: string;
  answer: string;
};

async function fetchHomeworkHelp(
  question: string
): Promise<{ ok: boolean; data?: HomeworkResult; error?: string }> {
  const { apiKey, level, subject, memoryContext } = buildClientAiContext();
  const res = await fetch("/api/homework", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, apiKey, level, subject, memoryContext })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      error:
        (data?.error as string) ?? "Ndodhi një gabim gjatë analizës."
    };
  }
  const hint = typeof data?.hint === "string" ? data.hint : "";
  const steps = typeof data?.steps === "string" ? data.steps : "";
  const answer = typeof data?.answer === "string" ? data.answer : "";
  return { ok: true, data: { hint, steps, answer } };
}

export default function HomeworkPage() {
  const { user } = useAuth();
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<HomeworkResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const prefill = getHomeworkPrefill();
    if (prefill) setQuestion(prefill);
  }, []);

  const analyzeQuestion = useCallback(
    async (questionText: string) => {
      const text = questionText.trim();
      if (!text) {
        setError("Ju lutem shkruani pyetjen ose detyrën.");
        return;
      }
      setError(null);
      setResult(null);
      setLoading(true);
      setQuestion(text);
      try {
        const response = await fetchHomeworkHelp(text);
        if (response.ok && response.data) {
          setResult(response.data);
          const level = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY_STUDENT_LEVEL) ?? undefined : undefined;
          const subject = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY_SUBJECT) ?? undefined : undefined;
          const fullResult = [response.data.hint, response.data.steps, response.data.answer].filter(Boolean).join("\n\n");
          addHistoryItem(user ?? null, {
            type: "homework",
            inputShort: text.slice(0, 300),
            resultFull: fullResult.slice(0, 8000),
            subject,
            level: level ?? undefined
          }).catch(() => {});
        } else {
          setError(
            response.error ?? "Ndodhi një gabim gjatë analizës."
          );
        }
      } catch {
        setError("Ndodhi një gabim gjatë analizës.");
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  const handleAnalyze = () => {
    analyzeQuestion(question);
  };

  const handleVoiceTranscribed = useCallback(
    (text: string) => {
      setQuestion(text);
      analyzeQuestion(text);
    },
    [analyzeQuestion]
  );

  return (
    <RequireAuth>
      <main className="page-shell min-h-screen bg-[radial-gradient(circle_at_top,_#4c1d95,_#020617_55%)] text-slate-50 flex justify-center px-4 py-8">
      <StaggerSection index={0} className="w-full max-w-3xl space-y-4 rounded-[28px] border border-white/10 bg-white/5 p-5 shadow-[0_24px_80px_rgba(15,23,42,0.9)] backdrop-blur-2xl">
        <header className="flex items-baseline justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-indigo-300">
              Ndihmë për detyrat
            </p>
            <h1 className="mt-1 text-xl font-semibold text-slate-50">
              Shkruaj një pyetje ose detyrë
            </h1>
            <p className="text-xs text-violet-100/80">
              Vendos pyetjen ose përdor përmbajtjen nga Skano Librin; AI të jep një hint, shpjegim hap pas hapi dhe (kur është e përshtatshme) përgjigjen.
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
          <div className="flex items-start gap-2">
            <label className="flex-1 text-xs text-slate-300">
              Pyetja / detyra:
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Shembull: 'Shpjego ligjin e dytë të Njutonit' ose ngarko nga Skano Librin..."
                className="ios-input mt-1 min-h-[120px] w-full resize-y rounded-xl border border-violet-500/40 bg-slate-950/70 p-3 text-sm text-slate-50 outline-none focus:border-violet-300 focus:ring-1 focus:ring-violet-400/70"
              />
            </label>
            <VoiceInputButton
              onTranscribed={handleVoiceTranscribed}
              disabled={loading}
              className="btn-glass mt-6 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-violet-500/50 bg-slate-900/80 text-lg text-violet-100 hover:bg-violet-500/20 disabled:opacity-50"
            />
          </div>
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={!question.trim() || loading}
            className="btn-glass inline-flex items-center justify-center rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-sky-500 px-4 py-1.5 text-xs font-medium text-white shadow-[0_10px_30px_rgba(129,140,248,0.6)] hover:brightness-110 disabled:opacity-60"
          >
            {loading ? "Po analizoj detyrën…" : "Analizo dhe ndihmo hap pas hapi"}
          </button>

          {error && <p className="text-xs text-red-300">{error}</p>}

          {result && (
            <div className="mt-4 space-y-4">
              {result.hint && (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-4">
                  <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-amber-200/90">
                    Hint
                  </h3>
                  <p className="text-sm whitespace-pre-wrap text-slate-100">
                    {result.hint}
                  </p>
                </div>
              )}
              {result.steps && (
                <div className="rounded-2xl border border-white/12 bg-slate-900/60 p-4 shadow-[0_10px_30px_rgba(15,23,42,0.5)]">
                  <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-violet-200/90">
                    Shpjegim hap pas hapi
                  </h3>
                  <p className="text-sm whitespace-pre-wrap text-slate-100">
                    {result.steps}
                  </p>
                </div>
              )}
              {result.answer && (
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-4">
                  <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-200/90">
                    Përgjigjja
                  </h3>
                  <p className="text-sm whitespace-pre-wrap text-slate-100">
                    {result.answer}
                  </p>
                </div>
              )}
            </div>
          )}

          {!result && !loading && !error && (
            <p className="mt-3 text-xs text-violet-100/80">
              Këtu do të shfaqen hint-i, shpjegimi hap pas hapi dhe (nëse është e përshtatshme) përgjigjja.
            </p>
          )}
        </section>
      </StaggerSection>
    </main>
    </RequireAuth>
  );
}
