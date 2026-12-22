"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore, type MouseEvent } from "react";
import { usePathname } from "next/navigation";

import { getLocaleFromPathname, type LocaleCode } from "@/i18n";
import {
  type AppStorePromotionVariant,
  LIVE_LOCALIZED_APP_STORE_LOCALES,
  createAppStoreAnalyticsParams,
  createAppStoreDestination,
  getAppStoreBadgeUrl,
  createGooglePlayDestination,
  getGooglePlayBadgeUrl,
  isGooglePlayLive,
  isAndroidWebVisitor,
  isIosSafariWebVisitor,
  isAppStorePromotionEnabledForLocale,
} from "@/lib/app-store-attribution";
import { playCopy } from "./google-play-copy";
import { PRODUCTION_HOSTNAMES } from "@/lib/analytics/google-analytics";

export { LIVE_LOCALIZED_APP_STORE_LOCALES, isAppStorePromotionEnabledForLocale };

const APP_STORE_PROVIDER_TOKEN =
  process.env.NEXT_PUBLIC_APP_STORE_PROVIDER_TOKEN;

type AppStoreEventName = "app_store_click" | "app_store_promotion_view";
type Gtag = (
  command: "event",
  name: AppStoreEventName,
  params: Record<string, string | boolean>,
) => void;

function getGtag() {
  if (typeof window === "undefined") return undefined;
  if (!PRODUCTION_HOSTNAMES.has(window.location.hostname)) return undefined;

  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  return typeof gtag === "function" ? gtag : undefined;
}

function trackAppStoreEvent(
  name: AppStoreEventName,
  variant: AppStorePromotionVariant,
  destination: string,
) {
  const gtag = getGtag();
  if (!gtag) return;

  const currentUrl = new URL(window.location.href);
  gtag(
    "event",
    name,
    createAppStoreAnalyticsParams({ currentUrl, destination, variant }),
  );
}

type AppStoreBannerVariant = Exclude<AppStorePromotionVariant, "session_end">;

type PromotionCopy = Record<
  AppStoreBannerVariant,
  { title: string; body: string }
> & {
  badgeLocale: Lowercase<LocaleCode>;
  ariaLabel: string;
  badgeAlt: string;
};

