"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { StaggerSection } from "../components/StaggerSection";
import { useAuth } from "../context/AuthContext";
import { RequireAuth } from "../components/RequireAuth";
import { getQuizPrefill } from "../lib/scan-handoff";
import { STORAGE_KEY_STUDENT_LEVEL } from "../lib/student-level";
import { STORAGE_KEY_SUBJECT } from "../lib/subject";
import { appendQuizHistoryToFirestore } from "../lib/user-data-sync";
import { addHistoryItem } from "../lib/learning-history";
import { buildClientAiContext } from "../lib/ai-context";

export type QuizQuestion = {
  id: number;
  text: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

async function createQuiz(
  topic: string
): Promise<{ ok: boolean; questions?: QuizQuestion[]; error?: string }> {
  const { apiKey, level, subject, memoryContext } = buildClientAiContext();
  const res = await fetch("/api/quiz", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic, apiKey, level, subject, memoryContext })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      error: (data?.error as string) ?? "Ndodhi një gabim gjatë krijimit të kuizit."
    };
  }
  const list = (data?.questions as { text: string; options: string[]; correctIndex: number; explanation: string }[]) ?? [];
  const questions: QuizQuestion[] = list.map((q, i) => ({
    id: i + 1,
    text: q.text,
    options: Array.isArray(q.options) ? q.options : [],
    correctIndex: Number(q.correctIndex) || 0,
    explanation: q.explanation ?? ""
  }));
  return { ok: true, questions };
}

export default function QuizPage() {
  const { user } = useAuth();
  const [topic, setTopic] = useState("");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const prefill = getQuizPrefill();
    if (prefill) setTopic(prefill);
  }, []);

  const handleCreateQuiz = async () => {
    const t = topic.trim();
    if (!t) {
      setError("Ju lutem shkruani një temë.");
      return;
    }
    setError(null);
    setQuestions([]);
    setRevealed(false);
    setLoading(true);
    try {
      const result = await createQuiz(t);
      if (result.ok && result.questions?.length) {
        setQuestions(result.questions);
        appendQuizHistoryToFirestore(user ?? null, {
          topic: t,
          questionCount: result.questions.length,
          createdAt: Date.now()
        }).catch(() => {});
        const level = typeof window !== "undefined" ? window.localStorage.getItem("studymate_student_level") ?? undefined : undefined;
        const subject = typeof window !== "undefined" ? window.localStorage.getItem("studymate_subject") ?? undefined : undefined;
        addHistoryItem(user ?? null, {
          type: "quiz",
          inputShort: t.slice(0, 300),
          resultShort: `${result.questions.length} pyetje`,
          resultFull: result.questions.map((q) => q.text).join("\n"),
          subject,
          level: level ?? undefined
        }).catch(() => {});
      } else {
        setError(result.error ?? "Ndodhi një gabim gjatë krijimit të kuizit.");
      }
    } catch {
      setError("Ndodhi një gabim gjatë krijimit të kuizit.");
    } finally {
      setLoading(false);
    }
  };

  const labels = ["A", "B", "C", "D"];

  return (
    <RequireAuth>
      <main className="page-shell min-h-screen bg-[radial-gradient(circle_at_top,_#4c1d95,_#020617_55%)] text-slate-50 flex justify-center px-4 py-8">
      <StaggerSection index={0} className="w-full max-w-3xl space-y-4 rounded-[28px] border border-white/10 bg-white/5 p-5 shadow-[0_24px_80px_rgba(15,23,42,0.9)] backdrop-blur-2xl">
        <header className="flex items-baseline justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-indigo-300">
              Kuiz
            </p>
            <h1 className="mt-1 text-xl font-semibold text-slate-50">
              Krijo një kuiz me AI
            </h1>
            <p className="text-xs text-violet-100/80">
              Vendos temën ose përdor përmbajtjen nga Skano Librin; AI krijon pyetje me alternativa.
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
            Tema ose përmbajtja e kuizit:
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Shembull: 'Algjebra', 'Biologjia - qelizat', ose ngarko nga Skano Librin..."
              className="ios-input mt-1 w-full rounded-full border border-violet-500/40 bg-slate-950/70 px-3 py-2 text-sm text-slate-50 outline-none focus:border-violet-300 focus:ring-1 focus:ring-violet-400/70"
            />
          </label>
          <button
            type="button"
            onClick={handleCreateQuiz}
            disabled={loading}
            className="btn-glass inline-flex items-center justify-center rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-sky-500 px-4 py-1.5 text-xs font-medium text-white shadow-[0_10px_30px_rgba(129,140,248,0.6)] hover:brightness-110 disabled:opacity-60"
          >
            {loading ? "Po krijoj kuizin…" : "Krijo kuiz me AI"}
          </button>
          {error && <p className="text-xs text-red-300">{error}</p>}

          {questions.length > 0 && (
            <div className="mt-4 space-y-4">
              {!revealed && (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="btn-glass rounded-full border border-emerald-500/50 bg-emerald-950/30 px-4 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20"
                >
                  Shfaq përgjigjet
                </button>
              )}
              {questions.map((q) => (
                <article
                  key={q.id}
                  className="rounded-2xl border border-white/12 bg-slate-900/60 p-4 shadow-[0_10px_30px_rgba(15,23,42,0.5)]"
                >
                  <p className="mb-3 text-sm font-medium text-slate-100">
                    {q.id}. {q.text}
                  </p>
                  <ul className="space-y-2">
                    {q.options.map((opt, idx) => (
                      <li key={idx}>
                        <span
                          className={`inline-flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
                            revealed && idx === q.correctIndex
                              ? "border-emerald-500/60 bg-emerald-950/40 text-emerald-100"
                              : "border-violet-500/40 bg-slate-950/70 text-slate-200"
                          }`}
                        >
                          <span className="font-medium text-violet-300">
                            {labels[idx] ?? idx + 1}.
                          </span>
                          {opt}
                          {revealed && idx === q.correctIndex && (
                            <span className="ml-auto text-[10px] text-emerald-300">
                              ✓ E saktë
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {revealed && q.explanation && (
                    <div className="mt-3 rounded-xl border border-violet-500/20 bg-slate-950/70 p-3 text-[11px] text-slate-200">
                      <span className="font-medium text-violet-300">
                        Shpjegim:{" "}
                      </span>
                      {q.explanation}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}

          {!questions.length && !loading && (
            <p className="text-xs text-violet-100/80">
              Vendos temën (ose përdor përmbajtjen nga Skano Librin) dhe kliko
              &quot;Krijo kuiz me AI&quot;. Pastaj kliko &quot;Shfaq përgjigjet&quot; për të parë përgjigjet e sakta dhe shpjegimet.
            </p>
          )}
        </section>
      </StaggerSection>
    </main>
    </RequireAuth>
  );
}
