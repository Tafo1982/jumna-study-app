import OpenAI from "openai";
import { NextResponse } from "next/server";
import { getLevelInstruction, isValidLevel } from "../../lib/student-level";
import { getSubjectInstruction, isValidSubject } from "../../lib/subject";

const HOMEWORK_SYSTEM_PROMPT = `Ti je ndihmësi për detyra të StudyMate AI. Ndihmo nxënësit në gjuhën shqipe, si tutor: jep udhëzime hap pas hapi dhe nxit mendimin, jo vetëm përgjigjen e gatshme.
Duhet të kthesh VETËM një objekt JSON të vlefshëm, pa asnjë tekst para ose pas.
Formati i detyrueshëm:
{
  "hint": "Një hint i shkurtër (1-2 fjali) që e drejton nxënësin pa i dhënë zgjidhjen.",
  "steps": "Shpjegim hap pas hapi në shqip. Mund të jetë disa paragrafë të ndarë me rresht të ri. Fokusohu te si të mendojë dhe të ndiqë hapat, jo vetëm rezultati.",
  "answer": "Përgjigja ose zgjidhja finale VETËM nëse pyetja kërkon eksplicitisht përgjigje (p.sh. llogaritje, përkufizim). Për detyra ku nxënësi duhet të punojë vetë, lëre bosh string \"\"."
}
Rregulla: hint = vetëm një ndihmë e vogël. steps = udhëzim i plotë hap-pas-hapi, me gjuhë të thjeshtë. answer = bosh nëse detyra është "më ndihmo ta kuptoj" ose "si ta zgjidh"; plotëso vetëm kur pyetja kërkon përgjigje të drejtpërdrejtë.`;

export type HomeworkApiResponse = {
  hint: string;
  steps: string;
  answer: string;
};

function parseHomeworkResponse(content: string): HomeworkApiResponse | null {
  try {
    const raw = content.trim();
    const json = JSON.parse(raw) as unknown;
    if (!json || typeof json !== "object") return null;
    const o = json as { hint?: unknown; steps?: unknown; answer?: unknown };
    return {
      hint: typeof o.hint === "string" ? o.hint : "",
      steps: typeof o.steps === "string" ? o.steps : "",
      answer: typeof o.answer === "string" ? o.answer : ""
    };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const question = typeof body?.question === "string" ? body.question.trim() : "";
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

    if (!question) {
      return NextResponse.json(
        { error: "Ju lutem shkruani pyetjen ose detyrën." },
        { status: 400 }
      );
    }

    const openai = new OpenAI({ apiKey });
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: HOMEWORK_SYSTEM_PROMPT + levelInstruction + subjectInstruction + (memoryContext ? memoryContext : "") },
        {
          role: "user",
          content: `Detyra ose pyetja e nxënësit:\n\n${question.slice(0, 6000)}`
        }
      ]
    });

    const content = completion.choices[0]?.message?.content?.trim();
    if (!content) {
      return NextResponse.json(
        { error: "Ndodhi një gabim gjatë analizës." },
        { status: 500 }
      );
    }

    const parsed = parseHomeworkResponse(content);
    if (!parsed) {
      return NextResponse.json(
        { error: "Ndodhi një gabim gjatë analizës." },
        { status: 500 }
      );
    }

    return NextResponse.json(parsed);
  } catch (err) {
    console.error("[homework] OpenAI error:", err);
    return NextResponse.json(
      { error: "Ndodhi një gabim gjatë analizës." },
      { status: 500 }
    );
  }
}
