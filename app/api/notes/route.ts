import OpenAI from "openai";
import { NextResponse } from "next/server";
import { getLevelInstruction, isValidLevel } from "../../lib/student-level";
import { getSubjectInstruction, isValidSubject } from "../../lib/subject";

export type NotesMode = "summarize" | "keypoints" | "questions" | "simplify";

const NOTES_SYSTEM_PROMPT = `Ti je ndihmësi i shënimeve për StudyMate AI. Përgjigju gjithmonë në gjuhën shqipe. Detyrat e tua: përmbledh shënimet në mënyrë të qartë, nxjerr pikat kryesore, krijo pyetje për përsëritje, ose shpjego përmbajtjen më thjeshtë për nxënës. Jep rezultate të strukturuara, të lexueshme dhe të shkurtra.`;

function getUserInstruction(mode: NotesMode): string {
  switch (mode) {
    case "summarize":
      return "Përmbledh këto shënime në disa fjali të qarta. Ruaj idetë kryesore.";
    case "keypoints":
      return "Nxjerr pikat kryesore nga këto shënime si listë me pika (bullet points), të shkurtra dhe të qarta.";
    case "questions":
      return "Krijo 3 deri 5 pyetje për përsëritje nga këto shënime. Formato çdo pyetje në një rresht.";
    case "simplify":
      return "Shpjego këto shënime më thjeshtë, me gjuhë të lehtë për një nxënës. Mbaj të njëjtin kuptim por bëje më të qartë.";
    default:
      return "Përmbledh këto shënime.";
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const notes = typeof body?.notes === "string" ? body.notes.trim() : "";
    const modeRaw = body?.mode;
    const mode: NotesMode =
      typeof modeRaw === "string" &&
      ["summarize", "keypoints", "questions", "simplify"].includes(modeRaw)
        ? (modeRaw as NotesMode)
        : "summarize";
    const apiKey = process.env.OPENAI_API_KEY || "";
    const level = body?.level;
    const levelInstruction = getLevelInstruction(isValidLevel(level) ? level : null);
    const subject = body?.subject;
    const subjectInstruction = getSubjectInstruction(isValidSubject(subject) ? subject : null);
    const memoryContext = typeof body?.memoryContext === "string" ? body.memoryContext.trim() : "";

    if (!apiKey) {
      return NextResponse.json(
        { error: "OpenAI API key mungon në konfigurim." },
        { status: 503 }
      );
    }

    if (!notes) {
      return NextResponse.json(
        { error: "Ju lutem shkruani ose ruani shënime fillimisht." },
        { status: 400 }
      );
    }

    const instruction = getUserInstruction(mode);
    const openai = new OpenAI({ apiKey });
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: NOTES_SYSTEM_PROMPT + levelInstruction + subjectInstruction + (memoryContext ? memoryContext : "") },
        {
          role: "user",
          content: `${instruction}\n\nShënimet:\n\n${notes.slice(0, 8000)}`
        }
      ]
    });

    const result =
      completion.choices[0]?.message?.content?.trim() ||
      "Nuk u gjend përgjigje.";

    return NextResponse.json({ result });
  } catch (err) {
    console.error("[notes] OpenAI error:", err);
    return NextResponse.json(
      { error: "Ndodhi një gabim gjatë analizës së shënimeve." },
      { status: 500 }
    );
  }
}
