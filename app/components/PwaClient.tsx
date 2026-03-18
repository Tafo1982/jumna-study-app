"use client";

import { useEffect, useMemo, useState } from "react";

type DeferredPrompt = any;

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  // Android/Chrome
  const displayMode = window.matchMedia?.("(display-mode: standalone)")?.matches;
  // iOS Safari (legacy)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const iOSStandalone = (window.navigator as any)?.standalone === true;
  return !!displayMode || !!iOSStandalone;
}

function isIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/i.test(navigator.userAgent);
}

export function PwaClient() {
  const [deferredPrompt, setDeferredPrompt] = useState<DeferredPrompt | null>(null);
  const [showInstall, setShowInstall] = useState(false);

  const standalone = useMemo(() => isStandalone(), []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Register the service worker for offline support.
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .catch(() => {
          // Avoid console noise; offline will just be less capable.
        });
    }

    // Install prompt (Android/Chrome).
    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const promptEvent = e as any;
      setDeferredPrompt(promptEvent);
      setShowInstall(true);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
  }, []);

  const canShow = showInstall && !!deferredPrompt && !standalone && !isIOS();

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const choice = await (deferredPrompt as any).userChoice;
      void choice;
    } catch {
      // ignore
    } finally {
      setShowInstall(false);
      setDeferredPrompt(null);
    }
  };

  if (!canShow) return null;

  return (
    <div
      className="fixed bottom-4 left-0 right-0 z-50 flex justify-center px-3"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0px)" }}
    >
      <button
        type="button"
        onClick={handleInstall}
        className="btn-glass inline-flex items-center justify-center rounded-full border border-violet-500/40 bg-white/5 px-4 py-2 text-xs font-medium text-violet-50/90 backdrop-blur-xl shadow-[0_10px_30px_rgba(129,140,248,0.35)]"
      >
        Instalo aplikacionin
      </button>
    </div>
  );
}

