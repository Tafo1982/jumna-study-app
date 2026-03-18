"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { StaggerSection } from "../components/StaggerSection";
import { useAuth } from "../context/AuthContext";
import { RequireAuth } from "../components/RequireAuth";
import { getUserId } from "../lib/firebase";
import { getUserData, saveUserData } from "../lib/firestore";
import {
  STORAGE_KEY_STUDENT_LEVEL,
  LEVEL_OPTIONS,
  isValidLevel,
  type StudentLevel
} from "../lib/student-level";
import {
  STORAGE_KEY_SUBJECT,
  SUBJECT_OPTIONS,
  isValidSubject,
  type Subject
} from "../lib/subject";
import {
  saveSettingsToFirestore,
  saveProfileToFirestore,
  USER_DATA_SYNCED_EVENT,
  type SettingsPayload
} from "../lib/user-data-sync";
import {
  getProfileFromLocalStorage,
  saveProfileToLocalStorage,
  LEARNING_STYLE_OPTIONS,
  PREFERRED_LANGUAGE_OPTIONS,
  type StudentProfile,
  type LearningStyle
} from "../lib/profile";

const STORAGE_KEY_API = "studymate_openai_api_key";
const STORAGE_KEY_PROMPT = "studymate_openai_base_prompt";
const SECTION_KEYS: { key: string; label: string }[] = [
  { key: "studymate_prompt_notes", label: "Shënimet" },
  { key: "studymate_prompt_homework", label: "Ndihmë për Detyrat" },
  { key: "studymate_prompt_quiz", label: "Kuiz" },
  { key: "studymate_prompt_assistant", label: "Asistenti AI" },
  { key: "studymate_prompt_support", label: "Këshilla & Mbështetje" }
];

type TestStatus = "idle" | "success" | "invalid" | "error";

/**
 * Placeholder test: validates key format locally.
 * Replace with a call to your backend (e.g. POST /api/test-openai) that checks
 * the key server-side without exposing it in the client.
 */
async function testOpenAiConnection(apiKey: string): Promise<TestStatus> {
  const trimmed = apiKey.trim();
  if (!trimmed) return "invalid";
  // OpenAI keys typically start with "sk-" (and optionally "sk-proj-")
  if (!trimmed.startsWith("sk-")) return "invalid";
  if (trimmed.length < 20) return "invalid";

  // Placeholder: simulate a short delay and return success for demo.
  // In production, call your API route that uses the key server-side:
  // const res = await fetch("/api/test-openai", { method: "POST", body: JSON.stringify({}) });
  await new Promise((r) => setTimeout(r, 600));
  return "success";
}

function getCurrentSettingsFromStorage(): SettingsPayload {
  if (typeof window === "undefined") return {};
  const sectionPrompts: Record<string, string> = {};
  SECTION_KEYS.forEach(({ key: k }) => {
    const v = window.localStorage.getItem(k);
    if (v) sectionPrompts[k] = v;
  });
  return {
    studentLevel: window.localStorage.getItem(STORAGE_KEY_STUDENT_LEVEL) ?? undefined,
    subject: window.localStorage.getItem(STORAGE_KEY_SUBJECT) ?? undefined,
    basePrompt: window.localStorage.getItem(STORAGE_KEY_PROMPT) ?? undefined,
    sectionPrompts: Object.keys(sectionPrompts).length > 0 ? sectionPrompts : undefined
  };
}

