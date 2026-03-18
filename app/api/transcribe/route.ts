import OpenAI, { toFile } from "openai";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY ?? "";
    if (!apiKey.trim()) {
      return NextResponse.json(
        { error: "OpenAI API key mungon" },
        { status: 503 }
      );
    }

    const formData = await request.formData();
    const part = formData.get("file") ?? formData.get("audio");
    if (!part || typeof part === "string") {
      return NextResponse.json(
        { error: "Nuk u gjet audio" },
        { status: 400 }
      );
    }

    const blob = part instanceof Blob ? part : await (part as { blob?: () => Promise<Blob> }).blob?.();
    if (!blob || !(blob instanceof Blob)) {
      return NextResponse.json(
        { error: "Nuk u gjet audio" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await blob.arrayBuffer());
    const mime = blob.type || "audio/webm";
    const ext = mime.includes("webm") ? "webm" : mime.includes("wav") ? "wav" : "webm";
    const fileForApi = await toFile(buffer, `audio.${ext}`, { type: mime });

    const openai = new OpenAI({ apiKey });
    const transcription = await openai.audio.transcriptions.create({
      file: fileForApi,
      model: "gpt-4o-mini-transcribe"
    });

    const text = typeof transcription?.text === "string" ? transcription.text.trim() : "";
    return NextResponse.json({ text: text || "" });
  } catch (err) {
    console.error("[transcribe] OpenAI error:", err);
    return NextResponse.json(
      { error: "Gabim gjatë transkriptimit" },
      { status: 500 }
    );
  }
}
