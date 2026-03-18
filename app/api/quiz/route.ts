import OpenAI from "openai";
import { NextResponse } from "next/server";
import { getLevelInstruction, isValidLevel } from "../../lib/student-level";
import { getSubjectInstruction, isValidSubject } from "../../lib/subject";

const QUIZ_SYSTEM_PROMPT = `Ti je ndihmësi i kuizeve për StudyMate AI. Krijo kuize edukative në gjuhën shqipe, të përshtatshme për nxënës.
Duhet të kthesh VETËM një objekt JSON të vlefshëm, pa asnjë tekst para ose pas.
Formati i detyrueshëm:
{
  "questions": [
    {
      "text": "Teksti i pyetjes?",
      "options": ["Alternativa A", "Alternativa B", "Alternativa C", "Alternativa D"],
      "correctIndex": 0,
      "explanation": "Shpjegim i shkurtër në shqip përse kjo përgjigje është e saktë."
    }
  ]
}
Rregulla: correctIndex është indeksi i përgjigjes së saktë (0, 1, 2 ose 3). Jep 3 deri 5 pyetje. Çdo pyetje 3 ose 4 alternativa. explanation duhet të jetë 1-2 fjali.`;

export type QuizQuestionFromApi = {
  text: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type QuizApiResponse = {
  questions: QuizQuestionFromApi[];
};

function parseQuizResponse(content: string): QuizApiResponse | null {
  try {
    const raw = content.trim();
    const json = JSON.parse(raw) as unknown;
    if (!json || typeof json !== "object" || !Array.isArray((json as { questions?: unknown }).questions))
      return null;
    const questions = (json as { questions: unknown[] }).questions
      .filter(
        (q: unknown) =>
          q &&
          typeof q === "object" &&
          typeof (q as { text?: unknown }).text === "string" &&
          Array.isArray((q as { options?: unknown }).options) &&
          typeof (q as { correctIndex?: unknown }).correctIndex === "number" &&
          typeof (q as { explanation?: unknown }).explanation === "string"
      )
      .map((q: unknown) => {
        const x = q as { text: string; options: string[]; correctIndex: number; explanation: string };
        return {
          text: x.text,
          options: x.options.slice(0, 4),
          correctIndex: Math.max(0, Math.min(x.correctIndex, x.options.length - 1)),
          explanation: x.explanation
        };
      });
    if (questions.length === 0) return null;
    return { questions };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const topic = typeof body?.topic === "string" ? body.topic.trim() : "";
    const apiKey = process.env.OPENAI_API_KEY || "";
    const level = body?.level;
    const levelInstruction = getLevelInstruction(isValidLevel(level) ? level : null);
    const subject = body?.subject;
    const subjectInstruction = getSubjectInstruction(isValidSubject(subject) ? subject : null);
    const memoryContext = typeof body?.memoryContext === "string" ? body.memoryContext.trim() : "";

    if (!apiKey) {
      return NextResponse.json(
        { error: "OpenAI API key mungon. Vendose në Cilësimet dhe ruaje." },
        { status: 503 }
      );
    }

    if (!topic) {
      return NextResponse.json(
        { error: "Ju lutem shkruani një temë." },
        { status: 400 }
      );
    }

    const openai = new OpenAI({ apiKey });
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: QUIZ_SYSTEM_PROMPT + levelInstruction + subjectInstruction + (memoryContext ? memoryContext : "") },
        {
          role: "user",
          content: `Krijo një kuiz me 3 deri 5 pyetje për këtë temë ose përmbajtje (të gjitha në shqip):\n\n${topic.slice(0, 4000)}`
        }
      ]
    });

    const content = completion.choices[0]?.message?.content?.trim();
    if (!content) {
      return NextResponse.json(
        { error: "Ndodhi një gabim gjatë krijimit të kuizit." },
        { status: 500 }
      );
    }

    const parsed = parseQuizResponse(content);
    if (!parsed || parsed.questions.length === 0) {
      return NextResponse.json(
        { error: "Ndodhi një gabim gjatë krijimit të kuizit." },
        { status: 500 }
      );
    }

    return NextResponse.json(parsed);
  } catch (err) {
    console.error("[quiz] OpenAI error:", err);
    return NextResponse.json(
      { error: "Ndodhi një gabim gjatë krijimit të kuizit." },
      { status: 500 }
    );
  }
}
