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

// Extruded 3D titanium shell slices (in CSS px along -Z). Identical border-radius across
// every slice extrudes curved corners cleanly in CSS 3D without square-edge gaps.
const CHASSIS_DEPTH_SLICES = Array.from({ length: 16 }, (_, index) => index + 1);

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
  const bezelPad = 9;
  const deviceWidth = shot.screenWidth + bezelPad * 2;
  const deviceHeight = screenHeight + bezelPad * 2;
  const outerRadius = 40;
  const screenRadius = 31;
  const showRightButtons = shot.rotateY <= -8;
  const showLeftButtons = shot.rotateY >= 8;
  const shadowTop = Math.min(APPSTORE_STAGE_HEIGHT - 44, shot.screenTop + deviceHeight + 28);
  const immersiveColor = hexToRgba(modeColor, 0.3);
  const baseBg = isDark ? "hsl(20 34% 10%)" : "hsl(32 72% 97%)";
  const inkColor = isDark ? "hsl(33 80% 95%)" : "hsl(24 33% 12%)";
  const mutedColor = isDark ? "hsla(33, 80%, 95%, 0.78)" : "hsla(24, 33%, 12%, 0.72)";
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

  const titaniumSideFill = (slice: number) => {
    const shade = slice / CHASSIS_DEPTH_SLICES.length;
    if (isDark) {
      return shade < 0.25 || shade > 0.78
        ? "linear-gradient(180deg, #625b55 0%, #8f8880 28%, #58524d 58%, #857e76 85%, #4b4642 100%)"
        : "linear-gradient(180deg, #9f9890 0%, #c9c2ba 22%, #78726b 52%, #b5aea6 82%, #68625c 100%)";
    }
    return shade < 0.25 || shade > 0.78
      ? "linear-gradient(180deg, #756e68 0%, #aba39b 28%, #6d6660 58%, #9f988f 85%, #5c5651 100%)"
      : "linear-gradient(180deg, #bfb8b0 0%, #dfd9d2 24%, #8d867f 54%, #ccc5bd 82%, #7b746d 100%)";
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
          zIndex: 3,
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

      {shot.floatingShadow ? (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            zIndex: 1,
            top: `${shadowTop}px`,
            left: "50%",
            width: "242px",
            height: "24px",
            transform: `translateX(calc(-50% + ${shot.offsetX}px))`,
            borderRadius: "50%",
            background: isDark ? "rgba(0, 0, 0, 0.62)" : "rgba(41, 28, 20, 0.24)",
            filter: "blur(11px)",
          }}
        />
      ) : null}

      <div
        style={{
          position: "absolute",
          zIndex: 2,
          inset: 0,
          perspective: "1150px",
          perspectiveOrigin: "50% 54%",
          pointerEvents: "none",
        }}
      >
        <div
          data-appstore-device
          style={{
            position: "absolute",
            top: `${shot.screenTop}px`,
            left: "50%",
            width: `${deviceWidth}px`,
            height: `${deviceHeight}px`,
            transformStyle: "preserve-3d",
            transform: `translateX(calc(-50% + ${shot.offsetX}px)) rotateY(${shot.rotateY}deg) rotateX(${shot.rotateX}deg) rotateZ(${shot.rotateZ}deg) scale(${shot.scale})`,
          }}
        >
          {/* Ambient soft cast shadow behind the tilted 3D chassis */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: "4px",
              borderRadius: `${outerRadius}px`,
              transform: "translateZ(-22px) translateY(14px)",
              background: isDark ? "rgba(0, 0, 0, 0.56)" : "rgba(41, 28, 20, 0.24)",
              filter: "blur(22px)",
            }}
          />

          {/* Extruded brushed titanium 3D frame thickness */}
          {CHASSIS_DEPTH_SLICES.map((slice) => (
            <div
              key={slice}
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: "-1.5px",
                borderRadius: `${outerRadius + 1.5}px`,
                transform: `translateZ(${-slice * 1.15}px)`,
                background: titaniumSideFill(slice),
                boxShadow:
                  slice === CHASSIS_DEPTH_SLICES.length
                    ? "inset 0 0 0 1px rgba(0, 0, 0, 0.35)"
                    : undefined,
              }}
            />
          ))}

          {/* Hardware buttons mounted on the visible extruded titanium rail */}
          {showRightButtons ? (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                right: "-3.5px",
                top: "148px",
                width: "3.5px",
                height: "66px",
                borderRadius: "2px",
                transform: "translateZ(-9px) rotateY(90deg)",
                background: "linear-gradient(180deg, #d7d0c8 0%, #867f78 52%, #bfb8b0 100%)",
                boxShadow: "0 0 0 0.75px rgba(32, 27, 23, 0.45)",
              }}
            />
          ) : null}

          {showLeftButtons ? (
            <>
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: "-3.5px",
                  top: "98px",
                  width: "3.5px",
                  height: "24px",
                  borderRadius: "2px",
                  transform: "translateZ(-9px) rotateY(-90deg)",
                  background: "linear-gradient(180deg, #d7d0c8 0%, #867f78 52%, #bfb8b0 100%)",
                  boxShadow: "0 0 0 0.75px rgba(32, 27, 23, 0.45)",
                }}
              />
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: "-3.5px",
                  top: "136px",
                  width: "3.5px",
                  height: "44px",
                  borderRadius: "2px",
                  transform: "translateZ(-9px) rotateY(-90deg)",
                  background: "linear-gradient(180deg, #d7d0c8 0%, #867f78 52%, #bfb8b0 100%)",
                  boxShadow: "0 0 0 0.75px rgba(32, 27, 23, 0.45)",
                }}
              />
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: "-3.5px",
                  top: "190px",
                  width: "3.5px",
                  height: "44px",
                  borderRadius: "2px",
                  transform: "translateZ(-9px) rotateY(-90deg)",
                  background: "linear-gradient(180deg, #d7d0c8 0%, #867f78 52%, #bfb8b0 100%)",
                  boxShadow: "0 0 0 0.75px rgba(32, 27, 23, 0.45)",
                }}
              />
            </>
          ) : null}

          {/* Front glass + black bezel face */}
          <div
            style={{
              position: "relative",
              width: `${deviceWidth}px`,
              height: `${deviceHeight}px`,
              padding: `${bezelPad}px`,
              borderRadius: `${outerRadius}px`,
              transform: "translateZ(0.5px)",
              background: "linear-gradient(145deg, #1b1816 0%, #0d0c0b 55%, #231f1c 100%)",
              boxShadow:
                "inset 0 0 0 1.4px rgba(214, 206, 198, 0.48), inset 0 0 0 2.6px rgba(10, 9, 8, 0.92)",
            }}
          >
            <div
              style={{
                position: "relative",
                width: `${shot.screenWidth}px`,
                height: `${screenHeight}px`,
                overflow: "hidden",
                borderRadius: `${screenRadius}px`,
                background: baseBg,
                boxShadow: "inset 0 0 0 0.75px rgba(0, 0, 0, 0.65)",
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

              {shot.showDynamicIsland ? (
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    top: "9px",
                    left: "50%",
                    width: "76px",
                    height: "22px",
                    transform: "translateX(-50%)",
                    borderRadius: "999px",
                    background: "#070707",
                    boxShadow: "inset 0 0 0 0.75px rgba(255, 255, 255, 0.08)",
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      right: "9px",
                      top: "50%",
                      width: "8px",
                      height: "8px",
                      transform: "translateY(-50%)",
                      borderRadius: "50%",
                      background: "radial-gradient(circle at 35% 35%, #2b3c6b 0%, #0d1324 60%, #05070c 100%)",
                    }}
                  />
                </div>
              ) : null}

              {/* Subtle diagonal studio glass reflection */}
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  background:
                    "linear-gradient(128deg, rgba(255, 255, 255, 0.09) 0%, rgba(255, 255, 255, 0.02) 28%, transparent 52%)",
                  pointerEvents: "none",
                }}
              />
            </div>
          </div>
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
              Live web app immersive backgrounds + ParticleBackground canvas + 3D titanium iPhone poses (428×926 @ 3x = 1284×2778).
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
