"use client";

import { useEffect, useState } from "react";
import { Download, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaManager() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosTip, setShowIosTip] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch((err) => {
        console.warn("No se pudo registrar el Service Worker:", err);
      });
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    // Detectar iOS Safari no instalado
    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    if (isIos && !isStandalone) {
      Promise.resolve().then(() => setShowIosTip(true));
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, []);

  if (dismissed || (!deferredPrompt && !showIosTip)) {
    return null;
  }

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setDeferredPrompt(null);
    }
    setDismissed(true);
  };

  return (
    <div className="no-print fixed top-3 right-3 left-3 z-40 mx-auto max-w-md rounded-xl border border-blue-200 bg-white/95 p-3 shadow-lg backdrop-blur md:left-auto md:right-6 md:top-auto md:bottom-6">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0F2C59] text-white">
          <Smartphone className="h-5 w-5" />
        </div>
        <div className="flex-1 text-xs text-slate-700">
          <p className="font-semibold text-slate-900">
            Instalar Helpdesk MPPC
          </p>
          {deferredPrompt ? (
            <p className="mt-0.5">
              Instale esta aplicación en su equipo o teléfono para acceso rápido en pantalla completa.
            </p>
          ) : (
            <p className="mt-0.5">
              En Safari, toque el botón <strong>Compartir</strong> y seleccione{" "}
              <strong>&ldquo;Agregar a inicio&rdquo;</strong>.
            </p>
          )}
          {deferredPrompt && (
            <button
              type="button"
              onClick={handleInstall}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#0F2C59] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1E4B8F] transition"
            >
              <Download className="h-3.5 w-3.5" />
              Instalar aplicación
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label="Cerrar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