const promotionCopy: Record<LocaleCode, PromotionCopy> = {
  "en-US": {
    badgeLocale: "en-us",
    ariaLabel: "Download Deep Breathing on the App Store",
    badgeAlt: "Download on the App Store",
    landing: {
      title: "A more focused practice, now on iPhone",
      body: "A more focused way to practice, with full-screen sessions, every breathing mode, sound, haptics, and pacing controls made for your phone.",
    },
    strip: {
      title: "Now an iPhone app",
      body: "Full-screen sessions with sound, haptics, and pacing controls, made for a more focused practice.",
    },
  },
  "es-ES": {
    badgeLocale: "es-es",
    ariaLabel: "Descargar Deep Breathing en el App Store",
    badgeAlt: "Descargar en el App Store",
    landing: {
      title: "Concéntrate en tu respiración, ahora en el iPhone",
      body: "Practica con sesiones a pantalla completa, todos los modos de respiración, sonido, vibración y controles de ritmo diseñados para tu móvil.",
    },
    strip: {
      title: "Ya disponible para iPhone",
      body: "Sesiones a pantalla completa con sonido, vibración y controles de ritmo para centrarte en tu respiración.",
    },
  },
  "pt-BR": {
    badgeLocale: "pt-br",
    ariaLabel: "Baixe o Deep Breathing na App Store",
    badgeAlt: "Baixar na App Store",
    landing: {
      title: "Mais foco na sua prática, agora no iPhone",
      body: "Pratique com sessões em tela cheia, todos os modos de respiração, som, vibração e controles de ritmo feitos para o seu celular.",
    },
    strip: {
      title: "Agora disponível para iPhone",
      body: "Sessões em tela cheia com som, vibração e controles de ritmo para você se concentrar na respiração.",
    },
  },
  "fr-FR": {
    badgeLocale: "fr-fr",
    ariaLabel: "Télécharger Deep Breathing sur l’App Store",
    badgeAlt: "Télécharger dans l’App Store",
    landing: {
      title: "Concentrez-vous sur votre respiration, maintenant sur iPhone",
      body: "Retrouvez tous les modes de respiration, avec des séances en plein écran, du son, des vibrations et des réglages de rythme conçus pour votre téléphone.",
    },
    strip: {
      title: "Maintenant disponible sur iPhone",
      body: "Des séances en plein écran avec son, vibrations et réglages de rythme pour vous concentrer sur votre respiration.",
    },
  },
  "de-DE": {
    badgeLocale: "de-de",
    ariaLabel: "Deep Breathing im App Store laden",
    badgeAlt: "Laden im App Store",
    landing: {
      title: "Konzentrierter üben, jetzt auf dem iPhone",
      body: "Übe mit allen Atemmodi, Sitzungen im Vollbild, Ton, haptischem Feedback und einer Temporegelung für dein iPhone.",
    },
    strip: {
      title: "Jetzt als iPhone-App",
      body: "Übe konzentriert im Vollbild mit Ton, haptischem Feedback und einstellbarem Atemtempo.",
    },
  },
  "ja-JP": {
    badgeLocale: "ja-jp",
    ariaLabel: "App Store で Deep Breathing をダウンロード",
    badgeAlt: "App Store からダウンロード",
    landing: {
      title: "iPhone で、もっと呼吸に集中",
      body: "すべての呼吸モードを全画面で練習できます。音と振動のガイドに合わせて、iPhone で呼吸のペースを調整できます。",
    },
    strip: {
      title: "iPhone アプリが登場",
      body: "音と振動のガイドに合わせてペースを調整しながら、全画面で呼吸に集中できます。",
    },
  },
  "it-IT": {
    badgeLocale: "it-it",
    ariaLabel: "Scarica Deep Breathing sull’App Store",
    badgeAlt: "Scarica sull’App Store",
    landing: {
      title: "Concentrati sul respiro, ora su iPhone",
      body: "Allenati con sessioni a schermo intero, tutte le modalità di respirazione, audio, feedback aptico e controlli del ritmo pensati per il tuo telefono.",
    },
    strip: {
      title: "Ora disponibile per iPhone",
      body: "Sessioni a schermo intero con audio, feedback aptico e ritmo regolabile per concentrarti sul respiro.",
    },
  },
  "nl-NL": {
    badgeLocale: "nl-nl",
    ariaLabel: "Download Deep Breathing in de App Store",
    badgeAlt: "Download in de App Store",
    landing: {
      title: "Oefen met meer aandacht, nu op je iPhone",
      body: "Oefen met alle ademhalingsmodi, sessies op volledig scherm, geluid, trillingen en een instelbaar tempo voor je iPhone.",
    },
    strip: {
      title: "Nu ook als iPhone-app",
      body: "Sessies op volledig scherm met geluid, trillingen en een instelbaar tempo om je op je ademhaling te richten.",
    },
  },
  "pl-PL": {
    badgeLocale: "pl-pl",
    ariaLabel: "Pobierz Deep Breathing z App Store",
    badgeAlt: "Pobierz z App Store",
    landing: {
      title: "Skup się na oddechu, teraz na iPhonie",
      body: "Ćwicz na pełnym ekranie we wszystkich trybach oddychania, z dźwiękiem, wibracjami i regulacją tempa dostosowaną do telefonu.",
    },
    strip: {
      title: "Teraz dostępna na iPhone’a",
      body: "Pełnoekranowe sesje z dźwiękiem, wibracjami i regulacją tempa pomagają skupić się na oddechu.",
    },
  },
  "sv-SE": {
    badgeLocale: "sv-se",
    ariaLabel: "Hämta Deep Breathing i App Store",
    badgeAlt: "Hämta i App Store",
    landing: {
      title: "Fokusera på din andning, nu på iPhone",
      body: "Öva i helskärm med alla andningslägen, ljud, vibrationer och justerbart tempo anpassat för din telefon.",
    },
    strip: {
      title: "Nu som iPhone-app",
      body: "Öva i helskärm med ljud, vibrationer och justerbart tempo så att du kan fokusera på andningen.",
    },
  },
};

