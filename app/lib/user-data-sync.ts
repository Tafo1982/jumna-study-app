"use client";

import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  type Timestamp
} from "firebase/firestore";
import { getDb, getUserId, isFirebaseEnabled } from "./firebase";
import type { User } from "../context/AuthContext";
import { STORAGE_KEY_STUDENT_LEVEL } from "./student-level";
import { STORAGE_KEY_SUBJECT } from "./subject";
import {
  STORAGE_KEY_NOTES,
  STORAGE_KEY_SCAN_HISTORY,
  getScanHistory,
  type ScanHistoryItem
} from "./scan-handoff";
import { STORAGE_KEY_PROFILE } from "./profile";
import type { StudentProfile } from "./profile";

const STORAGE_KEY_PROMPT = "studymate_openai_base_prompt";
const SECTION_KEYS = [
  "studymate_prompt_notes",
  "studymate_prompt_homework",
  "studymate_prompt_quiz",
  "studymate_prompt_assistant",
  "studymate_prompt_support"
];

const FIRESTORE_USERS = "users";
const MAX_QUIZ_HISTORY = 15;
const MAX_SCAN_HISTORY = 20;
const MAX_LEARNING_HISTORY = 50;

/** Must match learning-history.ts HistoryItem shape. */
export type LearningHistoryItemForSync = {
  id: string;
  type: string;
  inputShort: string;
  resultShort?: string;
  resultFull?: string;
  timestamp: number;
  subject?: string;
  level?: string;
};

const STORAGE_KEY_LEARNING_HISTORY = "studymate_learning_history";

export type QuizHistoryEntry = {
  topic: string;
  questionCount: number;
  createdAt: number;
};

export type UserDataFromFirestore = {
  notes?: string;
  scanHistory?: ScanHistoryItem[];
  quizHistory?: QuizHistoryEntry[];
  learningHistory?: LearningHistoryItemForSync[];
  profile?: StudentProfile;
  settings?: {
    studentLevel?: string;
    subject?: string;
    basePrompt?: string;
    sectionPrompts?: Record<string, string>;
  };
  updatedAt?: Timestamp | number;
};

function getUserDocRef(userId: string) {
  const database = getDb();
  if (!database) return null;
  return doc(database, FIRESTORE_USERS, userId);
}

/**
 * Load user data from Firestore. Returns null if Firebase is disabled or doc missing.
 */
export async function loadUserDataFromFirestore(
  userId: string
): Promise<UserDataFromFirestore | null> {
  const ref = getUserDocRef(userId);
  if (!ref) return null;
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data() as UserDataFromFirestore;
    return data;
  } catch (e) {
    console.warn("[user-data-sync] loadUserDataFromFirestore error:", e);
    return null;
  }
}

/**
 * Apply loaded Firestore data to localStorage so the rest of the app reads it.
 * Only overwrites keys that exist in data.
 */
export const USER_DATA_SYNCED_EVENT = "studymate-user-data-synced";

export function applyUserDataToLocalStorage(data: UserDataFromFirestore): void {
  if (typeof window === "undefined") return;
  try {
    if (typeof data.notes === "string") {
      window.localStorage.setItem(STORAGE_KEY_NOTES, data.notes);
    }
    if (Array.isArray(data.scanHistory) && data.scanHistory.length > 0) {
      const trimmed = data.scanHistory.slice(0, MAX_SCAN_HISTORY);
      window.localStorage.setItem(STORAGE_KEY_SCAN_HISTORY, JSON.stringify(trimmed));
    }
    if (data.settings) {
      const s = data.settings;
      if (s.studentLevel != null) {
        window.localStorage.setItem(STORAGE_KEY_STUDENT_LEVEL, s.studentLevel);
      }
      if (s.subject != null) {
        window.localStorage.setItem(STORAGE_KEY_SUBJECT, s.subject);
      }
      if (s.basePrompt != null) {
        window.localStorage.setItem(STORAGE_KEY_PROMPT, s.basePrompt);
      }
      if (s.sectionPrompts && typeof s.sectionPrompts === "object") {
        Object.entries(s.sectionPrompts).forEach(([key, value]) => {
          if (SECTION_KEYS.includes(key) && typeof value === "string") {
            window.localStorage.setItem(key, value);
          }
        });
      }
    }
    if (data.profile && typeof data.profile === "object") {
      const p = data.profile as StudentProfile;
      window.localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(p));
    }
    if (Array.isArray(data.learningHistory) && data.learningHistory.length > 0) {
      const trimmed = data.learningHistory.slice(0, MAX_LEARNING_HISTORY);
      window.localStorage.setItem(STORAGE_KEY_LEARNING_HISTORY, JSON.stringify(trimmed));
    }
    window.dispatchEvent(new CustomEvent(USER_DATA_SYNCED_EVENT));
  } catch (e) {
    console.warn("[user-data-sync] applyUserDataToLocalStorage error:", e);
  }
}

