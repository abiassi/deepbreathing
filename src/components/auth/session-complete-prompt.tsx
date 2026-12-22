"use client";

import React, { useEffect, useState } from "react";
import { SignInSheet } from "./sign-in-sheet";
import { SocialStatsSignInSheet } from "./social-stats-sign-in-sheet";
import { LossAversionSignInSheet } from "./loss-aversion-sign-in-sheet";
import { KeepPracticeSheet } from "./keep-practice-sheet";
import { MobileSessionHandoffSheet } from "./ios-session-handoff-sheet";
import { NonBlockingSignInBanner, type BannerLayout } from "./non-blocking-sign-in-banner";
import { shouldShowAndroidSessionHandoff, shouldShowIosSessionHandoff, type StorePlatform } from "@/lib/app-store-attribution";
import { type ConversionVariant, setConversionVariant } from "@/lib/conversion/variant";
import { ModeName } from "@/components/resonance/types";
import { BREATHING_PATTERNS } from "@/components/resonance/constants";
import {
  detectRuntimeLocale,
} from "@/components/resonance/runtime-phrases";
import { useRuntimePhraseResolver } from "@/components/resonance/runtime-phrases-provider";
import type { ResonanceRouteClientMessages } from "@/i18n/content/remaining-pages/rw02-route-client/types";

interface SessionCompletePromptProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDismiss: () => void;
  onSuccess: () => void;
  totalMinutes: number;
  sessionSeconds: number;
  sessionsCompleted: number;
  dayStreak?: number;
  variant: ConversionVariant;
  activeMode: ModeName;
  locale?: string;
  modeDisplayName?: string;
  routeClientMessages?: ResonanceRouteClientMessages;
}

export function SessionCompletePrompt({
  open,
  onOpenChange,
  onDismiss,
  onSuccess,
  totalMinutes,
  sessionSeconds,
  sessionsCompleted,
  dayStreak = 0,
  variant,
  activeMode,
  locale: explicitLocale,
  modeDisplayName,
  routeClientMessages,
}: SessionCompletePromptProps) {
  const [locale, setLocale] = useState(() => explicitLocale ?? "en");

  useEffect(() => {
    setLocale(explicitLocale ?? detectRuntimeLocale());
  }, [explicitLocale, open]);

  const phrases = useRuntimePhraseResolver(locale);

  // `?promptui=card|pill` forces the banner for preview; `?promptdemo=1` opens it on mount.
  // Persisting the banner bucket tags this cohort in the existing funnel events.
  const [bannerUi, setBannerUi] = useState<BannerLayout | null>(
    variant === "loss_aversion_banner" ? "card" : null
  );
  const [forceKeep, setForceKeep] = useState(false);
  const [handoff, setHandoff] = useState<StorePlatform | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const p = new URLSearchParams(window.location.search);
    const ui = p.get("promptui");
    const keep = ui === "keep";
    const forceIos = ui === "ios";
    const active = ui === "card" || ui === "pill";
    const isStandalone =
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone) ||
      Boolean(window.matchMedia?.("(display-mode: standalone)").matches);
    const isNativeWrapper = Boolean(
      (window as unknown as { ReactNativeWebView?: unknown }).ReactNativeWebView,
    );
    const visitor = {
      userAgent: window.navigator.userAgent,
      maxTouchPoints: window.navigator.maxTouchPoints,
      isStandalone,
      isNativeWrapper,
    };
    setHandoff(
      forceIos || shouldShowIosSessionHandoff(visitor) ? "ios"
        : shouldShowAndroidSessionHandoff(visitor) ? "android" : null,
    );
    if (keep) {
      setForceKeep(true);
      setConversionVariant("keep_practice");
    }
    if (active) setBannerUi(ui as BannerLayout);
    if (!keep && (active || variant === "loss_aversion_banner")) {
      setConversionVariant("loss_aversion_banner");
    }
    if (p.get("promptdemo") === "1") {
      const t = setTimeout(() => setDemoOpen(true), 600);
      return () => clearTimeout(t);
    }
  }, [variant]);

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      onDismiss();
      setDemoOpen(false);
    }
    onOpenChange(isOpen);
  };

  if (forceKeep || variant === "keep_practice" || handoff === "android") {
    const pattern = BREATHING_PATTERNS[activeMode];
    if (handoff && !forceKeep) {
      return (
        <MobileSessionHandoffSheet
          store={handoff}
          open={open || demoOpen}
          onOpenChange={handleOpenChange}
          sessionMode={modeDisplayName ?? pattern.name}
          accentColor={pattern.color}
          sessionSeconds={sessionSeconds}
          sessionsCompleted={sessionsCompleted}
          locale={locale}
        />
      );
    }
    return (
      <KeepPracticeSheet
        open={open || demoOpen}
        onOpenChange={handleOpenChange}
        onSuccess={onSuccess}
        sessionMode={modeDisplayName ?? pattern.name}
        accentColor={pattern.color}
        sessionSeconds={sessionSeconds}
        sessionsCompleted={sessionsCompleted}
        dayStreak={dayStreak}
        locale={locale}
      />
    );
  }

  if (bannerUi) {
    const pattern = BREATHING_PATTERNS[activeMode];
    return (
      <NonBlockingSignInBanner
        open={open || demoOpen}
        onOpenChange={handleOpenChange}
        onSuccess={onSuccess}
        sessionMode={pattern.name}
        localizedSessionMode={modeDisplayName}
        accentColor={pattern.color}
        sessionSeconds={sessionSeconds || 90}
        layout={bannerUi}
        messages={routeClientMessages}
        locale={locale}
      />
    );
  }

  if (variant === "loss_aversion") {
    const pattern = BREATHING_PATTERNS[activeMode];
    return (
      <LossAversionSignInSheet
        open={open}
        onOpenChange={handleOpenChange}
        onSuccess={onSuccess}
        sessionMode={pattern.name}
        localizedSessionMode={modeDisplayName}
        accentColor={pattern.color}
        sessionSeconds={sessionSeconds}
        locale={locale}
      />
    );
  }

  if (variant === "social_stats") {
    return (
      <SocialStatsSignInSheet
        open={open}
        onOpenChange={handleOpenChange}
        onSuccess={onSuccess}
        yourMinutes={totalMinutes}
        dayStreak={dayStreak}
        showStats={totalMinutes > 0 && dayStreak >= 1}
      />
    );
  }

  const sessionMinutes = Math.floor(sessionSeconds / 60);
  const headline =
    sessionMinutes >= 5
      ? phrases.resolve("auth.minutes_of_calm", { n: sessionMinutes }).text
      : phrases.resolve("auth.nice_session").text;

  return (
    <SignInSheet
      open={open}
      onOpenChange={handleOpenChange}
      onSuccess={onSuccess}
      headline={headline}
      subtitle={phrases.resolve("auth.save_and_sync").text}
      totalMinutes={totalMinutes}
      locale={locale}
    />
  );
}
