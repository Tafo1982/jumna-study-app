/**
 * Subject-based personalization. Stored in localStorage, sent to API routes.
 */
export const STORAGE_KEY_SUBJECT = "studymate_subject";

export type Subject =
  | "matematike"
  | "kimi"
  | "histori"
  | "fizike"
  | "shqip"
  | "maqedonisht"
  | "gjermanisht";

export const SUBJECT_OPTIONS: { value: Subject; label: string }[] = [
  { value: "matematike", label: "Matematikë" },
  { value: "kimi", label: "Kimi" },
  { value: "histori", label: "Histori" },
  { value: "fizike", label: "Fizikë" },
  { value: "shqip", label: "Shqip" },
  { value: "maqedonisht", label: "Maqedonisht" },
  { value: "gjermanisht", label: "Gjermanisht" }
];

const VALID_SUBJECTS: Subject[] = [
  "matematike",
  "kimi",
  "histori",
  "fizike",
  "shqip",
  "maqedonisht",
  "gjermanisht"
];

export function isValidSubject(value: unknown): value is Subject {
  return typeof value === "string" && VALID_SUBJECTS.includes(value as Subject);
}

/**
 * Returns a short instruction for the system prompt so AI adapts to the subject.
 * Used by all API routes (assistant, notes, homework, quiz, scan).
 */
export function getSubjectInstruction(
  subject: string | null | undefined
): string {
  if (!subject || !isValidSubject(subject)) return "";
  switch (subject) {
    case "matematike":
      return " Lënda është matematikë: thekso arsyetimin hap pas hapi, llogaritjet e qarta dhe strukturën e zgjidhjes; jep shembuj të ngjashëm kur është e përshtatshme.";
    case "kimi":
      return " Lënda është kimi: përdor formula dhe koncepte kimike ku është e nevojshme; shpjego reagimet dhe terminologjinë në mënyrë të qartë.";
    case "histori":
      return " Lënda është histori: jep data, ngjarje dhe kontekst historik; lidh shkak-pasojë dhe rendit kronologjik kur është e përshtatshme.";
    case "fizike":
      return " Lënda është fizikë: përdor formula dhe ligje fizike ku është e nevojshme; shpjego konceptet dhe njësitë në mënyrë të qartë.";
    case "shqip":
      return " Lënda është shqip: thekso gramatikën, drejtshkrimin dhe stilistikën; jep shembuj dhe shpjegime të gjuhës shqipe.";
    case "maqedonisht":
      return " Lënda është maqedonisht: thekso gramatikën dhe përdorimin e gjuhës; jep shembuj dhe shpjegime në maqedonisht.";
    case "gjermanisht":
      return " Lënda është gjermanisht: thekso gramatikën (p.sh. rasat, kohët), fjalët e reja dhe shembuj në gjermanisht.";
    default:
      return "";
  }
}
