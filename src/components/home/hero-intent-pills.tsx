'use client';

import { useEffect, useState } from 'react';

import { BREATHING_PATTERNS } from '@/components/resonance/constants';
import {
  RESONANCE_STATE_EVENT,
  isModeName,
  readCurrentResonanceMode,
  requestResonanceMode,
  type ResonanceStateDetail,
} from '@/components/resonance/active-pattern-tag';
import { ModeName } from '@/components/resonance/types';

interface HeroIntentPill {
  readonly id: string;
  readonly label: string;
  readonly mode: ModeName;
  readonly duration?: number;
}

const HERO_INTENT_PILLS: readonly HeroIntentPill[] = [
  { id: 'calm', label: 'Calm · Box', mode: ModeName.Box },
  { id: 'sleep', label: 'Sleep · 4-7-8', mode: ModeName.Relax },
  { id: 'reset', label: '1-min reset · Sigh', mode: ModeName.Sigh, duration: 60 },
  { id: 'balance', label: 'Balance · Coherent', mode: ModeName.Coherent },
] as const;

export function HeroIntentPills({
  defaultMode = ModeName.Box,
}: {
  defaultMode?: ModeName;
}) {
  const [activeMode, setActiveMode] = useState<ModeName>(defaultMode);

  useEffect(() => {
    const current = readCurrentResonanceMode();
    if (current) {
      setActiveMode(current);
    }

    const handleState = (event: Event) => {
      const detail = (event as CustomEvent<ResonanceStateDetail>).detail;
      if (detail && isModeName(detail.mode)) {
        setActiveMode(detail.mode);
      }
    };

    window.addEventListener(RESONANCE_STATE_EVENT, handleState);
    return () => {
      window.removeEventListener(RESONANCE_STATE_EVENT, handleState);
    };
  }, []);

  return (
    <div
      role="group"
      aria-label="Choose a breathing goal"
      data-hero-intent-pills
      className="pointer-events-none flex flex-wrap gap-2 lg:max-w-[340px]"
    >
      {HERO_INTENT_PILLS.map((pill) => {
        const isActive = activeMode === pill.mode;
        const color = BREATHING_PATTERNS[pill.mode].color;
        return (
          <button
            key={pill.id}
            type="button"
            data-resonance-mode={pill.mode}
            data-resonance-duration={pill.duration}
            aria-pressed={isActive}
            onClick={() => {
              setActiveMode(pill.mode);
              requestResonanceMode({
                mode: pill.mode,
                duration: pill.duration,
                source: 'hero_intent_pill',
              });
            }}
            className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isActive
                ? 'text-foreground shadow-sm'
                : 'border-border/70 bg-card/70 text-muted-foreground hover:bg-card hover:text-foreground dark:border-border/50 dark:bg-card/45'
            }`}
            style={
              isActive
                ? {
                    borderColor: `${color}80`,
                    backgroundColor: `${color}1a`,
                  }
                : undefined
            }
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: color }}
            />
            <span>{pill.label}</span>
          </button>
        );
      })}
    </div>
  );
}