/** Apply Firestore settings to state and localStorage (for logged-in user). */
function applySettingsToStateAndStorage(
  data: Record<string, unknown>,
  setters: {
    setStudentLevel: (v: StudentLevel) => void;
    setSubject: (v: Subject) => void;
    setBasePrompt: (v: string) => void;
    setProfileName: (v: string) => void;
    setSectionPrompts: (v: React.SetStateAction<Record<string, string>>) => void;
  },
  userDisplayName?: string
) {
  if (typeof window === "undefined") return;
  const level = data.studentLevel;
  if (typeof level === "string" && isValidLevel(level)) {
    setters.setStudentLevel(level as StudentLevel);
    window.localStorage.setItem(STORAGE_KEY_STUDENT_LEVEL, level);
  }
  const subj = data.subject;
  if (typeof subj === "string" && isValidSubject(subj)) {
    setters.setSubject(subj as Subject);
    window.localStorage.setItem(STORAGE_KEY_SUBJECT, subj);
  }
  if (typeof data.basePrompt === "string") {
    setters.setBasePrompt(data.basePrompt);
    window.localStorage.setItem(STORAGE_KEY_PROMPT, data.basePrompt);
  }
  const name = data.profileName ?? data.name;
  if (name !== undefined) {
    const str = typeof name === "string" ? name.trim() : "";
    setters.setProfileName(str || (userDisplayName ?? ""));
    const profile = getProfileFromLocalStorage();
    saveProfileToLocalStorage({
      name: str || undefined,
      preferredLanguage: profile.preferredLanguage,
      learningStyle: profile.learningStyle
    });
  }
  const sectionPrompts = data.sectionPrompts;
  if (sectionPrompts && typeof sectionPrompts === "object" && !Array.isArray(sectionPrompts)) {
    const next: Record<string, string> = {};
    Object.entries(sectionPrompts).forEach(([k, v]) => {
      if (SECTION_KEYS.some((s) => s.key === k) && typeof v === "string") {
        next[k] = v;
        window.localStorage.setItem(k, v);
      }
    });
    if (Object.keys(next).length > 0) setters.setSectionPrompts((prev) => ({ ...prev, ...next }));
  }
}

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const userId = getUserId(user ?? null);
  const [apiKey, setApiKey] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);
  const [basePrompt, setBasePrompt] = useState("");
  const [apiKeySaved, setApiKeySaved] = useState(false);
  const [promptSaved, setPromptSaved] = useState(false);
  const [testStatus, setTestStatus] = useState<TestStatus>("idle");
  const [testLoading, setTestLoading] = useState(false);
  const [sectionPrompts, setSectionPrompts] = useState<Record<string, string>>({});
  const [sectionSaved, setSectionSaved] = useState<string | null>(null);
  const [studentLevel, setStudentLevel] = useState<StudentLevel>("6-9");
  const [subject, setSubject] = useState<Subject>("matematike");
  const [profileName, setProfileName] = useState("");
  const [profileLanguage, setProfileLanguage] = useState("sq");
  const [profileLearningStyle, setProfileLearningStyle] = useState<LearningStyle>("step-by-step");
  const [profileSaved, setProfileSaved] = useState(false);
  const [settingsLoading, setSettingsLoading] = useState(true);

  const loadSettings = useCallback(async () => {
    if (typeof window === "undefined") return;
    try {
      if (userId) {
        const data = await getUserData("settings", userId);
        if (data && Object.keys(data).length > 0) {
          applySettingsToStateAndStorage(
            data,
            {
              setStudentLevel,
              setSubject,
              setBasePrompt,
              setProfileName,
              setSectionPrompts
            },
            user?.displayName
          );
          setSettingsLoading(false);
          return;
        }
      }
      const key = window.localStorage.getItem(STORAGE_KEY_API);
      const prompt = window.localStorage.getItem(STORAGE_KEY_PROMPT);
      const level = window.localStorage.getItem(STORAGE_KEY_STUDENT_LEVEL);
      const subj = window.localStorage.getItem(STORAGE_KEY_SUBJECT);
      if (key) setApiKey(key);
      if (prompt) setBasePrompt(prompt);
      if (level && isValidLevel(level)) setStudentLevel(level as StudentLevel);
      if (subj && isValidSubject(subj)) setSubject(subj as Subject);
      const section: Record<string, string> = {};
      SECTION_KEYS.forEach(({ key: k }) => {
        const v = window.localStorage.getItem(k);
        if (v) section[k] = v;
      });
      setSectionPrompts((prev) => ({ ...prev, ...section }));
      const profile = getProfileFromLocalStorage();
      setProfileName(profile.name ?? user?.displayName ?? "");
      setProfileLanguage(profile.preferredLanguage ?? "sq");
      setProfileLearningStyle(profile.learningStyle ?? "step-by-step");
    } catch {
      const prompt = window.localStorage.getItem(STORAGE_KEY_PROMPT);
      const level = window.localStorage.getItem(STORAGE_KEY_STUDENT_LEVEL);
      const subj = window.localStorage.getItem(STORAGE_KEY_SUBJECT);
      if (prompt) setBasePrompt(prompt);
      if (level && isValidLevel(level)) setStudentLevel(level as StudentLevel);
      if (subj && isValidSubject(subj)) setSubject(subj as Subject);
      const profile = getProfileFromLocalStorage();
      setProfileName(profile.name ?? user?.displayName ?? "");
    } finally {
      setSettingsLoading(false);
    }
  }, [userId, user?.displayName]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    // Në variantin e prodhimit, çelësi OpenAI menaxhohet në server.
    // Mbajmë vlerën ekzistuese në localStorage vetëm për kompatibilitet,
    // por nuk inkurajojmë vendosjen e re nga përdoruesi.
    const key = window.localStorage.getItem(STORAGE_KEY_API);
    if (key) setApiKey(key);
  }, []);

  useEffect(() => {
    const onSynced = () => {
      if (!userId) {
        const profile = getProfileFromLocalStorage();
        setProfileName(profile.name ?? user?.displayName ?? "");
        setProfileLanguage(profile.preferredLanguage ?? "sq");
        setProfileLearningStyle(profile.learningStyle ?? "step-by-step");
      } else {
        loadSettings();
      }
    };
    window.addEventListener(USER_DATA_SYNCED_EVENT, onSynced);
    return () => window.removeEventListener(USER_DATA_SYNCED_EVENT, onSynced);
  }, [userId, user?.displayName, loadSettings]);

  const saveSettingsToFirestoreIfUser = useCallback(
    (payload: Record<string, unknown>) => {
      if (userId) {
        saveUserData("settings", userId, payload).catch(() => {});
      }
    },
    [userId]
  );

  const handleSaveApiKey = () => {
    // Në këtë fazë, çelësi OpenAI duhet të vijë nga konfigurimi i serverit (ENV),
    // kështu që ky buton ruan vetëm lokalisht vlerën ekzistuese për përdorues të avancuar.
    try {
      window.localStorage.setItem(STORAGE_KEY_API, apiKey.trim());
      setApiKeySaved(true);
      setTestStatus("idle");
      setTimeout(() => setApiKeySaved(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleSavePrompt = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY_PROMPT, basePrompt.trim());
      setPromptSaved(true);
      setTimeout(() => setPromptSaved(false), 2000);
      saveSettingsToFirestore(user ?? null, getCurrentSettingsFromStorage()).catch(() => {});
      saveSettingsToFirestoreIfUser({
        studentLevel,
        subject,
        basePrompt: basePrompt.trim(),
        profileName: profileName.trim(),
        sectionPrompts
      });
    } catch {
      // ignore
    }
  };

  const handleTestConnection = async () => {
    // Testimi real i lidhjes bëhet tashmë nga serveri gjatë përdorimit.
    // Ky funksion mbahet vetëm si feedback vizual minimal.
    setTestLoading(true);
    setTestStatus("idle");
    try {
      const status = await testOpenAiConnection(apiKey);
      setTestStatus(status);
    } catch {
      setTestStatus("error");
    } finally {
      setTestLoading(false);
    }
  };

  const statusMessage =
    testStatus === "success"
      ? "Lidhja u krye me sukses"
      : testStatus === "invalid"
        ? "API key nuk është valide"
        : testStatus === "error"
          ? "Ka ndodhur një gabim gjatë testimit"
          : null;

  return (
    <RequireAuth>
      <main className="page-shell min-h-screen bg-[radial-gradient(circle_at_top,_#4c1d95,_#020617_55%)] text-slate-50 flex justify-center px-4 py-8">
      <StaggerSection index={0} className="w-full max-w-3xl space-y-6 rounded-[28px] border border-white/10 bg-white/5 p-5 shadow-[0_24px_80px_rgba(15,23,42,0.9)] backdrop-blur-2xl">
        <header className="flex items-baseline justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-indigo-300">
              Cilësimet
            </p>
            <h1 className="mt-1 text-xl font-semibold text-slate-50">
              Integrimi me OpenAI
            </h1>
<p className="text-xs text-violet-100/80">
            Konfiguro çelësin dhe prompt-in bazë për asistentin (ruhen lokalisht për tani).
            </p>
            {settingsLoading && (
              <p className="text-[11px] text-violet-200/80">Duke ngarkuar cilësimet…</p>
            )}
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

        {/* Llogaria / Dil */}
        <section className="space-y-3 rounded-2xl border border-white/12 bg-slate-950/50 p-4">
          <h2 className="text-sm font-semibold text-slate-100">Llogaria</h2>
          <p className="text-xs text-violet-100/80">
            {user
              ? `Je kyçur si ${user.displayName} (${user.email})`
              : "Nuk je kyçur."}
          </p>
          {user && (
            <button
              type="button"
              onClick={logout}
              className="btn-glass inline-flex items-center justify-center rounded-full border border-red-500/50 bg-red-950/30 px-4 py-1.5 text-xs font-medium text-red-200 hover:bg-red-900/40"
            >
              Dil
            </button>
          )}
        </section>

        {/* Profili im */}
        <section className="space-y-3 rounded-2xl border border-white/12 bg-slate-950/50 p-4">
          <h2 className="text-sm font-semibold text-slate-100">
            Profili im
          </h2>
          <p className="text-[11px] text-violet-100/80">
            Emri, preferencat dhe stili i mësimit. Përdoret për të përshtatur përvojën dhe përgjigjet e AI.
          </p>
          <div className="space-y-3">
            <label className="block">
              <span className="text-[11px] text-slate-400">Emri</span>
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                onBlur={() => {
                  const profile: StudentProfile = {
                    name: profileName.trim(),
                    preferredLanguage: profileLanguage,
                    learningStyle: profileLearningStyle
                  };
                  saveProfileToLocalStorage(profile);
                  saveProfileToFirestore(user ?? null, profile).catch(() => {});
                  saveSettingsToFirestoreIfUser({
                    studentLevel,
                    subject,
                    basePrompt,
                    profileName: profileName.trim(),
                    sectionPrompts
                  });
                  setProfileSaved(true);
                  setTimeout(() => setProfileSaved(false), 2000);
                }}
                placeholder={user?.displayName ?? "Emri yt"}
                className="mt-1 w-full rounded-xl border border-violet-500/40 bg-slate-950/70 px-3 py-2 text-sm text-slate-50 outline-none focus:border-violet-300"
              />
            </label>
            <p className="text-[11px] text-slate-400">
              Niveli: <strong className="text-violet-200">{LEVEL_OPTIONS.find((o) => o.value === studentLevel)?.label ?? studentLevel}</strong>
              {" · "}
              Lënda: <strong className="text-violet-200">{SUBJECT_OPTIONS.find((o) => o.value === subject)?.label ?? subject}</strong>
              {" "}(ndrysho më poshtë)
            </p>
            <label className="block">
              <span className="text-[11px] text-slate-400">Gjuha e preferuar</span>
              <select
                value={profileLanguage}
                onChange={(e) => {
                  setProfileLanguage(e.target.value);
                  const profile: StudentProfile = {
                    name: profileName.trim(),
                    preferredLanguage: e.target.value,
                    learningStyle: profileLearningStyle
                  };
                  saveProfileToLocalStorage(profile);
                  saveProfileToFirestore(user ?? null, profile).catch(() => {});
                  saveSettingsToFirestoreIfUser({
                    studentLevel,
                    subject,
                    basePrompt,
                    profileName: profileName.trim(),
                    sectionPrompts
                  });
                }}
                className="mt-1 w-full rounded-xl border border-violet-500/40 bg-slate-950/70 px-3 py-2 text-sm text-slate-50 outline-none focus:border-violet-300"
              >
                {PREFERRED_LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[11px] text-slate-400">Stili i mësimit</span>
              <div className="mt-1 flex flex-wrap gap-2">
                {LEARNING_STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setProfileLearningStyle(opt.value);
                      const profile: StudentProfile = {
                        name: profileName.trim(),
                        preferredLanguage: profileLanguage,
                        learningStyle: opt.value
                      };
                      saveProfileToLocalStorage(profile);
                      saveProfileToFirestore(user ?? null, profile).catch(() => {});
                      saveSettingsToFirestoreIfUser({
                        studentLevel,
                        subject,
                        basePrompt,
                        profileName: profileName.trim(),
                        sectionPrompts
                      });
                    }}
                    className={`rounded-full border px-4 py-2 text-xs font-medium transition ${
                      profileLearningStyle === opt.value
                        ? "border-violet-400 bg-violet-500/30 text-white"
                        : "border-violet-500/40 bg-slate-900/80 text-violet-100 hover:bg-violet-500/20"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </label>
          </div>
          {profileSaved && (
            <p className="text-[11px] text-emerald-300">U ruajt.</p>
          )}
        </section>

        {/* Niveli i nxënësit */}
        <section className="space-y-3 rounded-2xl border border-white/12 bg-slate-950/50 p-4">
          <h2 className="text-sm font-semibold text-slate-100">
            Niveli i nxënësit
          </h2>
          <p className="text-[11px] text-violet-100/80">
            Përshtat shpjegimet dhe gjuhën e AI sipas moshës. Zgjedhja ruhet automatikisht.
          </p>
          <div className="flex flex-wrap gap-2">
            {LEVEL_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setStudentLevel(opt.value);
                  try {
                    window.localStorage.setItem(STORAGE_KEY_STUDENT_LEVEL, opt.value);
                    saveSettingsToFirestore(user ?? null, getCurrentSettingsFromStorage()).catch(() => {});
                    saveSettingsToFirestoreIfUser({
                      studentLevel: opt.value,
                      subject,
                      basePrompt,
                      profileName: profileName.trim(),
                      sectionPrompts
                    });
                  } catch {
                    // ignore
                  }
                }}
                className={`rounded-full border px-4 py-2 text-xs font-medium transition ${
                  studentLevel === opt.value
                    ? "border-violet-400 bg-violet-500/30 text-white"
                    : "border-violet-500/40 bg-slate-900/80 text-violet-100 hover:bg-violet-500/20"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-400">
            Niveli i zgjedhur: <strong className="text-violet-200">{LEVEL_OPTIONS.find((o) => o.value === studentLevel)?.label ?? studentLevel}</strong>
          </p>
        </section>

        {/* Lënda */}
        <section className="space-y-3 rounded-2xl border border-white/12 bg-slate-950/50 p-4">
          <h2 className="text-sm font-semibold text-slate-100">
            Lënda
          </h2>
          <p className="text-[11px] text-violet-100/80">
            Përshtat përmbajtjen e AI sipas lëndës së studiuar (matematikë, gjuhë, histori, etj.). Zgjedhja ruhet automatikisht.
          </p>
          <div className="flex flex-wrap gap-2">
            {SUBJECT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setSubject(opt.value);
                  try {
                    window.localStorage.setItem(STORAGE_KEY_SUBJECT, opt.value);
                    saveSettingsToFirestore(user ?? null, getCurrentSettingsFromStorage()).catch(() => {});
                    saveSettingsToFirestoreIfUser({
                      studentLevel,
                      subject: opt.value,
                      basePrompt,
                      profileName: profileName.trim(),
                      sectionPrompts
                    });
                  } catch {
                    // ignore
                  }
                }}
                className={`rounded-full border px-4 py-2 text-xs font-medium transition ${
                  subject === opt.value
                    ? "border-violet-400 bg-violet-500/30 text-white"
                    : "border-violet-500/40 bg-slate-900/80 text-violet-100 hover:bg-violet-500/20"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-400">
            Lënda e zgjedhur: <strong className="text-violet-200">{SUBJECT_OPTIONS.find((o) => o.value === subject)?.label ?? subject}</strong>
          </p>
        </section>

        {/* OpenAI API Key */}
        <section className="space-y-3 rounded-2xl border border-white/12 bg-slate-950/50 p-4">
          <h2 className="text-sm font-semibold text-slate-100">
            Cilësimet OpenAI
          </h2>
          <p className="text-[11px] text-violet-100/80">
            Për prodhim, çelësi OpenAI përdoret vetëm nga serveri (API routes) për siguri.
            Ky formular NUK e aktivizon automatikisht në prodhim. Vendose `OPENAI_API_KEY` si secret në Firebase App Hosting.
          </p>
          <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-3">
            <p className="text-[11px] text-violet-100/80">
              Statusi i integrimit varet nga env e serverit.
              Nëse po sheh “OpenAI API key mungon”, do të thotë që `OPENAI_API_KEY` nuk është vendosur në backend (server).
            </p>
          </div>
        </section>

        {/* Base prompt */}
        <section className="space-y-3 rounded-2xl border border-white/12 bg-slate-950/50 p-4">
          <h2 className="text-sm font-semibold text-slate-100">
            Prompt bazë për asistentin
          </h2>
          <p className="text-[11px] text-violet-100/80">
            Ky prompt përdoret si udhëzues i parazgjedhur për Asistentin AI (më vonë).
          </p>
          <textarea
            value={basePrompt}
            onChange={(e) => setBasePrompt(e.target.value)}
            placeholder="Shembull: Ti je një asistent studimi. Përgjigju me gjuhë të thjeshtë dhe jep vetëm ndihmë që nuk e zëvendëson punën e nxënësit..."
            className="min-h-[140px] w-full resize-y rounded-xl border border-violet-500/40 bg-slate-950/70 p-3 text-sm text-slate-50 outline-none focus:border-violet-300 focus:ring-1 focus:ring-violet-400/70"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSavePrompt}
              className="btn-glass inline-flex items-center justify-center rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-sky-500 px-4 py-1.5 text-xs font-medium text-white shadow-[0_10px_30px_rgba(129,140,248,0.6)] hover:brightness-110"
            >
              Ruaj prompt-in
            </button>
            {promptSaved && (
              <span className="text-[11px] text-emerald-300">
                Prompti u ruajt.
              </span>
            )}
          </div>
        </section>

        {/* Prompt për secilin modul (opsional) */}
        <section className="space-y-3 rounded-2xl border border-white/12 bg-slate-950/50 p-4">
          <h2 className="text-sm font-semibold text-slate-100">
            Prompt për secilin modul (opsional)
          </h2>
          <p className="text-[11px] text-violet-100/80">
            Nëse lësh bosh, përdoret udhëzimi i parazgjedhur për atë modul. Mund të override-osh vetëm modulet që dëshiron.
          </p>
          {SECTION_KEYS.map(({ key, label }) => (
            <div key={key} className="space-y-1">
              <label className="text-[11px] text-slate-400">{label}</label>
              <textarea
                value={sectionPrompts[key] ?? ""}
                onChange={(e) =>
                  setSectionPrompts((prev) => ({ ...prev, [key]: e.target.value }))
                }
                placeholder={`Prompt për ${label} (bosh = parazgjedhje)`}
                className="min-h-[70px] w-full resize-y rounded-xl border border-violet-500/40 bg-slate-950/70 p-2 text-xs text-slate-50 outline-none focus:border-violet-300"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              try {
                SECTION_KEYS.forEach(({ key }) => {
                  const v = (sectionPrompts[key] ?? "").trim();
                  window.localStorage.setItem(key, v);
                });
                setSectionSaved("U ruajtën.");
                setTimeout(() => setSectionSaved(null), 2000);
                saveSettingsToFirestore(user ?? null, getCurrentSettingsFromStorage()).catch(() => {});
                const sectionPromptsObj: Record<string, string> = {};
                SECTION_KEYS.forEach(({ key }) => {
                  const v = (sectionPrompts[key] ?? "").trim();
                  if (v) sectionPromptsObj[key] = v;
                });
                saveSettingsToFirestoreIfUser({
                  studentLevel,
                  subject,
                  basePrompt,
                  profileName: profileName.trim(),
                  sectionPrompts: sectionPromptsObj
                });
              } catch {
                // ignore
              }
            }}
            className="btn-glass inline-flex items-center justify-center rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-sky-500 px-4 py-1.5 text-xs font-medium text-white shadow-[0_10px_30px_rgba(129,140,248,0.6)] hover:brightness-110"
          >
            Ruaj promptet e moduleve
          </button>
          {sectionSaved && (
            <span className="text-[11px] text-emerald-300">{sectionSaved}</span>
          )}
        </section>
      </StaggerSection>
    </main>
    </RequireAuth>
  );
}
