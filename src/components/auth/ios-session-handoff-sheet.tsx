"use client";

import React, { useEffect, useRef } from "react";
import { Activity, X } from "lucide-react";

import { DEFAULT_LOCALE, resolveLocaleCode, type LocaleCode } from "@/i18n";
import { playCopy } from "../google-play-copy";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { type RuntimePhraseKey } from "@/components/resonance/runtime-phrases";
import { useRuntimePhraseResolver } from "@/components/resonance/runtime-phrases-provider";
import { PRODUCTION_HOSTNAMES } from "@/lib/analytics/google-analytics";
import {
  SESSION_END_CAMPAIGN_TOKEN,
  createGooglePlayDestination,
  type StorePlatform,
  createAppStoreAnalyticsParams,
  createAppStoreDestination,
} from "@/lib/app-store-attribution";

const APP_STORE_PROVIDER_TOKEN =
  process.env.NEXT_PUBLIC_APP_STORE_PROVIDER_TOKEN;

type AppStoreEventName = "app_store_click" | "app_store_promotion_view";
type Gtag = (
  command: "event",
  name: AppStoreEventName,
  params: Record<string, string | boolean>,
) => void;

function getGtag(): Gtag | undefined {
  if (typeof window === "undefined") return undefined;
  if (!PRODUCTION_HOSTNAMES.has(window.location.hostname)) return undefined;

  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  return typeof gtag === "function" ? gtag : undefined;
}

function trackSessionEndAppStoreEvent(name: AppStoreEventName, destination: string) {
  const gtag = getGtag();
  if (!gtag) return;

  const currentUrl = new URL(window.location.href);
  gtag(
    "event",
    name,
    createAppStoreAnalyticsParams({
      currentUrl,
      destination,
      variant: "session_end",
    }),
  );
}

interface HandoffCopy {
  dialogLabel: string;
  headline: string;
  body: string;
  cta: string;
  dismiss: string;
}

const HANDOFF_COPY: Record<LocaleCode, HandoffCopy> = {
  "en-US": {
    dialogLabel: "Continue in the iPhone app",
    headline: "Take your practice offline",
    body: "Use the free iPhone app for full-screen breathing with haptics, gentle sound, and offline sessions—no account needed.",
    cta: "Get the free iPhone app",
    dismiss: "Not now",
  },
  "es-ES": {
    dialogLabel: "Continuar en la app para iPhone",
    headline: "Lleva tu práctica sin conexión",
    body: "Usa la app gratuita para iPhone con sesiones a pantalla completa, vibración suave y audio sin conexión, sin crear cuenta.",
    cta: "Descargar la app gratis para iPhone",
    dismiss: "Ahora no",
  },
  "pt-BR": {
    dialogLabel: "Continuar no app para iPhone",
    headline: "Leve sua prática offline",
    body: "Use o app gratuito para iPhone com sessões em tela cheia, vibração suave e som offline—sem precisar criar conta.",
    cta: "Baixar o app grátis para iPhone",
    dismiss: "Agora não",
  },
  "fr-FR": {
    dialogLabel: "Continuer dans l’app iPhone",
    headline: "Poursuivez hors ligne",
    body: "Profitez de l’app iPhone gratuite : séances en plein écran, vibrations douces et audio hors ligne, sans créer de compte.",
    cta: "Télécharger l’app iPhone gratuite",
    dismiss: "Plus tard",
  },
  "de-DE": {
    dialogLabel: "In der iPhone-App fortfahren",
    headline: "Übe auch offline weiter",
    body: "Hol dir die kostenlose iPhone-App für Vollbild-Sitzungen mit Haptik, sanftem Ton und Offline-Nutzung – ganz ohne Konto.",
    cta: "Kostenlose iPhone-App laden",
    dismiss: "Nicht jetzt",
  },
  "ja-JP": {
    dialogLabel: "iPhone アプリで続ける",
    headline: "オフラインでも呼吸を続けよう",
    body: "無料の iPhone アプリなら、全画面表示・触覚ガイド・穏やかな音でオフラインでも練習できます。アカウント登録は不要です。",
    cta: "無料の iPhone アプリを入手",
    dismiss: "今はしない",
  },
  "it-IT": {
    dialogLabel: "Continua nell’app per iPhone",
    headline: "Continua la pratica offline",
    body: "Usa l’app gratuita per iPhone con sessioni a schermo intero, feedback aptico e audio offline, senza creare un account.",
    cta: "Scarica l’app gratuita per iPhone",
    dismiss: "Non ora",
  },
  "nl-NL": {
    dialogLabel: "Ga verder in de iPhone-app",
    headline: "Oefen ook offline verder",
    body: "Gebruik de gratis iPhone-app voor sessies op volledig scherm met haptiek, zacht geluid en offline gebruik—zonder account.",
    cta: "Download de gratis iPhone-app",
    dismiss: "Niet nu",
  },
  "pl-PL": {
    dialogLabel: "Kontynuuj w aplikacji na iPhone’a",
    headline: "Ćwicz także offline",
    body: "Pobierz darmową aplikację na iPhone’a z pełnoekranowymi sesjami, delikatnymi wibracjami i dźwiękiem offline—bez zakładania konta.",
    cta: "Pobierz darmową aplikację na iPhone’a",
    dismiss: "Nie teraz",
  },
  "sv-SE": {
    dialogLabel: "Fortsätt i iPhone-appen",
    headline: "Fortsätt öva offline",
    body: "Använd den kostnadsfria iPhone-appen för helskärmssessioner med haptik, mjukt ljud och offline-läge—helt utan konto.",
    cta: "Hämta gratis iPhone-app",
    dismiss: "Inte nu",
  },
};

