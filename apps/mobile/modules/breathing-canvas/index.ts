import { requireNativeModule, requireNativeView } from 'expo';
import type { ComponentType, ReactNode } from 'react';
import type { NativeSyntheticEvent, ViewProps } from 'react-native';
import type { BreathRecipe, BreathingPhase } from '@resonance/domain';

export type CanvasSegment = {
  phase: BreathingPhase;
  durationMs: number;
  from: number;
  to: number;
};

export type CanvasTimeline = {
  id: number;
  segments: CanvasSegment[];
  cyclic: boolean;
  index: number;
  startMs: number;
  /** Wall-clock end of a timed session. */
  deadlineMs?: number;
  /** Rest instead of opening a cycle the deadline would cut short. */
  quietTail: boolean;
  /** Start at rest and stay there until the deadline. */
  quiet: boolean;
};

export type CanvasTrack = { delayMs: number; durationMs: number; curve: number[]; from: number };

type CanvasEvent<T> = (event: NativeSyntheticEvent<T>) => void;

export type BreathingCanvasProps = ViewProps & {
  color: string;
  canvasColor: string;
  dark: boolean;
  darkLift: number;
  reduceMotion: boolean;
  mode: string;
  recipe: BreathRecipe;
  speed: number;
  orb: { x: number; y: number; size: number } | null;
  timeline: CanvasTimeline | null;
  progress: { value: number; startMs?: number; durationMs: number } | null;
  launch: {
    t0?: number;
    settled: boolean;
    tracks: Record<string, CanvasTrack>;
    moteDelayMs: number;
    moteJitterMs: number;
    moteDurationMs: number;
  };
  onReady: () => void;
  onLaunchTouch: () => void;
  onOrbPress: () => void;
  onOrbDrag: CanvasEvent<{ action: 'grab' | 'release' }>;
  onSegment: CanvasEvent<{ id: number; index: number; startMs: number }>;
  onDeadline: CanvasEvent<{ id: number }>;
  /** The first child is drawn under the orb, the others ride on it. */
  children?: ReactNode;
};

// expo resolves an older copy of the React types in this workspace, so its component type needs the cast.
export const BreathingCanvas = requireNativeView<BreathingCanvasProps>('BreathingCanvas') as unknown as ComponentType<BreathingCanvasProps>;

const native = requireNativeModule<{
  textWidth(text: string, size: number, weight: string, letterSpacing: number): number;
}>('BreathingCanvas');

export const textWidth = (text: string, size: number, weight: 'regular' | 'medium' | 'bold', letterSpacing = 0) =>
  native.textWidth(text, size, weight, letterSpacing);
