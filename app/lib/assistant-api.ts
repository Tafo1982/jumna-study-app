"use client";

import type { User } from "../context/AuthContext";
import { addHistoryItem, buildMemoryContextForAI } from "./learning-history";

const STORAGE_KEY_PROMPT = "studymate_openai_base_prompt";
const STORAGE_KEY_SECTION_PREFIX = "studymate_prompt_";
const STORAGE_KEY_STUDENT_LEVEL = "studymate_student_level";
const STORAGE_KEY_SUBJECT = "studymate_subject";

export type AssistantMode =
  | "notes"
  | "homework"
  | "quiz"
  | "assistant"
  | "support";

export type AssistantPayload = {
  message: string;
  mode?: AssistantMode;
  basePrompt?: string;
  sectionPrompt?: string;
  level?: string;
  subject?: string;
  user?: User | null;
};

export async function callAssistant(
  payload: AssistantPayload
): Promise<{ ok: boolean; reply?: string; error?: string }> {
  const basePrompt =
    typeof window !== "undefined"
      ? window.localStorage.getItem(STORAGE_KEY_PROMPT) || ""
      : "";
  const sectionPrompt =
    payload.sectionPrompt ??
    (typeof window !== "undefined" && payload.mode
      ? window.localStorage.getItem(STORAGE_KEY_SECTION_PREFIX + payload.mode) ||
        ""
      : "");

  const level =
    typeof window !== "undefined"
      ? window.localStorage.getItem(STORAGE_KEY_STUDENT_LEVEL) || undefined
      : undefined;
  const subject =
    typeof window !== "undefined"
      ? window.localStorage.getItem(STORAGE_KEY_SUBJECT) || undefined
      : undefined;

  const memoryContext = typeof window !== "undefined" ? buildMemoryContextForAI(3) : "";
  const res = await fetch("/api/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: payload.message,
      mode: payload.mode ?? "assistant",
      basePrompt: payload.basePrompt ?? (basePrompt || undefined),
      sectionPrompt: sectionPrompt || undefined,
      level: payload.level ?? level,
      subject: payload.subject ?? subject,
      memoryContext
    })
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      error:
        (data?.error as string) || "Ndodhi një gabim gjatë përgjigjes."
    };
  }
  const reply = typeof data?.reply === "string" ? data.reply : "Nuk u gjend përgjigje.";
  const user = payload.user ?? null;
  addHistoryItem(user, {
    type: "assistant",
    inputShort: payload.message.slice(0, 150),
    resultShort: reply.slice(0, 200)
  }).catch(() => {});
  return {
    ok: true,
    reply
  };
}

export function getSectionPromptKey(mode: AssistantMode): string {
  return STORAGE_KEY_SECTION_PREFIX + mode;
}
