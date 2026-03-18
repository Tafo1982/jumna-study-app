/**
 * Student level personalization. Stored in localStorage, sent to API routes.
 */
export const STORAGE_KEY_STUDENT_LEVEL = "studymate_student_level";

export type StudentLevel = "1-5" | "6-9" | "gjimnaz" | "student";

export const LEVEL_OPTIONS: { value: StudentLevel; label: string }[] = [
  { value: "1-5", label: "Klasa 1–5" },
  { value: "6-9", label: "Klasa 6–9" },
  { value: "gjimnaz", label: "Gjimnaz" },
  { value: "student", label: "Student" }
];

const VALID_LEVELS: StudentLevel[] = ["1-5", "6-9", "gjimnaz", "student"];

export function isValidLevel(value: unknown): value is StudentLevel {
  return typeof value === "string" && VALID_LEVELS.includes(value as StudentLevel);
}

/**
 * Returns a short instruction for the system prompt so AI adapts to the student level.
 * Used by all API routes (assistant, notes, homework, quiz, scan).
 */
export function getLevelInstruction(level: string | null | undefined): string {
  if (!level || !isValidLevel(level)) return "";
  switch (level) {
    case "1-5":
      return " Nxënësi është në klasat 1–5: përdor gjuhë shumë të thjeshtë, fjali të shkurtra dhe shembuj të lehtë; shmang fjalë të vështira.";
    case "6-9":
      return " Nxënësi është në klasat 6–9: përdor gjuhë të qartë dhe të thjeshtë, shpjegime të mesme dhe shembuj të përshtatshëm për moshën.";
    case "gjimnaz":
      return " Nxënësi është në gjimnaz: mund të përdorësh gjuhë më të rregullt dhe shpjegime më të hollësishme, duke ruajtur qartësinë.";
    case "student":
      return " Nxënësi është student: jep shpjegime të hollësishme, të thella dhe të strukturuara, me terminologji të përshtatshme.";
    default:
      return "";
  }
}
