"use client";

import React, { useCallback, useState } from "react";
import Link from "next/link";
import { StaggerSection } from "../components/StaggerSection";
import { VoiceInputButton } from "../components/VoiceInputButton";
import { useAuth } from "../context/AuthContext";
import { RequireAuth } from "../components/RequireAuth";
import { callAssistant } from "../lib/assistant-api";

type ChatMessage = {
  id: number;
  from: "user" | "assistant";
  text: string;
};

export default function AssistantPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      from: "assistant",
      text: "Përshëndetje 👋 Jam Asistenti i StudyMate AI. Më shkruaj një pyetje rreth mësimeve dhe unë do të përgjigjem."
    }
  ]);
  const [input, setInput] = useState("");
  const [nextId, setNextId] = useState(2);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = useCallback(
    async (content: string) => {
      const text = content.trim();
      if (!text) {
        setError("Ju lutem shkruani një mesazh.");
        return;
      }
      setError(null);

      const userMessage: ChatMessage = {
        id: nextId,
        from: "user",
        text
      };
      setMessages((prev) => [...prev, userMessage]);
      setNextId((id) => id + 1);
      setInput("");
      setLoading(true);

      try {
        const result = await callAssistant({
          message: text,
          mode: "assistant",
          user
        });
        const replyText = result.ok
          ? (result.reply ?? "Nuk u gjend përgjigje.")
          : (result.error ?? "Ndodhi një gabim gjatë përgjigjes.");

        const assistantMessage: ChatMessage = {
          id: nextId + 1,
          from: "assistant",
          text: replyText
        };
        setMessages((prev) => [...prev, assistantMessage]);
        setNextId((id) => id + 2);

        if (!result.ok) {
          setError(replyText);
        }
      } catch {
        setError("Ndodhi një gabim gjatë përgjigjes.");
        setMessages((prev) => [
          ...prev,
          {
            id: nextId + 1,
            from: "assistant",
            text: "Ndodhi një gabim gjatë përgjigjes."
          }
        ]);
        setNextId((id) => id + 2);
      } finally {
        setLoading(false);
      }
    },
    [nextId, user]
  );

  const handleSend = () => {
    sendMessage(input);
  };

  const handleVoiceTranscribed = useCallback(
    (text: string) => {
      setInput(text);
      sendMessage(text);
    },
    [sendMessage]
  );

  const handleKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <RequireAuth>
      <main className="page-shell min-h-screen bg-[radial-gradient(circle_at_top,_#4c1d95,_#020617_55%)] text-slate-50 flex justify-center px-4 py-8">
      <StaggerSection index={0} className="flex w-full max-w-3xl flex-col gap-4 rounded-[28px] border border-white/10 bg-white/5 p-5 shadow-[0_24px_80px_rgba(15,23,42,0.9)] backdrop-blur-2xl">
        <header className="flex items-baseline justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-indigo-300">
              Asistenti AI
            </p>
            <h1 className="mt-1 text-xl font-semibold text-slate-50">
              Bisedo me tutorin tënd virtual
            </h1>
            <p className="text-xs text-violet-100/80">
              Përgjigjet gjenerohen me OpenAI. Prompti bazë nga Cilësimet përdoret nëse e ke ruajtur.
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

        <section className="flex min-h-[380px] flex-1 flex-col rounded-2xl border border-white/12 bg-slate-950/60 p-3">
          <div className="flex-1 space-y-2 overflow-y-auto pr-1 text-sm">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${
                  m.from === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-3 py-2 ${
                    m.from === "user"
                      ? "bg-gradient-to-r from-violet-500 via-fuchsia-500 to-sky-500 text-white shadow-[0_10px_30px_rgba(129,140,248,0.6)]"
                      : "bg-slate-900/80 text-slate-100 border border-violet-500/30"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="max-w-[80%] rounded-2xl border border-violet-500/30 bg-slate-900/80 px-3 py-2 text-xs text-violet-200/80">
                  Po mendoj...
                </div>
              </div>
            )}
          </div>

          {error && (
            <p className="mt-2 text-xs text-red-300">{error}</p>
          )}

          <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3">
            <VoiceInputButton
              onTranscribed={handleVoiceTranscribed}
              disabled={loading}
              className="btn-glass flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-violet-500/50 bg-slate-950/80 text-lg text-violet-100 hover:bg-violet-500/20 disabled:opacity-50"
            />
            <input
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setError(null);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Shkruaj pyetjen tënde këtu..."
              className="flex-1 rounded-full border border-violet-500/50 bg-slate-950/80 px-3 py-2 text-xs text-slate-50 outline-none focus:border-violet-300 focus:ring-1 focus:ring-violet-400/70"
              disabled={loading}
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className="btn-glass inline-flex items-center justify-center rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-sky-500 px-3 py-1.5 text-xs font-medium text-white shadow-[0_10px_30px_rgba(129,140,248,0.6)] hover:brightness-110 disabled:opacity-60 disabled:shadow-none"
            >
              {loading ? "Po mendoj..." : "Dërgo"}
            </button>
          </div>
        </section>
      </StaggerSection>
    </main>
    </RequireAuth>
  );
}
