"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import ParticleBackground from "@/components/resonance/components/ParticleBackground";
import { BreathingPhase } from "@/components/resonance/types";

import {
  APPSTORE_STAGE_HEIGHT,
  APPSTORE_STAGE_WIDTH,
  type AppStoreShotSpec,
  getDarkAccentColor,
  getShotColor,
  hexToRgba,
} from "./shots";

export interface AppStoreShotRenderData {
  shot: AppStoreShotSpec;
  title: string;
  accent: string;
  subtitle: string;
  imageDataUri: string;
  sourceWidth: number;
  sourceHeight: number;
}

interface AppStorePreviewClientProps {
  locale: string;
  availableLocales: string[];
  capture: boolean;
  items: AppStoreShotRenderData[];
}

function renderHeadlineParts(title: string, accent: string) {
  if (!accent || !title.includes(accent)) {
    return { before: title, match: "", after: "" };
  }
  const index = title.indexOf(accent);
  return {
    before: title.slice(0, index),
    match: accent,
    after: title.slice(index + accent.length),
  };
}

function CaptureCard({
  item,
  locale,
  fullScreen,
  onReady,
}: {
  item: AppStoreShotRenderData;
  locale: string;
  fullScreen: boolean;
  onReady?: () => void;
}) {
  const { shot, title, accent, subtitle, imageDataUri, sourceWidth, sourceHeight } = item;
  const modeColor = getShotColor(shot.mode);
  const isDark = shot.theme === "dark";
  const isJapanese = locale === "ja" || locale.startsWith("ja-");
  const screenHeight = Math.round((shot.screenWidth * sourceHeight) / sourceWidth);
  const deviceWidth = shot.screenWidth + 18;
  const deviceHeight = screenHeight + 18;
  const groundShadowTop = Math.min(APPSTORE_STAGE_HEIGHT - 32, shot.screenTop + deviceHeight - 6);
  const immersiveColor = hexToRgba(modeColor, 0.3);
  const baseBg = isDark ? "hsl(20 34% 10%)" : "hsl(32 72% 97%)";
  const inkColor = isDark ? "hsl(33 80% 95%)" : "hsl(24 33% 12%)";
  const mutedColor = isDark ? "hsla(33, 80%, 95%, 0.76)" : "hsla(24, 33%, 12%, 0.72)";
  const accentColor = isDark
    ? getDarkAccentColor()
    : `color-mix(in srgb, ${modeColor} 76%, #291c14)`;
  const parts = renderHeadlineParts(title, accent);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!fullScreen) return;
    const root = document.documentElement;
    const body = document.body;
    const prevTheme = root.dataset.theme;
    const prevHadDark = root.classList.contains("dark");
    const prevImmersive = body.dataset.resonanceImmersive;
    const prevColor = root.style.getPropertyValue("--immersive-color");

    root.lang = locale;
    root.dataset.theme = shot.theme;
    root.classList.toggle("dark", isDark);
    body.dataset.resonanceImmersive = "true";
    root.style.setProperty("--immersive-color", immersiveColor);

    return () => {
      if (prevTheme) root.dataset.theme = prevTheme;
      else delete root.dataset.theme;
      root.classList.toggle("dark", prevHadDark);
      if (prevImmersive) body.dataset.resonanceImmersive = prevImmersive;
      else delete body.dataset.resonanceImmersive;
      if (prevColor) root.style.setProperty("--immersive-color", prevColor);
      else root.style.removeProperty("--immersive-color");
    };
  }, [fullScreen, immersiveColor, isDark, locale, shot.theme]);

  useEffect(() => {
    if (!onReady) return;
    let cancelled = false;
    const notify = async () => {
      try {
        if (document.fonts?.ready) await document.fonts.ready;
        if (imgRef.current && !imgRef.current.complete) {
          await imgRef.current.decode().catch(() => {});
        }
      } finally {
        if (!cancelled) onReady();
      }
    };
    void notify();
    return () => {
      cancelled = true;
    };
  }, [onReady, imageDataUri]);

  // In fullScreen capture mode, globals.css renders body[data-resonance-immersive="true"]
  // directly behind the `${modeColor}1a` stage tint. In gallery mode, each card mirrors
  // the exact same globals.css layers inline so all 6 cards can coexist on one page.
  const stageBackgroundStyle = fullScreen
    ? { backgroundColor: `${modeColor}1a` }
    : {
        backgroundColor: baseBg,
        backgroundImage: [
          `linear-gradient(0deg, ${modeColor}1a, ${modeColor}1a)`,
          `radial-gradient(circle at 20% 20%, ${immersiveColor} 0%, transparent 60%)`,
          `radial-gradient(circle at 80% 0%, ${immersiveColor} 0%, transparent 65%)`,
          `linear-gradient(180deg, ${immersiveColor} 0%, ${immersiveColor} 55%, ${baseBg} 85%, ${baseBg} 100%)`,
        ].join(", "),
      };

  return (
    <div
      data-appstore-stage={shot.id}
      data-theme={shot.theme}
      lang={locale}
      style={{
        position: "relative",
        width: `${APPSTORE_STAGE_WIDTH}px`,
        height: `${APPSTORE_STAGE_HEIGHT}px`,
        overflow: "hidden",
        fontFamily: 'var(--font-sans), "Capture Inter", "Capture Japanese", sans-serif',
        color: inkColor,
        WebkitFontSmoothing: "antialiased",
        ...stageBackgroundStyle,
      }}
    >
      <ParticleBackground
        phase={BreathingPhase.HoldIn}
        color={modeColor}
        speedMultiplier={1}
        tuning={{ density: 0.72 }}
      />

      <header
        data-appstore-header
        style={{
          position: "absolute",
          zIndex: 2,
          top: "38px",
          left: "22px",
          right: "22px",
          textAlign: "center",
        }}
      >
        <h1
          data-appstore-title
          style={{
            margin: 0,
            color: inkColor,
            fontSize: isJapanese ? "25.5px" : "28.5px",
            fontWeight: 700,
            letterSpacing: isJapanese ? "-0.015em" : "-0.04em",
            lineHeight: isJapanese ? 1.16 : 1.07,
            wordBreak: isJapanese ? "keep-all" : "normal",
            textWrap: "balance",
          }}
        >
          {parts.before}
          {parts.match ? (
            <span style={{ color: accentColor }}>{parts.match}</span>
          ) : null}
          {parts.after}
        </h1>
        <p
          style={{
            margin: "9px auto 0",
            color: mutedColor,
            fontSize: "11px",
            fontWeight: 500,
            letterSpacing: "-0.015em",
            lineHeight: 1.28,
            textWrap: "balance",
          }}
        >
          {subtitle}
        </p>
      </header>

      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          zIndex: 1,
          top: `${groundShadowTop}px`,
          left: "76px",
          width: "276px",
          height: "26px",
          borderRadius: "50%",
          background: isDark ? "rgba(0, 0, 0, 0.56)" : "rgba(41, 28, 20, 0.22)",
          filter: "blur(9px)",
        }}
      />

      <div
        data-appstore-device
        style={{
          position: "absolute",
          zIndex: 2,
          top: `${shot.screenTop}px`,
          left: "50%",
          width: `${deviceWidth}px`,
          height: `${deviceHeight}px`,
          transform: `translateX(-50%) rotate(${shot.tilt}deg)`,
          padding: "9px",
          borderRadius: "38px",
          background: "linear-gradient(135deg, #141210 0%, #2a2521 47%, #0d0b0a 100%)",
          boxShadow: isDark
            ? "0 16px 30px rgba(0, 0, 0, 0.62), 0 7px 12px rgba(0, 0, 0, 0.44), inset 0 0 0 0.75px rgba(251, 241, 231, 0.28)"
            : "0 15px 26px rgba(41, 28, 20, 0.22), 0 6px 10px rgba(41, 28, 20, 0.14), inset 0 0 0 0.75px rgba(255, 255, 255, 0.24)",
        }}
      >
        <div
          style={{
            position: "relative",
            width: `${shot.screenWidth}px`,
            height: `${screenHeight}px`,
            overflow: "hidden",
            borderRadius: "29px",
            background: baseBg,
            boxShadow: "inset 0 0 0 0.75px rgba(0, 0, 0, 0.68)",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={imageDataUri}
            alt="Authentic Deep Breathing app capture"
            style={{
              display: "block",
              width: `${shot.screenWidth}px`,
              height: `${screenHeight}px`,
              objectFit: "fill",
            }}
          />
        </div>
      </div>
    </div>
  );
}