const subscribe = () => () => {};
const serverStores = () => isGooglePlayLive() ? "both" : "ios";

function browserStores() {
  if (!isGooglePlayLive() || isIosSafariWebVisitor(navigator)) return "ios";
  return isAndroidWebVisitor(navigator) ? "android" : "both";
}

export function AppStorePromotion({
  className,
  locale,
  variant,
}: {
  className?: string;
  locale?: LocaleCode;
  variant: AppStoreBannerVariant;
}) {
  const pathname = usePathname();
  const resolvedLocale = locale ?? getLocaleFromPathname(pathname).code;
  const sectionRef = useRef<HTMLElement>(null);
  const hasTrackedView = useRef(false);
  const stores = useSyncExternalStore(subscribe, browserStores, serverStores);

  const trackViews = useCallback(() => {
    if (hasTrackedView.current) return;
    hasTrackedView.current = true;
    sectionRef.current?.querySelectorAll("a").forEach(({ href }) => {
      trackAppStoreEvent("app_store_promotion_view", variant, href);
    });
  }, [variant]);

  useEffect(() => {
    hasTrackedView.current = false;
    const section = sectionRef.current;
    if (!section || !getGtag() || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || hasTrackedView.current) return;
        trackViews();
        observer.disconnect();
      },
      { threshold: 0.5 },
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, [pathname, resolvedLocale, trackViews, stores]);

  if (!isAppStorePromotionEnabledForLocale(resolvedLocale)) return null;

  const apple = promotionCopy[resolvedLocale];
  const play = playCopy[resolvedLocale];
  const copy = stores === "ios" ? apple[variant] : {
    title: stores === "both" ? play.dualTitle : play.androidTitle,
    body: apple.strip.body,
  };
  const badgeSrc = getAppStoreBadgeUrl(resolvedLocale);
  const isLanding = variant === "landing";
  const appStoreHref = createAppStoreDestination({
    currentUrl: new URL(pathname, "https://deepbreathingexercises.com"),
    providerToken: APP_STORE_PROVIDER_TOKEN,
  });

  const handleAppStoreClick = (event: MouseEvent<HTMLAnchorElement>) => {
    trackViews();
    trackAppStoreEvent("app_store_click", variant, event.currentTarget.href);
  };

  const badgeClass = "inline-flex rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-background";

  return (
    <section
      ref={sectionRef}
      aria-labelledby={`app-store-${variant}-title`}
      className={`app-store-promotion glow-card rounded-[32px] border bg-card p-6 sm:p-8 lg:flex lg:items-center lg:justify-between lg:gap-8 ${
        isLanding ? "mt-8" : ""
      } ${className ?? ""}`}
    >
      <div className="max-w-2xl">
        <h2
          id={`app-store-${variant}-title`}
          className={`${isLanding ? "text-2xl sm:text-3xl" : "text-2xl"} font-semibold text-card-foreground`}
        >
          {copy.title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
          {copy.body}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-x-1 gap-y-3 lg:mt-0 lg:shrink-0">
        {stores !== "android" && (
          <a
            href={appStoreHref}
            target="_blank"
            rel="noreferrer"
            onClick={handleAppStoreClick}
            aria-label={apple.ariaLabel}
            className={badgeClass}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={badgeSrc} alt={apple.badgeAlt} width={180} height={60} className="h-[54px] w-auto" />
          </a>
        )}
        {stores !== "ios" && (
          <a
            href={createGooglePlayDestination(variant, resolvedLocale)}
            target="_blank"
            rel="noreferrer"
            onClick={handleAppStoreClick}
            className={badgeClass}
          >
            {/* The official PNG includes clear space around the badge. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getGooglePlayBadgeUrl(resolvedLocale)}
              alt={play.badgeAlt}
              width={646}
              height={250}
              className="-my-[10px] h-[74px] w-auto"
            />
          </a>
        )}
      </div>
    </section>
  );
}