interface MobileSessionHandoffSheetProps {
  store: StorePlatform;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionMode: string;
  sessionSeconds: number;
  accentColor?: string;
  sessionsCompleted: number;
  locale?: string;
}

const PREFIX = "cih";

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

export function MobileSessionHandoffSheet({
  store,
  open,
  onOpenChange,
  sessionMode,
  sessionSeconds,
  accentColor = "#f6743b",
  sessionsCompleted,
  locale = "en",
}: MobileSessionHandoffSheetProps) {
  const hasTrackedOpen = useRef(false);
  const phrases = useRuntimePhraseResolver(locale);
  const t = (key: RuntimePhraseKey, vars?: Record<string, string | number>) =>
    phrases.resolve(key, vars).text;

  const resolvedLocale = resolveLocaleCode(locale) ?? DEFAULT_LOCALE;
  const play = playCopy[resolvedLocale];
  const base = HANDOFF_COPY[resolvedLocale];
  const copy = store === "android"
    ? { ...base, dialogLabel: play.badgeAlt, body: play.handoffBody, cta: play.badgeAlt }
    : base;

  const currentHref =
    typeof window !== "undefined"
      ? window.location.href
      : "https://deepbreathingexercises.com/";
  const appStoreHref = store === "android"
    ? createGooglePlayDestination("session_end", resolvedLocale)
    : createAppStoreDestination({
    currentUrl: new URL(currentHref),
    providerToken: APP_STORE_PROVIDER_TOKEN,
    campaignToken: SESSION_END_CAMPAIGN_TOKEN,
  });

  useEffect(() => {
    if (!open) {
      hasTrackedOpen.current = false;
      return;
    }
    if (hasTrackedOpen.current) return;
    hasTrackedOpen.current = true;
    trackSessionEndAppStoreEvent("app_store_promotion_view", appStoreHref);
  }, [open, appStoreHref]);

  const handleClose = () => onOpenChange(false);

  const handleAppStoreClick = () => {
    if (!hasTrackedOpen.current) {
      hasTrackedOpen.current = true;
      trackSessionEndAppStoreEvent("app_store_promotion_view", appStoreHref);
    }
    trackSessionEndAppStoreEvent("app_store_click", appStoreHref);
  };

  const sessionCount =
    sessionsCompleted > 0
      ? t(
          sessionsCompleted === 1
            ? "auth.session_count"
            : "auth.sessions_count",
          { n: sessionsCompleted },
        )
      : null;
  const circumference = 100.53;

  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && handleClose()}>
      <SheetContent
        side="bottom"
        className="inset-0 flex items-center justify-center border-0 bg-transparent p-4 shadow-none outline-none"
      >
        <style>{CSS}</style>
        <div
          className={`${PREFIX}-sheet`}
          role="dialog"
          aria-label={copy.dialogLabel}
        >
          <button
            className={`${PREFIX}-x`}
            onClick={handleClose}
            aria-label={t("ui.close")}
          >
            <X size={17} />
          </button>

          <div className={`${PREFIX}-card`}>
            <div className={`${PREFIX}-ring-wrap`}>
              <svg
                viewBox="0 0 40 40"
                className={`${PREFIX}-svg`}
                aria-hidden="true"
              >
                <circle
                  cx="20"
                  cy="20"
                  r="16"
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="2.5"
                />
                <circle
                  cx="20"
                  cy="20"
                  r="16"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth="2.5"
                  strokeDasharray={`${circumference} ${circumference}`}
                  strokeDashoffset="0"
                  strokeLinecap="round"
                  transform="rotate(-90 20 20)"
                />
              </svg>
              <Activity
                size={13}
                className={`${PREFIX}-glyph`}
                style={{ color: accentColor }}
              />
            </div>
            <div className={`${PREFIX}-card-text`}>
              <div className={`${PREFIX}-eyebrow`}>
                ✓ {t("session.complete")}
              </div>
              <div className={`${PREFIX}-mode`}>{sessionMode}</div>
              <div className={`${PREFIX}-meta`}>
                <span className={`${PREFIX}-dur`}>
                  {formatDuration(sessionSeconds)}
                </span>
                <span className={`${PREFIX}-dot`} aria-hidden="true">
                  ·
                </span>
                <span>{t("auth.just_now")}</span>
              </div>
              {sessionCount ? (
                <p className={`${PREFIX}-stats`}>{sessionCount}</p>
              ) : null}
            </div>
          </div>

          <h2 className={`${PREFIX}-title`}>{copy.headline}</h2>
          <p className={`${PREFIX}-sub`}>{copy.body}</p>

          <a
            href={appStoreHref}
            target="_blank"
            rel="noreferrer"
            onClick={handleAppStoreClick}
            className={`${PREFIX}-cta`}
          >
            {store === "ios" && (
              <span className={`${PREFIX}-apple-logo`} aria-hidden="true"></span>
            )}
            <span>{copy.cta}</span>
          </a>

          <button
            type="button"
            className={`${PREFIX}-dismiss`}
            onClick={handleClose}
          >
            {copy.dismiss}
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

