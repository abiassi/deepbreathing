"use client";

import dynamic from "next/dynamic";
import { createContext, useContext, useEffect, useRef } from "react";

import type { ModeName } from "@/components/resonance/types";
import type { LocaleCode } from "@/i18n";
import { PRODUCTION_HOSTNAMES } from "@/lib/analytics/google-analytics";
import { extractExternalEmbedHost } from "@/lib/embed/embed-snippets";

const LoadingLabelContext = createContext("Loading breathing exercise");

function LoadingFallback() {
  const loadingAriaLabel = useContext(LoadingLabelContext);

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-background"
      role="status"
      aria-label={loadingAriaLabel}
    >
      <div
        aria-hidden="true"
        className="h-12 w-12 border-2 border-primary/30 border-t-primary rounded-full animate-spin"
      />
    </div>
  );
}

const Resonance = dynamic(() => import("@/components/resonance/Resonance"), {
  ssr: false,
  loading: LoadingFallback,
});

export function EmbedPlayerResonance({
  defaultMode,
  forcedTheme,
  loadingAriaLabel,
  locale,
  localizedRoutePaths,
  modeDisplayName,
  slug,
}: {
  defaultMode: ModeName;
  forcedTheme?: "light" | "dark";
  loadingAriaLabel: string;
  locale?: LocaleCode;
  localizedRoutePaths?: readonly string[];
  modeDisplayName?: string;
  slug: string;
}) {
  const hasTrackedEmbedLoad = useRef(false);

  useEffect(() => {
    if (hasTrackedEmbedLoad.current) return;
    if (typeof window === "undefined" || typeof document === "undefined") {
      return;
    }
    if (!PRODUCTION_HOSTNAMES.has(window.location.hostname)) return;

    const embedHost = extractExternalEmbedHost(
      document.referrer,
      window.location.origin,
    );
    if (!embedHost) return;

    const gtag = (
      window as unknown as {
        gtag?: (
          command: "event",
          name: string,
          params: Record<string, string>,
        ) => void;
      }
    ).gtag;
    if (typeof gtag !== "function") return;

    hasTrackedEmbedLoad.current = true;
    gtag("event", "embed_load", {
      embed_host: embedHost,
      pattern: slug,
    });
  }, [slug]);

  return (
    <LoadingLabelContext.Provider value={loadingAriaLabel}>
      <Resonance
        defaultMode={defaultMode}
        className="min-h-screen"
        embedMode
        forcedTheme={forcedTheme}
        locale={locale}
        localizedRoutePaths={localizedRoutePaths}
        modeDisplayName={modeDisplayName}
      />
    </LoadingLabelContext.Provider>
  );
}
