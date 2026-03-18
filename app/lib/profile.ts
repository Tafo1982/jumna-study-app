"use client";

/**
 * Student profile: name, preferences. Level and subject live in settings/localStorage separately.
 * Stored in Firestore (when logged in) and localStorage (always, for guest fallback).
 */
export const STORAGE_KEY_PROFILE = "studymate_profile";

export type LearningStyle = "visual" | "step-by-step" | "short";

export type StudentProfile = {
  name?: string;
  preferredLanguage?: string;
  learningStyle?: LearningStyle;
};

export const LEARNING_STYLE_OPTIONS: { value: LearningStyle; label: string }[] = [
  { value: "visual", label: "Vizual" },
  { value: "step-by-step", label: "Hap pas hapi" },
  { value: "short", label: "Përgjigje të shkurtra" }
];

export const PREFERRED_LANGUAGE_OPTIONS: { value: string; label: string }[] = [
  { value: "sq", label: "Shqip" }
];

const DEFAULT_PROFILE: StudentProfile = {
  name: "",
  preferredLanguage: "sq",
  learningStyle: "step-by-step"
};

export function getProfileFromLocalStorage(): StudentProfile {
  if (typeof window === "undefined") return { ...DEFAULT_PROFILE };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_PROFILE);
    if (!raw) return { ...DEFAULT_PROFILE };
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return { ...DEFAULT_PROFILE };
    const p = parsed as Record<string, unknown>;
    return {
      name: typeof p.name === "string" ? p.name : DEFAULT_PROFILE.name,
      preferredLanguage:
        typeof p.preferredLanguage === "string"
          ? p.preferredLanguage
          : DEFAULT_PROFILE.preferredLanguage,
      learningStyle:
        p.learningStyle === "visual" || p.learningStyle === "step-by-step" || p.learningStyle === "short"
          ? p.learningStyle
          : DEFAULT_PROFILE.learningStyle
    };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveProfileToLocalStorage(profile: StudentProfile): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile));
  } catch {
    // ignore
  }
}
