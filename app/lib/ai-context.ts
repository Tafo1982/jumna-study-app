import { buildMemoryContextForAI } from "./learning-history";

const STORAGE_KEY_API = "studymate_openai_api_key";
const STORAGE_KEY_STUDENT_LEVEL = "studymate_student_level";
const STORAGE_KEY_SUBJECT = "studymate_subject";

export type ClientAiContext = {
  apiKey?: string;
  level?: string;
  subject?: string;
  memoryContext?: string;
};

export function buildClientAiContext(): ClientAiContext {
  if (typeof window === "undefined") {
    return {};
  }

  let apiKey: string | undefined;
  let level: string | undefined;
  let subject: string | undefined;

  try {
    const storedKey = window.localStorage.getItem(STORAGE_KEY_API) || "";
    apiKey = storedKey || undefined;
  } catch {
    apiKey = undefined;
  }

  try {
    level = window.localStorage.getItem(STORAGE_KEY_STUDENT_LEVEL) || undefined;
  } catch {
    level = undefined;
  }

  try {
    subject = window.localStorage.getItem(STORAGE_KEY_SUBJECT) || undefined;
  } catch {
    subject = undefined;
  }

  const memoryContext = buildMemoryContextForAI(3) || undefined;

  return {
    apiKey,
    level,
    subject,
    memoryContext,
  };
}

