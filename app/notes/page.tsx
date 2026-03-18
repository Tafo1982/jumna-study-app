"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { StaggerSection } from "../components/StaggerSection";
import { VoiceInputButton } from "../components/VoiceInputButton";
import { useAuth } from "../context/AuthContext";
import { RequireAuth } from "../components/RequireAuth";
import { getUserId } from "../lib/firebase";
import { getUserData, saveUserData } from "../lib/firestore";
import { USER_DATA_SYNCED_EVENT } from "../lib/user-data-sync";
import { addHistoryItem } from "../lib/learning-history";
import { buildClientAiContext } from "../lib/ai-context";

const STORAGE_KEY = "studymate_notes";

type NotesAiMode = "summarize" | "keypoints" | "questions" | "simplify";

async function processNotes(
  notes: string,
  mode: NotesAiMode
): Promise<{ ok: boolean; result?: string; error?: string }> {
  const { apiKey, level, subject, memoryContext } = buildClientAiContext();
  const res = await fetch("/api/notes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      notes,
      mode,
      apiKey,
      level,
      subject,
      memoryContext
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      error:
        (data?.error as string) ?? "Ndodhi një gabim gjatë analizës së shënimeve."
    };
  }
  const result = typeof data?.result === "string" ? data.result : "";
  return { ok: true, result: result || "Nuk u gjend përgjigje." };
}

