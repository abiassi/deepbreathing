import { BREATHING_PATTERNS, DEFAULT_SENSORY_PROFILES, ModeName } from "@resonance/domain";

export interface AppStoreShotSpec {
  id: string;
  mode: ModeName;
  theme: "light" | "dark";
  /** Logical screen width inside the 428×926 stage before perspective scale. */
  screenWidth: number;
  /** Top offset inside the 428×926 stage (CSS px). */
  screenTop: number;
  /** Horizontal offset from stage center (CSS px). */
  offsetX: number;
  /** 3D camera angles (degrees). */
  rotateY: number;
  rotateX: number;
  rotateZ: number;
  /** Zoom scale (1 = floating full device, >1 = dynamic close-up crop). */
  scale: number;
  /** Render floating ground shadow underneath the device (disabled for bottom-cropped close-ups). */
  floatingShadow: boolean;
  /** Render hardware Dynamic Island pill when the raw capture omits the iOS status bar. */
  showDynamicIsland: boolean;
  seed: number;
}

export const APPSTORE_STAGE_WIDTH = 428;
export const APPSTORE_STAGE_HEIGHT = 926;

export const APPSTORE_SHOTS: readonly AppStoreShotSpec[] = [
  // 01: Hero 3/4 float turned right (shows brushed titanium right rail & power button)
  {
    id: "01-active-box-session",
    mode: ModeName.Box,
    theme: "light",
    screenWidth: 272,
    screenTop: 214,
    offsetX: -6,
    rotateY: -20,
    rotateX: 7,
    rotateZ: -4.5,
    scale: 1.0,
    floatingShadow: true,
    showDynamicIsland: true,
    seed: 101,
  },
  // 02: Opposing 3/4 float turned left (shows left titanium rail & volume/action buttons)
  {
    id: "02-mode-library-sheet",
    mode: ModeName.Relax,
    theme: "light",
    screenWidth: 276,
    screenTop: 210,
    offsetX: 6,
    rotateY: 18,
    rotateX: 5,
    rotateZ: 2.5,
    scale: 1.0,
    floatingShadow: true,
    showDynamicIsland: false,
    seed: 202,
  },
  // 03: Dynamic close-up crop tilted clockwise (cropping lower-right, highlighting Settings & Duration)
  {
    id: "03-duration-selector",
    mode: ModeName.Belly,
    theme: "light",
    screenWidth: 320,
    screenTop: 252,
    offsetX: 34,
    rotateY: 16,
    rotateX: 7,
    rotateZ: -12,
    scale: 1.12,
    floatingShadow: false,
    showDynamicIsland: false,
    seed: 303,
  },
  // 04: Opposing close-up crop tilted counter-clockwise (cropping lower-left, highlighting Pattern & Speed)
  {
    id: "04-speed-settings",
    mode: ModeName.Coherent,
    theme: "light",
    screenWidth: 320,
    screenTop: 252,
    offsetX: -34,
    rotateY: -16,
    rotateX: 7,
    rotateZ: 12,
    scale: 1.12,
    floatingShadow: false,
    showDynamicIsland: false,
    seed: 404,
  },
  // 05: Clean symmetrical straight front float (centered completion summary)
  {
    id: "05-completion-summary",
    mode: ModeName.Box,
    theme: "light",
    screenWidth: 272,
    screenTop: 218,
    offsetX: 0,
    rotateY: 0,
    rotateX: 3,
    rotateZ: 0,
    scale: 1.0,
    floatingShadow: true,
    showDynamicIsland: true,
    seed: 505,
  },
  // 06: Nocturnal dark 3/4 float turned left (shows left brushed titanium edge against dark burgundy)
  {
    id: "06-dark-mode-session",
    mode: ModeName.Box,
    theme: "dark",
    screenWidth: 272,
    screenTop: 214,
    offsetX: 6,
    rotateY: 20,
    rotateX: 6,
    rotateZ: -2.5,
    scale: 1.0,
    floatingShadow: true,
    showDynamicIsland: true,
    seed: 606,
  },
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
