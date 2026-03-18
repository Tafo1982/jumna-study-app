"use client";

import type { User } from "../context/AuthContext";
import { getProfileFromLocalStorage } from "./profile";
import { saveLearningHistoryToFirestore } from "./user-data-sync";

export const STORAGE_KEY_LEARNING_HISTORY = "studymate_learning_history";
const MAX_HISTORY = 50;

export type HistoryType = "notes" | "homework" | "quiz" | "scan" | "assistant";

export type HistoryItem = {
  id: string;
  type: HistoryType;
  inputShort: string;
  resultShort?: string;
  resultFull?: string;
  timestamp: number;
  subject?: string;
  level?: string;
};

function generateId(): string {
  return `hist-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getHistory(): HistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_LEARNING_HISTORY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return [];
    return arr.slice(0, MAX_HISTORY);
  } catch {
    return [];
  }
}

export type AddHistoryItemInput = {
  type: HistoryType;
  inputShort: string;
  resultShort?: string;
  resultFull?: string;
  subject?: string;
  level?: string;
};

/**
 * Add one item to learning history (localStorage always; Firestore if logged in).
 * Call this AFTER a successful AI response.
 */
export async function addHistoryItem(
  user: User | null,
  input: AddHistoryItemInput
): Promise<void> {
  const item: HistoryItem = {
    id: generateId(),
    type: input.type,
    inputShort: input.inputShort.slice(0, 300),
    resultShort: input.resultShort?.slice(0, 200),
    resultFull: input.resultFull?.slice(0, 8000),
    timestamp: Date.now(),
    subject: input.subject,
    level: input.level
  };
  const list = getHistory();
  const next = [item, ...list].slice(0, MAX_HISTORY);
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY_LEARNING_HISTORY, JSON.stringify(next));
    }
  } catch {
    // ignore
  }
  await saveLearningHistoryToFirestore(user ?? null, next);
}

/**
 * Build a short memory context string from last N items for AI prompts.
 */
export function buildMemoryContextFromHistory(
  count: number = 3
): string {
  const items = getHistory().slice(0, count);
  if (items.length === 0) return "";
  const parts = items.map((it, i) => {
    const label =
      it.type === "notes"
        ? "Shënime"
        : it.type === "homework"
          ? "Detyrë"
          : it.type === "quiz"
            ? "Kuiz"
            : it.type === "scan"
              ? "Skanim"
              : "Asistent";
    const preview = it.inputShort?.slice(0, 60) ?? "";
    return `${i + 1}) ${label}: ${preview}${preview.length >= 60 ? "…" : ""}`;
  });
  return " Aktivitetet e fundit të nxënësit: " + parts.join(". ");
}

/**
 * Build full memory context for AI: profile (name, level, subject, learning style) + last N history items.
 * Call from frontend before each AI request and send as memoryContext in body.
 */
export function buildMemoryContextForAI(historyCount: number = 3): string {
  if (typeof window === "undefined") return "";
  const profile = getProfileFromLocalStorage();
  const level = window.localStorage.getItem("studymate_student_level") ?? "";
  const subject = window.localStorage.getItem("studymate_subject") ?? "";
  const levelLabel = level ? `Niveli: ${level}.` : "";
  const subjectLabel = subject ? `Lënda: ${subject}.` : "";
  const namePart = profile?.name?.trim()
    ? `Ky nxënës quhet ${profile.name.trim()}. `
    : "";
  const stylePart =
    profile?.learningStyle === "visual"
      ? "Preferon shpjegime vizuale."
      : profile?.learningStyle === "short"
        ? "Preferon përgjigje të shkurtra."
        : profile?.learningStyle === "step-by-step"
          ? "Preferon shpjegime hap pas hapi."
          : "";
  const historyPart = buildMemoryContextFromHistory(historyCount);
  const parts = [namePart, levelLabel, subjectLabel, stylePart, historyPart].filter(Boolean);
  if (parts.length === 0) return "";
  return " Konteksti i nxënësit: " + parts.join(" ");
}
