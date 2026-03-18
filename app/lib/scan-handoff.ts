/**
 * Storage keys for passing scan results to other sections.
 * Used by Scan page (write) and Notes/Quiz/Homework (read + clear).
 */
export const STORAGE_KEY_NOTES = "studymate_notes";
export const STORAGE_KEY_QUIZ_PREFILL = "studymate_quiz_prefill";
export const STORAGE_KEY_HOMEWORK_PREFILL = "studymate_homework_prefill";
export const STORAGE_KEY_SCAN_HISTORY = "studymate_scan_history";

const MAX_HISTORY = 20;

export type ScanHistoryItem = {
  id: string;
  result: string;
  timestamp: number;
};

export function saveScanResultToNotes(result: string): void {
  try {
    const existing = window.localStorage.getItem(STORAGE_KEY_NOTES) || "";
    const sep = existing ? "\n\n" : "";
    const block = `${sep}--- Skanim (${new Date().toLocaleString("sq-AL")}) ---\n\n${result}`;
    window.localStorage.setItem(STORAGE_KEY_NOTES, existing + block);
  } catch {
    // ignore
  }
}

export function sendScanResultToQuiz(result: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_QUIZ_PREFILL, result);
  } catch {
    // ignore
  }
}

export function sendScanResultToHomework(result: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_HOMEWORK_PREFILL, result);
  } catch {
    // ignore
  }
}

export function getQuizPrefill(): string | null {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY_QUIZ_PREFILL);
    if (v) {
      window.localStorage.removeItem(STORAGE_KEY_QUIZ_PREFILL);
      return v;
    }
  } catch {
    // ignore
  }
  return null;
}

export function getHomeworkPrefill(): string | null {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY_HOMEWORK_PREFILL);
    if (v) {
      window.localStorage.removeItem(STORAGE_KEY_HOMEWORK_PREFILL);
      return v;
    }
  } catch {
    // ignore
  }
  return null;
}

export function getScanHistory(): ScanHistoryItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SCAN_HISTORY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return [];
    return arr.slice(0, MAX_HISTORY);
  } catch {
    return [];
  }
}

export function pushScanHistory(result: string): void {
  try {
    const list = getScanHistory();
    const item: ScanHistoryItem = {
      id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      result,
      timestamp: Date.now()
    };
    const next = [item, ...list].slice(0, MAX_HISTORY);
    window.localStorage.setItem(STORAGE_KEY_SCAN_HISTORY, JSON.stringify(next));
  } catch {
    // ignore
  }
}