/**
 * Sync from Firestore into localStorage. Call when user logs in or app loads with logged-in user.
 */
export async function syncUserDataFromFirestore(user: User | null): Promise<void> {
  const uid = getUserId(user);
  if (!uid || !isFirebaseEnabled) return;
  const data = await loadUserDataFromFirestore(uid);
  if (data) applyUserDataToLocalStorage(data);
}

export async function saveNotesToFirestore(
  user: User | null,
  notes: string
): Promise<void> {
  const uid = getUserId(user);
  if (!uid || !isFirebaseEnabled) return;
  const ref = getUserDocRef(uid);
  if (!ref) return;
  try {
    await setDoc(
      ref,
      {
        notes,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  } catch (e) {
    console.warn("[user-data-sync] saveNotesToFirestore error:", e);
  }
}

export async function saveScanHistoryToFirestore(
  user: User | null,
  history: ScanHistoryItem[]
): Promise<void> {
  const uid = getUserId(user);
  if (!uid || !isFirebaseEnabled) return;
  const ref = getUserDocRef(uid);
  if (!ref) return;
  const trimmed = history.slice(0, MAX_SCAN_HISTORY);
  try {
    await setDoc(
      ref,
      {
        scanHistory: trimmed,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  } catch (e) {
    console.warn("[user-data-sync] saveScanHistoryToFirestore error:", e);
  }
}

export type SettingsPayload = {
  studentLevel?: string;
  subject?: string;
  basePrompt?: string;
  sectionPrompts?: Record<string, string>;
};

export async function saveSettingsToFirestore(
  user: User | null,
  settings: SettingsPayload
): Promise<void> {
  const uid = getUserId(user);
  if (!uid || !isFirebaseEnabled) return;
  const ref = getUserDocRef(uid);
  if (!ref) return;
  try {
    await setDoc(
      ref,
      {
        settings: {
          studentLevel: settings.studentLevel,
          subject: settings.subject,
          basePrompt: settings.basePrompt,
          sectionPrompts: settings.sectionPrompts
        },
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  } catch (e) {
    console.warn("[user-data-sync] saveSettingsToFirestore error:", e);
  }
}

export async function appendQuizHistoryToFirestore(
  user: User | null,
  entry: QuizHistoryEntry
): Promise<void> {
  const uid = getUserId(user);
  if (!uid || !isFirebaseEnabled) return;
  const ref = getUserDocRef(uid);
  if (!ref) return;
  try {
    const snap = await getDoc(ref);
    const existing = (snap.exists() ? (snap.data() as UserDataFromFirestore).quizHistory : null) ?? [];
    const next = [entry, ...existing].slice(0, MAX_QUIZ_HISTORY);
    await updateDoc(ref, {
      quizHistory: next,
      updatedAt: serverTimestamp()
    });
  } catch (e) {
    console.warn("[user-data-sync] appendQuizHistoryToFirestore error:", e);
  }
}

export async function saveProfileToFirestore(
  user: User | null,
  profile: StudentProfile
): Promise<void> {
  const uid = getUserId(user);
  if (!uid || !isFirebaseEnabled) return;
  const ref = getUserDocRef(uid);
  if (!ref) return;
  try {
    await setDoc(
      ref,
      {
        profile: {
          name: profile.name,
          preferredLanguage: profile.preferredLanguage,
          learningStyle: profile.learningStyle
        },
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  } catch (e) {
    console.warn("[user-data-sync] saveProfileToFirestore error:", e);
  }
}

export async function saveLearningHistoryToFirestore(
  user: User | null,
  history: LearningHistoryItemForSync[]
): Promise<void> {
  const uid = getUserId(user);
  if (!uid || !isFirebaseEnabled) return;
  const ref = getUserDocRef(uid);
  if (!ref) return;
  const trimmed = history.slice(0, MAX_LEARNING_HISTORY);
  try {
    await setDoc(
      ref,
      {
        learningHistory: trimmed,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  } catch (e) {
    console.warn("[user-data-sync] saveLearningHistoryToFirestore error:", e);
  }
}