export default function NotesPage() {
  const { user } = useAuth();
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<null | "saved">(null);
  const [notesLoading, setNotesLoading] = useState(true);
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState<NotesAiMode | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const userId = getUserId(user ?? null);

  const loadNotes = useCallback(async () => {
    if (typeof window === "undefined") return;
    try {
      if (userId) {
        const data = await getUserData("notes", userId);
        const content = data?.content;
        if (typeof content === "string" && content.length > 0) {
          setValue(content);
          try {
            window.localStorage.setItem(STORAGE_KEY, content);
          } catch {
            // ignore
          }
          setNotesLoading(false);
          return;
        }
      }
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored != null) setValue(stored);
    } catch {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored != null) setValue(stored);
    } finally {
      setNotesLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  useEffect(() => {
    const onSynced = () => {
      if (!userId) {
        try {
          const stored = window.localStorage.getItem(STORAGE_KEY);
          if (stored != null) setValue(stored);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener(USER_DATA_SYNCED_EVENT, onSynced);
    return () => window.removeEventListener(USER_DATA_SYNCED_EVENT, onSynced);
  }, [userId]);

  const handleVoiceTranscribed = useCallback((text: string) => {
    setValue((prev) => (prev ? `${prev}\n\n${text}` : text));
  }, []);

  const handleSave = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
      setStatus("saved");
      setTimeout(() => setStatus(null), 1500);
      if (userId) {
        saveUserData("notes", userId, { content: value }).catch(() => {});
      }
    } catch {
      // ignore
    }
  };

  const handleAiAction = async (mode: NotesAiMode) => {
    const text = value.trim();
    if (!text) {
      setAiError("Ju lutem shkruani ose ruani shënime fillimisht.");
      return;
    }
    setAiError(null);
    setAiResult(null);
    setAiLoading(mode);
    try {
      const response = await processNotes(text, mode);
      if (response.ok && response.result) {
        setAiResult(response.result);
        const { level, subject } = buildClientAiContext();
        addHistoryItem(user ?? null, {
          type: "notes",
          inputShort: text.slice(0, 300),
          resultFull: response.result,
          subject,
          level: level ?? undefined
        }).catch(() => {});
      } else {
        setAiError(
          response.error ?? "Ndodhi një gabim gjatë analizës së shënimeve."
        );
      }
    } catch {
      setAiError("Ndodhi një gabim gjatë analizës së shënimeve.");
    } finally {
      setAiLoading(null);
    }
  };

  return (
    <RequireAuth>
      <main className="page-shell min-h-screen bg-[radial-gradient(circle_at_top,_#4c1d95,_#020617_55%)] text-slate-50 flex justify-center px-4 py-8">
      <StaggerSection index={0} className="w-full max-w-3xl space-y-4 rounded-[28px] border border-white/10 bg-white/5 p-5 shadow-[0_24px_80px_rgba(15,23,42,0.9)] backdrop-blur-2xl">
        <header className="flex items-baseline justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-indigo-300">
              Shënimet e mia
            </p>
            <h1 className="mt-1 text-xl font-semibold text-slate-50">
              Shkruaj dhe ruaj shënimet
            </h1>
            <p className="text-xs text-violet-100/80">
              Shënimet ruhen në këtë pajisje. Përdor ndihmësin AI për përmbledhje, pika kryesore, pyetje dhe shpjegim më të thjeshtë.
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
          {notesLoading && (
            <p className="text-[11px] text-violet-200/80">Duke ngarkuar shënimet…</p>
          )}
          <div className="flex items-start gap-2">
            <textarea
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Shkruaj këtu: përmbledhje, formula, ide nga ora e sotme..."
              className="ios-input min-h-[180px] flex-1 resize-y rounded-xl border border-violet-500/40 bg-slate-950/70 p-3 text-sm text-slate-50 outline-none focus:border-violet-300 focus:ring-1 focus:ring-violet-400/70"
              disabled={notesLoading}
            />
            <VoiceInputButton
              onTranscribed={handleVoiceTranscribed}
              disabled={notesLoading}
              className="btn-glass flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-violet-500/50 bg-slate-900/80 text-lg text-violet-100 hover:bg-violet-500/20 disabled:opacity-50"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={notesLoading}
              className="btn-glass inline-flex items-center justify-center rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-sky-500 px-4 py-1.5 text-xs font-medium text-white shadow-[0_10px_30px_rgba(129,140,248,0.6)] hover:brightness-110 disabled:opacity-50"
            >
              Ruaj shënimet
            </button>
            {status === "saved" && (
              <span className="text-[11px] text-emerald-300">
                {userId ? "Shënimet u ruajtën." : "Shënimet u ruajtën në këtë pajisje."}
              </span>
            )}
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-white/12 bg-slate-950/50 p-4">
          <h2 className="text-sm font-semibold text-slate-100">
            Ndihmës AI për shënimet
          </h2>
          <p className="text-[11px] text-violet-100/80">
            Zgjidh një veprim; AI do të analizojë tekstin e shënimeve të sipërme.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleAiAction("summarize")}
              disabled={!value.trim() || !!aiLoading}
              className="btn-glass rounded-full border border-violet-500/50 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-violet-100 hover:bg-violet-500/20 disabled:opacity-50"
            >
              {aiLoading === "summarize" ? "Po analizoj shënimet…" : "Përmbledh"}
            </button>
            <button
              type="button"
              onClick={() => handleAiAction("keypoints")}
              disabled={!value.trim() || !!aiLoading}
              className="btn-glass rounded-full border border-violet-500/50 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-violet-100 hover:bg-violet-500/20 disabled:opacity-50"
            >
              {aiLoading === "keypoints" ? "Po analizoj shënimet…" : "Nxirr pikat kryesore"}
            </button>
            <button
              type="button"
              onClick={() => handleAiAction("questions")}
              disabled={!value.trim() || !!aiLoading}
              className="btn-glass rounded-full border border-violet-500/50 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-violet-100 hover:bg-violet-500/20 disabled:opacity-50"
            >
              {aiLoading === "questions" ? "Po analizoj shënimet…" : "Krijo pyetje"}
            </button>
            <button
              type="button"
              onClick={() => handleAiAction("simplify")}
              disabled={!value.trim() || !!aiLoading}
              className="btn-glass rounded-full border border-violet-500/50 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-violet-100 hover:bg-violet-500/20 disabled:opacity-50"
            >
              {aiLoading === "simplify" ? "Po analizoj shënimet…" : "Ma shpjego më thjesht"}
            </button>
          </div>
          {aiError && <p className="text-xs text-red-300">{aiError}</p>}
          {aiResult && (
            <div className="mt-3 rounded-2xl border border-violet-500/30 bg-slate-900/60 p-4 text-sm whitespace-pre-wrap text-slate-100 shadow-[0_10px_30px_rgba(15,23,42,0.5)]">
              {aiResult}
            </div>
          )}
        </section>
      </StaggerSection>
    </main>
    </RequireAuth>
  );
}
