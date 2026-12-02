import { BREATHING_PATTERNS, DEFAULT_SENSORY_PROFILES, ModeName } from "@resonance/domain";

export interface AppStoreShotSpec {
  id: string;
  mode: ModeName;
  theme: "light" | "dark";
  tilt: number;
  screenTop: number;
  screenWidth: number;
  seed: number;
}

export const APPSTORE_STAGE_WIDTH = 428;
export const APPSTORE_STAGE_HEIGHT = 926;

export const APPSTORE_SHOTS: readonly AppStoreShotSpec[] = [
  { id: "01-active-box-session", mode: ModeName.Box, theme: "light", tilt: 1.1, screenTop: 184, screenWidth: 312, seed: 101 },
  { id: "02-mode-library-sheet", mode: ModeName.Relax, theme: "light", tilt: -1.3, screenTop: 184, screenWidth: 318, seed: 202 },
  { id: "03-duration-selector", mode: ModeName.Belly, theme: "light", tilt: -0.9, screenTop: 184, screenWidth: 312, seed: 303 },
  { id: "04-speed-settings", mode: ModeName.Coherent, theme: "light", tilt: 1.2, screenTop: 184, screenWidth: 318, seed: 404 },
  { id: "05-completion-summary", mode: ModeName.Box, theme: "light", tilt: -0.8, screenTop: 186, screenWidth: 318, seed: 505 },
  { id: "06-dark-mode-session", mode: ModeName.Box, theme: "dark", tilt: 1.0, screenTop: 184, screenWidth: 312, seed: 606 },
];

export function getShotSpec(shotId: string | undefined): AppStoreShotSpec {
  return APPSTORE_SHOTS.find((shot) => shot.id === shotId) ?? APPSTORE_SHOTS[0];
}

export function getShotColor(mode: ModeName): string {
  return BREATHING_PATTERNS[mode].color;
}

export function getDarkAccentColor(): string {
  return DEFAULT_SENSORY_PROFILES.box.palette.orbAccent;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
