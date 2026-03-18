"use client";

import React from "react";
import { useVoiceRecord } from "../lib/use-voice-record";

type VoiceInputButtonProps = {
  onTranscribed: (text: string) => void;
  disabled?: boolean;
  className?: string;
};

export function VoiceInputButton({
  onTranscribed,
  disabled = false,
  className = ""
}: VoiceInputButtonProps) {
  const { isRecording, transcribing, error, startRecording, stopRecording } =
    useVoiceRecord({
      onTranscribed,
      onError: () => {}
    });

  const busy = isRecording || transcribing;

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={isRecording ? stopRecording : startRecording}
          disabled={disabled || transcribing}
          title={isRecording ? "Ndal incizimin" : "Fillo incizimin me zë"}
          className={
            className ||
            "btn-glass inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-violet-500/50 bg-slate-900/80 text-lg text-violet-100 hover:bg-violet-500/20 disabled:opacity-50"
          }
        >
          {transcribing ? (
            <span className="animate-pulse text-sm">⋯</span>
          ) : isRecording ? (
            <span className="text-red-300" title="Ndal">⏹</span>
          ) : (
            "🎤"
          )}
        </button>
        {isRecording && (
          <button
            type="button"
            onClick={stopRecording}
            className="rounded-full border border-red-500/50 bg-red-950/30 px-3 py-1.5 text-[11px] font-medium text-red-200 hover:bg-red-900/40"
          >
            Ndal
          </button>
        )}
      </div>
      {(isRecording || transcribing) && (
        <span className="text-[10px] text-violet-200/90">
          {isRecording ? "Duke incizuar..." : "Duke transkriptuar..."}
        </span>
      )}
      {error && (
        <p className="max-w-[140px] text-center text-[10px] text-red-300">{error}</p>
      )}
    </div>
  );
}