export function AppStorePreviewClient({
  locale,
  availableLocales,
  capture,
  items,
}: AppStorePreviewClientProps) {
  const [captureReady, setCaptureReady] = useState(false);

  if (capture) {
    const item = items[0];
    return (
      <main
        data-capture-ready={captureReady ? "true" : "false"}
        style={{
          width: `${APPSTORE_STAGE_WIDTH}px`,
          height: `${APPSTORE_STAGE_HEIGHT}px`,
          margin: 0,
          overflow: "hidden",
        }}
      >
        <CaptureCard
          item={item}
          locale={locale}
          fullScreen
          onReady={() => setCaptureReady(true)}
        />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-6 py-8 text-foreground">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">App Store Screenshot Studio</h1>
            <p className="text-sm text-muted-foreground">
              Live web app immersive backgrounds + ParticleBackground canvas (captured at 428×926 @ 3x = 1284×2778).
            </p>
          </div>
          <nav className="flex flex-wrap gap-2" aria-label="Storefront locale">
            {availableLocales.map((code) => (
              <Link
                key={code}
                href={`/appstore-preview?locale=${encodeURIComponent(code)}`}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  code === locale
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card text-foreground hover:bg-muted"
                }`}
              >
                {code}
              </Link>
            ))}
          </nav>
        </div>

        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <section key={item.shot.id} className="flex flex-col items-center gap-2">
              <div className="flex w-full items-center justify-between text-xs text-muted-foreground">
                <span className="font-mono">{item.shot.id}</span>
                <Link
                  href={`/appstore-preview?capture=1&locale=${encodeURIComponent(locale)}&shot=${encodeURIComponent(item.shot.id)}`}
                  className="underline hover:text-foreground"
                >
                  Open capture view
                </Link>
              </div>
              <div
                className="overflow-hidden rounded-2xl border border-border shadow-lg"
                style={{
                  width: `${Math.round(APPSTORE_STAGE_WIDTH * 0.72)}px`,
                  height: `${Math.round(APPSTORE_STAGE_HEIGHT * 0.72)}px`,
                }}
              >
                <div
                  style={{
                    transform: "scale(0.72)",
                    transformOrigin: "top left",
                    width: `${APPSTORE_STAGE_WIDTH}px`,
                    height: `${APPSTORE_STAGE_HEIGHT}px`,
                  }}
                >
                  <CaptureCard item={item} locale={locale} fullScreen={false} />
                </div>
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
