"use client";

// "Ana ekrana ekle" şeridi.
//
// Android (Chrome / Samsung Internet): tarayıcının `beforeinstallprompt` olayı yakalanır,
// butona basınca tarayıcının kendi yükleme penceresi açılır.
// iPhone / iPad: Apple programla yüklemeye izin vermiyor; butona basınca "Paylaş →
// Ana Ekrana Ekle" adımları gösterilir.
//
// Uygulama zaten ana ekrandan açılmışsa (standalone) HİÇ görünmez: ana ekrana eklemiş
// ~1000 kullanıcı bir şey fark etmemeli. Kapatan kişiye KAPATMA_GUN gün tekrar gösterilmez.

import { useEffect, useState } from "react";
import { analytics } from "@/lib/analytics";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

declare global {
  interface Window {
    // layout.tsx'teki erken dinleyici olayı buraya koyar (React yüklenmeden önce de gelebilir).
    __kurulumOlayi?: BeforeInstallPromptEvent | null;
  }
}

const ANAHTAR = "kurulum-seridi-kapatildi";
const KAPATMA_GUN = 14;
const GECIKME_MS = 1500;

function anaEkrandanAcildi(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function iosMu(): boolean {
  const ua = navigator.userAgent;
  // iPadOS 13+ kendini Mac olarak tanıtır; dokunmatik ekranla ayırt edilir.
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function yakindaKapatildi(): boolean {
  try {
    const t = Number(window.localStorage.getItem(ANAHTAR));
    return t > 0 && Date.now() - t < KAPATMA_GUN * 86400000;
  } catch {
    return false;
  }
}

export default function InstallBanner() {
  const [olay, setOlay] = useState<BeforeInstallPromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [gizli, setGizli] = useState(true);
  const [adimlar, setAdimlar] = useState(false);

  useEffect(() => {
    if (anaEkrandanAcildi() || yakindaKapatildi()) return;

    const yakala = () => {
      if (window.__kurulumOlayi) {
        setOlay(window.__kurulumOlayi);
        setGizli(false);
      }
    };
    const kuruldu = () => {
      analytics.installPrompt("installed");
      setGizli(true);
    };

    window.addEventListener("kurulum-hazir", yakala);
    window.addEventListener("appinstalled", kuruldu);

    // Şerit sayfa açılır açılmaz değil, kısa bir süre sonra çıkar: önce arama görünsün.
    const zamanlayici = window.setTimeout(() => {
      yakala(); // olay React'ten önce geldiyse
      if (iosMu()) {
        setIos(true);
        setGizli(false);
      }
    }, GECIKME_MS);
    return () => {
      window.clearTimeout(zamanlayici);
      window.removeEventListener("kurulum-hazir", yakala);
      window.removeEventListener("appinstalled", kuruldu);
    };
  }, []);

  if (gizli || (!olay && !ios)) return null;

  const kapat = () => {
    analytics.installPrompt("dismiss");
    try { window.localStorage.setItem(ANAHTAR, String(Date.now())); } catch {}
    setGizli(true);
  };

  const ekle = async () => {
    if (olay) {
      analytics.installPrompt("click");
      await olay.prompt();
      const { outcome } = await olay.userChoice;
      analytics.installPrompt(outcome === "accepted" ? "accepted" : "declined");
      // Olay tek kullanımlık; reddedildiyse bir süre tekrar sorma.
      window.__kurulumOlayi = null;
      setOlay(null);
      if (outcome === "accepted") setGizli(true);
      else kapat();
      return;
    }
    analytics.installPrompt("ios_steps");
    setAdimlar(true);
  };

  return (
    <div
      role="region"
      aria-label="Ana ekrana ekle"
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pointer-events-none"
    >
      <div className="pointer-events-auto max-w-2xl mx-auto bg-white border border-gray-200 rounded-2xl shadow-lg p-3">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon-192.png" alt="" width={40} height={40} className="rounded-xl shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-gray-800">Ürün Ara&apos;yı ana ekrana ekle</p>
            <p className="text-xs text-gray-500">Tek dokunuşla aç, her seferinde adres yazma.</p>
          </div>
          <button
            onClick={ekle}
            className="px-3 py-2 bg-blue-600 text-white text-sm font-semibold rounded-xl shrink-0
                       active:scale-95 transition-transform"
          >
            Ekle
          </button>
          <button
            onClick={kapat}
            aria-label="Kapat"
            className="w-8 h-8 flex items-center justify-center text-gray-400 text-xl shrink-0
                       active:scale-95 transition-transform"
          >
            ×
          </button>
        </div>

        {adimlar && (
          <ol className="mt-3 pt-3 border-t border-gray-100 space-y-1.5 text-sm text-gray-700 list-decimal list-inside">
            <li>
              Ekranın altındaki <strong>Paylaş</strong> simgesine dokun
              <span aria-hidden="true"> (kare içinden çıkan ok)</span>.
            </li>
            <li>
              Listeyi aşağı kaydır, <strong>Ana Ekrana Ekle</strong>&apos;yi seç.
            </li>
            <li>
              Sağ üstteki <strong>Ekle</strong>&apos;ye dokun.
            </li>
          </ol>
        )}
      </div>
    </div>
  );
}