const CSS = `
.${PREFIX}-sheet{--cream:#fbeede;--cream-80:rgba(251,238,222,.82);--cream-58:rgba(251,238,222,.58);--cream-40:rgba(251,238,222,.40);--line:rgba(255,255,255,.10);--ease:cubic-bezier(.22,1,.36,1);position:relative;width:min(362px,calc(100vw - 32px));background:rgba(44,29,20,.72);-webkit-backdrop-filter:blur(28px) saturate(1.2);backdrop-filter:blur(28px) saturate(1.2);border:1px solid var(--line);border-radius:30px;color:var(--cream);padding:44px 28px 22px;font-family:var(--font-sans),"Inter",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;box-shadow:0 36px 90px -20px rgba(0,0,0,.6),0 0 50px rgba(255,133,158,.14),inset 0 1px 0 rgba(255,255,255,.07)}
.${PREFIX}-x{position:absolute;top:14px;right:16px;width:28px;height:28px;border:0;background:none;color:var(--cream-40);cursor:pointer;display:flex;align-items:center;justify-content:center;border-radius:50%;transition:color .2s,background .2s}.${PREFIX}-x:hover{color:var(--cream-80);background:rgba(255,255,255,.08)}
.${PREFIX}-card{display:flex;align-items:center;gap:14px;background:rgba(29,19,13,.55);border:1px solid var(--line);border-radius:18px;padding:14px 16px;margin:0 0 20px}.${PREFIX}-ring-wrap{position:relative;width:44px;height:44px;flex:none;display:flex;align-items:center;justify-content:center}.${PREFIX}-svg{position:absolute;inset:0;width:44px;height:44px}.${PREFIX}-glyph{position:relative;z-index:1}.${PREFIX}-card-text{flex:1;min-width:0}.${PREFIX}-eyebrow{font-size:10px;font-weight:700;letter-spacing:.1em;color:var(--cream-40);margin:0 0 3px}.${PREFIX}-mode{font-size:15px;font-weight:600;color:var(--cream);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2}.${PREFIX}-meta{display:flex;align-items:center;gap:5px;font-size:12px;color:var(--cream-58);margin-top:4px}.${PREFIX}-dur{font-variant-numeric:tabular-nums;font-weight:500}.${PREFIX}-dot{opacity:.5}
.${PREFIX}-title{font-size:23px;font-weight:600;letter-spacing:-.015em;line-height:1.14;margin:0 0 9px;color:var(--cream);text-wrap:balance}.${PREFIX}-stats{font-size:11px;line-height:1.3;font-weight:400;font-variant-numeric:tabular-nums;color:var(--cream-40);margin:4px 0 0}.${PREFIX}-sub{font-size:14px;line-height:1.55;color:var(--cream-58);margin:0 0 27px;text-wrap:pretty}
.${PREFIX}-cta{width:100%;min-height:54px;border-radius:999px;border:0;cursor:pointer;background:#050505;color:#fff;font-family:inherit;font-size:15px;font-weight:600;text-decoration:none;display:flex;align-items:center;justify-content:center;gap:10px;padding:0 20px;transition:transform .18s var(--ease),box-shadow .2s,filter .2s}.${PREFIX}-cta:hover{filter:brightness(1.12);transform:translateY(-1px);box-shadow:0 10px 24px -10px rgba(0,0,0,.6)}.${PREFIX}-apple-logo{font-size:21px;line-height:1}
.${PREFIX}-dismiss{display:block;width:100%;text-align:center;background:none;border:0;cursor:pointer;font-family:inherit;font-size:13px;color:var(--cream-58);margin-top:14px;padding:6px 0}.${PREFIX}-dismiss:hover{color:var(--cream)}
`;
