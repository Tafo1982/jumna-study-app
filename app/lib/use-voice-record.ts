"use client";

import { useCallback, useRef, useState } from "react";

export type UseVoiceRecordOptions = {
  onTranscribed?: (text: string) => void;
  onError?: (message: string) => void;
};

export function useVoiceRecord(options: UseVoiceRecordOptions = {}) {
  const [isRecording, setIsRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (blob.size < 100) {
          setError("Incizimi ishte shumë i shkurtër. Provo përsëri.");
          setTranscribing(false);
          return;
        }
        setTranscribing(true);
        try {
          const formData = new FormData();
          formData.append("file", blob, "audio.webm");
          const res = await fetch("/api/transcribe", {
            method: "POST",
            body: formData
          });
          const data = await res.json().catch(() => ({}));
          const text = typeof data?.text === "string" ? data.text.trim() : "";
          if (res.ok && text) {
            options.onTranscribed?.(text);
            setError(null);
          } else {
            const msg = (data?.error as string) ?? "Nuk u kuptua audio.";
            setError(msg);
            options.onError?.(msg);
          }
        } catch {
          setError("Gabim gjatë incizimit.");
          options.onError?.("Gabim gjatë incizimit.");
        } finally {
          setTranscribing(false);
        }
      };
      recorder.start(200);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch (e) {
      setError("Mikrofoni nuk është i disponueshëm. Jep leje për mikrofon.");
      options.onError?.("Mikrofoni nuk është i disponueshëm.");
    }
  }, [options]);

  const stopRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
      mediaRecorderRef.current = null;
      setIsRecording(false);
    }
  }, []);

  return { isRecording, transcribing, error, startRecording, stopRecording };
}
