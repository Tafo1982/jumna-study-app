"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { StaggerSection } from "../components/StaggerSection";
import { RequireAuth } from "../components/RequireAuth";
import {
  saveScanResultToNotes,
  sendScanResultToQuiz,
  sendScanResultToHomework,
  pushScanHistory,
  getScanHistory,
  STORAGE_KEY_NOTES,
  type ScanHistoryItem
} from "../lib/scan-handoff";
import { STORAGE_KEY_STUDENT_LEVEL } from "../lib/student-level";
import { STORAGE_KEY_SUBJECT } from "../lib/subject";
import { useAuth } from "../context/AuthContext";
import { getUserId } from "../lib/firebase";
import { saveUserData } from "../lib/firestore";
import { saveScanHistoryToFirestore, saveNotesToFirestore } from "../lib/user-data-sync";
import { addHistoryItem } from "../lib/learning-history";
import { buildClientAiContext } from "../lib/ai-context";

type ScanAction = "explain" | "summarize" | "keypoints" | "quiz";

type ScanState = {
  previewUrl: string | null;
  dataUrl: string | null;
};

export default function ScanPage() {
  const { user } = useAuth();
  const [scan, setScan] = useState<ScanState>({ previewUrl: null, dataUrl: null });
  const [loadingAction, setLoadingAction] = useState<ScanAction | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [handoffStatus, setHandoffStatus] = useState<string | null>(null);
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);

  useEffect(() => {
    setHistory(getScanHistory());
  }, [result]);

  const handleFileChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Ju lutem zgjidh një foto ose skanim.");
      return;
    }
    setError(null);
    setResult(null);

    const previewUrl = URL.createObjectURL(file);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : null;
      setScan({ previewUrl, dataUrl });
    };
    reader.readAsDataURL(file);
  };

  const handleAction = async (action: ScanAction) => {
    if (!scan.dataUrl) {
      setError("Ju lutem ngarkoni ose skanoni një faqe fillimisht.");
      return;
    }
    setLoadingAction(action);
    setError(null);
    setResult(null);
    try {
      const { level, subject, memoryContext } = buildClientAiContext();
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageData: scan.dataUrl,
          action,
          level,
          subject,
          memoryContext
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          (data?.error as string) ??
            "Ndodhi një gabim gjatë analizës së faqes. Provo përsëri."
        );
      } else {
        const reply =
          (data?.reply as string) ??
          "Nuk u gjend tekst i lexueshëm. Provo me një foto më të qartë.";
        setResult(reply);
        pushScanHistory(reply);
        saveScanHistoryToFirestore(user ?? null, getScanHistory()).catch(() => {});
        const level = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY_STUDENT_LEVEL) ?? undefined : undefined;
        const subject = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY_SUBJECT) ?? undefined : undefined;
        addHistoryItem(user ?? null, {
          type: "scan",
          inputShort: action,
          resultFull: reply,
          subject,
          level: level ?? undefined
        }).catch(() => {});
      }
    } catch {
      setError("Ndodhi një gabim gjatë analizës së faqes.");
    } finally {
      setLoadingAction(null);
    }
  };

  const hasImage = !!scan.previewUrl;

  return (
    <main className="page-shell min-h-screen bg-[radial-gradient(circle_at_top,_#4c1d95,_#020617_55%)] text-slate-50 flex justify-center px-4 py-8">
      <StaggerSection
        index={0}
        className="w-full max-w-3xl space-y-4 rounded-[28px] border border-white/10 bg-white/5 p-5 shadow-[0_24px_80px_rgba(15,23,42,0.9)] backdrop-blur-2xl"
      >
        <header className="flex items-baseline justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-indigo-300">
              Skano Librin
            </p>
            <h1 className="mt-1 text-xl font-semibold text-slate-50">
              Skanim i thjeshtë për mësim
            </h1>
            <p className="text-xs text-violet-100/80">
              Ngarko ose fotografo një faqe nga libri, fletoreja apo fletë detyre.
              StudyMate do të lexojë tekstin dhe ta shpjegojë për ty.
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

        <section className="grid gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.5fr)]">
          {/* Document scan preview + upload */}
          <div className="space-y-3 rounded-2xl border border-white/12 bg-slate-950/60 p-4">
            <h2 className="text-sm font-semibold text-slate-100">
              Faqja e skanuar
            </h2>
            <label className="block cursor-pointer text-[11px] text-slate-300">
              <span className="mb-1 inline-block">
                Zgjidh foto ose bëj një skanim nga kamera:
              </span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="btn-glass mt-1 inline-flex items-center justify-center rounded-full border border-violet-500/50 bg-slate-950/80 px-4 py-1.5 text-[11px] font-medium text-violet-100 hover:bg-violet-500/20">
                Zgjidh / skano faqe
              </div>
            </label>

            <div className="mt-2 rounded-2xl border border-slate-700/80 bg-gradient-to-br from-slate-900 to-slate-950/90 p-3 shadow-[0_18px_45px_rgba(15,23,42,0.9)]">
              <div className="relative mx-auto flex aspect-[3/4] max-h-[320px] w-full items-center justify-center overflow-hidden rounded-[18px] border border-slate-600/80 bg-slate-900/90">
                {hasImage ? (
                  <>
                    <div className="pointer-events-none absolute inset-3 rounded-[14px] border border-white/12 shadow-[0_0_40px_rgba(15,23,42,0.9)]" />
                    <img
                      src={scan.previewUrl ?? undefined}
                      alt="Dokumenti i skanuar"
                      className="h-full w-full object-contain"
                    />
                  </>
                ) : (
                  <p className="max-w-[80%] text-center text-[11px] text-slate-400">
                    Nuk ke zgjedhur ende një faqe. Ngarko ose fotografo një faqe
                    libri, fletoreje apo detyre për ta skanuar.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* AI actions + result */}
          <div className="space-y-3 rounded-2xl border border-white/12 bg-slate-950/60 p-4">
            <h2 className="text-sm font-semibold text-slate-100">
              Ndihmë nga StudyMate AI
            </h2>
            <p className="text-[11px] text-violet-100/80">
              Pasi të ngarkosh faqen, zgjidh çfarë dëshiron: shpjegim, përmbledhje,
              pikat kryesore apo pyetje për përsëritje.
            </p>
            <div className="flex flex-wrap gap-2">
              <ScanButton
                label="Ma shpjego"
                action="explain"
                loading={loadingAction === "explain"}
                disabled={!hasImage || !!loadingAction}
                onClick={() => handleAction("explain")}
              />
              <ScanButton
                label="Ma përmbledh"
                action="summarize"
                loading={loadingAction === "summarize"}
                disabled={!hasImage || !!loadingAction}
                onClick={() => handleAction("summarize")}
              />
              <ScanButton
                label="Nxirr pikat kryesore"
                action="keypoints"
                loading={loadingAction === "keypoints"}
                disabled={!hasImage || !!loadingAction}
                onClick={() => handleAction("keypoints")}
              />
              <ScanButton
                label="Krijo pyetje"
                action="quiz"
                loading={loadingAction === "quiz"}
                disabled={!hasImage || !!loadingAction}
                onClick={() => handleAction("quiz")}
              />
            </div>
            {error && (
              <p className="text-xs text-red-300">
                {error}
              </p>
            )}
            <div className="mt-2 rounded-xl border border-white/12 bg-slate-950/80 p-3 text-sm whitespace-pre-wrap text-slate-100">
              {loadingAction && (
                <span className="text-[11px] text-violet-200">
                  Po lexoj faqen dhe po mendoj…
                </span>
              )}
              {!loadingAction && !result && !error && (
                <span className="text-[11px] text-slate-400">
                  Rezultati i AI do të shfaqet këtu pasi të zgjedhësh një veprim.
                </span>
              )}
              {!loadingAction && result && <span>{result}</span>}
            </div>

            {!loadingAction && result && (
              <div className="mt-3 flex flex-wrap gap-2 border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    saveScanResultToNotes(result);
                    const notes = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY_NOTES) || "" : "";
                    saveNotesToFirestore(user ?? null, notes).catch(() => {});
                    const uid = getUserId(user ?? null);
                    if (uid) {
                      saveUserData("notes", uid, { content: notes }).catch(() => {});
                    }
                    setHandoffStatus("U ruajt te Shënimet.");
                    setTimeout(() => setHandoffStatus(null), 2500);
                  }}
                  className="btn-glass rounded-full border border-violet-500/50 bg-slate-900/80 px-3 py-1.5 text-[11px] font-medium text-violet-100 hover:bg-violet-500/20"
                >
                  Ruaje te Shënimet
                </button>
                <Link
                  href="/quiz"
                  onClick={() => sendScanResultToQuiz(result)}
                  className="btn-glass inline-flex items-center rounded-full border border-violet-500/50 bg-slate-900/80 px-3 py-1.5 text-[11px] font-medium text-violet-100 hover:bg-violet-500/20"
                >
                  Dërgo te Kuiz
                </Link>
                <Link
                  href="/homework"
                  onClick={() => sendScanResultToHomework(result)}
                  className="btn-glass inline-flex items-center rounded-full border border-violet-500/50 bg-slate-900/80 px-3 py-1.5 text-[11px] font-medium text-violet-100 hover:bg-violet-500/20"
                >
                  Dërgo te Ndihmë për Detyrat
                </Link>
              </div>
            )}
            {handoffStatus && (
              <p className="mt-2 text-[11px] text-emerald-300">{handoffStatus}</p>
            )}
          </div>
        </section>

        {history.length > 0 && (
          <section className="space-y-2 rounded-2xl border border-white/12 bg-slate-950/50 p-4">
            <h2 className="text-sm font-semibold text-slate-100">
              Skanimet e fundit
            </h2>
            <p className="text-[11px] text-violet-100/80">
              Kliko mbi një skanim për ta parë përsëri dhe ta përdorësh me Shënimet, Kuiz ose Detyrat.
            </p>
            <ul className="space-y-1">
              {history.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setResult(item.result);
                      setError(null);
                    }}
                    className="w-full rounded-xl border border-white/12 bg-slate-900/70 px-3 py-2 text-left text-[11px] text-slate-200 hover:bg-slate-800/80"
                  >
                    <span className="text-slate-400">
                      {new Date(item.timestamp).toLocaleString("sq-AL")}
                    </span>
                    <span className="ml-2 line-clamp-1">
                      {item.result.slice(0, 80)}
                      {item.result.length > 80 ? "…" : ""}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </StaggerSection>
    </main>
  );
}

type ScanButtonProps = {
  label: string;
  action: ScanAction;
  loading: boolean;
  disabled: boolean;
  onClick: () => void;
};

function ScanButton({
  label,
  loading,
  disabled,
  onClick
}: ScanButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="btn-glass rounded-full border border-violet-500/50 bg-slate-900/80 px-4 py-1.5 text-[11px] font-medium text-violet-100 hover:bg-violet-500/20 disabled:opacity-50"
    >
      {loading ? "Po mendoj…" : label}
    </button>
  );
}

