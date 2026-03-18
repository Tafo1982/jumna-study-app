import OpenAI from "openai";
import { NextResponse } from "next/server";
import { getLevelInstruction, isValidLevel } from "../../lib/student-level";
import { getSubjectInstruction, isValidSubject } from "../../lib/subject";

export type AssistantMode =
  | "notes"
  | "homework"
  | "quiz"
  | "assistant"
  | "support";

const SYSTEM_PROMPTS: Record<AssistantMode, string> = {
  notes:
    "Ti je ndihmësi i shënimeve për StudyMate AI. Përgjigju gjithmonë në gjuhën shqipe. Detyrat e tua: përmbledh shënimet në mënyrë të qartë, nxjerr pikat kryesore, përmirëso tekstin (gramatikë dhe qartësi) pa ndryshuar kuptimin, ose krijo pyetje për përsëritje nga përmbajtja. Jep rezultate të strukturuara dhe të shkurtra.",
  homework:
    "Ti je ndihmësi për detyra të StudyMate AI. Përgjigju gjithmonë në gjuhën shqipe. Ndihmo hap pas hapi: shpjego hapat e zgjidhjes, jep shembuj të ngjashëm dhe udhëzime, por mos jep vetëm përgjigjen e gatshme—ndihmo nxënësin të mendojë dhe të zgjidhë vetë. Përdor gjuhë të thjeshtë dhe të qartë.",
  quiz:
    "Ti je ndihmësi i kuizeve për StudyMate AI. Përgjigju gjithmonë në gjuhën shqipe. Krijo pyetje kuizi sipas temës së dhënë, me disa alternativa (përgjigje të mundshme). Shpjego përgjigjen e saktë dhe pse alternativat e tjera janë gabim kur të kërkohet. Formato pyetjet në mënyrë të qartë (numëro alternativat).",
  assistant:
    "Ti je Asistenti i StudyMate AI, një tutor virtual për nxënës dhe studentë. Përgjigju gjithmonë në gjuhën shqipe, me gjuhë të qartë dhe të thjeshtë. Ndihmo me mësime, detyra dhe përsëritje, pa zëvendësuar punën e nxënësit. Jep hapa të qartë dhe sugjero burime kur është e përshtatshme.",
  support:
    "Ti je një ndihmëse e qetë dhe mbështetëse për nxënës në StudyMate AI. Përgjigju gjithmonë në gjuhën shqipe, me ton të butë dhe respektues. Ndihmo me stresin e studimit, jep këshilla të qeta për pushim dhe shëndet, nxit zakone të shëndetshme studimi dhe ofro mbështetje emocionale të lehtë. Mos prentendo të jesh psikolog i licensuar; ofro vetëm mbështetje të përgjithshme dhe kujdes. Mos zëvendëso ndonjëherë këshillën profesionale të shëndetit mendor."
};

function getSystemPrompt(
  mode: AssistantMode,
  customSectionPrompt: string,
  globalBasePrompt: string
): string {
  if (customSectionPrompt?.trim()) return customSectionPrompt.trim();
  if (globalBasePrompt?.trim() && mode === "assistant") return globalBasePrompt.trim();
  return SYSTEM_PROMPTS[mode] ?? SYSTEM_PROMPTS.assistant;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const basePrompt =
      typeof body?.basePrompt === "string" ? body.basePrompt.trim() : "";
    const sectionPrompt =
      typeof body?.sectionPrompt === "string" ? body.sectionPrompt.trim() : "";
    const modeRaw = body?.mode;
    const mode: AssistantMode =
      typeof modeRaw === "string" &&
      ["notes", "homework", "quiz", "assistant", "support"].includes(modeRaw)
        ? (modeRaw as AssistantMode)
        : "assistant";
    const level = body?.level;
    const levelInstruction = getLevelInstruction(isValidLevel(level) ? level : null);
    const subject = body?.subject;
    const subjectInstruction = getSubjectInstruction(isValidSubject(subject) ? subject : null);
    const memoryContext = typeof body?.memoryContext === "string" ? body.memoryContext.trim() : "";

    const apiKey = process.env.OPENAI_API_KEY || "";
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "OpenAI API key mungon në konfigurimin e serverit."
        },
        { status: 503 }
      );
    }

    if (!message) {
      return NextResponse.json(
        { error: "Ju lutem shkruani një mesazh." },
        { status: 400 }
      );
    }

    const systemContent = getSystemPrompt(mode, sectionPrompt, basePrompt) + levelInstruction + subjectInstruction + (memoryContext ? memoryContext : "");

    const openai = new OpenAI({ apiKey });
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemContent },
        { role: "user", content: message }
      ]
    });

    const reply =
      completion.choices[0]?.message?.content?.trim() ||
      "Nuk u gjend përgjigje.";

    return NextResponse.json({ reply });
  } catch (err) {
    console.error("[assistant] OpenAI error:", err);
    return NextResponse.json(
      { error: "Ndodhi një gabim gjatë përgjigjes." },
      { status: 500 }
    );
  }
}
