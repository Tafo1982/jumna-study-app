import OpenAI from "openai";
import { NextResponse } from "next/server";
import { getLevelInstruction, isValidLevel } from "../../lib/student-level";
import { getSubjectInstruction, isValidSubject } from "../../lib/subject";

type ScanAction = "explain" | "summarize" | "keypoints" | "quiz";

function getInstruction(action: ScanAction): string {
  switch (action) {
    case "summarize":
      return "Lexo tekstin në këtë faqe dhe përmbledhe në disa fjali të qarta për një nxënës.";
    case "keypoints":
      return "Lexo tekstin në këtë faqe dhe nxirr pikat kryesore si listë me pika të shkurtra, në gjuhën shqipe.";
    case "quiz":
      return "Lexo tekstin në këtë faqe dhe krijo 3–5 pyetje kuizi me alternativa (A, B, C). Pastaj trego cilat janë përgjigjet e sakta.";
    case "explain":
    default:
      return "Lexo tekstin në këtë faqe dhe shpjegoje me gjuhë të thjeshtë, sikur t’ia shpjegosh një nxënësi që po përgatitet për provim.";
  }
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey?.trim()) {
      return NextResponse.json(
        { error: "OpenAI API key mungon në konfigurim të serverit." },
        { status: 503 }
      );
    }

    const body = await request.json();
    const imageData = typeof body?.imageData === "string" ? body.imageData : "";
    const actionRaw = typeof body?.action === "string" ? body.action : "explain";
    const level = body?.level;
    const levelInstruction = getLevelInstruction(isValidLevel(level) ? level : null);
    const subject = body?.subject;
    const subjectInstruction = getSubjectInstruction(isValidSubject(subject) ? subject : null);
    const memoryContext = typeof body?.memoryContext === "string" ? body.memoryContext.trim() : "";

    if (!imageData) {
      return NextResponse.json(
        { error: "Nuk u mor asnjë imazh. Ju lutem ngarkoni një foto të faqes." },
        { status: 400 }
      );
    }

    const action: ScanAction = ["explain", "summarize", "keypoints", "quiz"].includes(
      actionRaw
    )
      ? (actionRaw as ScanAction)
      : "explain";

    const dataUrl =
      imageData.startsWith("data:")
        ? imageData
        : `data:image/jpeg;base64,${imageData}`;

    const openai = new OpenAI({ apiKey });

    const instruction = getInstruction(action);

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "Ti je StudyMate AI, një asistent studimi për nxënës. Lexo tekstin nga imazhet dhe ndihmo në mënyrë të qartë dhe në gjuhën shqipe. Mos shpik përmbajtje që nuk shihet."
            + levelInstruction
            + subjectInstruction
            + (memoryContext ? memoryContext : "")
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: instruction
            },
            {
              type: "image_url",
              image_url: dataUrl
            }
          ]
        }
      ]
    });

    const reply =
      completion.choices[0]?.message?.content?.toString().trim() ||
      "Nuk arrita të lexoj tekstin nga imazhi. Provo me një foto më të qartë.";

    return NextResponse.json({ reply });
  } catch (err) {
    console.error("[scan] OpenAI error:", err);
    return NextResponse.json(
      { error: "Ndodhi një gabim gjatë analizës së imazhit." },
      { status: 500 }
    );
  }
}

