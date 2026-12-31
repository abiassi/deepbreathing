import { Profiler, act, useLayoutEffect, type ReactElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BreathingPhase, ModeName } from '@resonance/domain';

import { RESONANCE_STORAGE_KEYS } from '../../breathing/resonance-mirror';
import type { BreathingCanvasProps, CanvasTimeline } from '../../../modules/breathing-canvas';
import BreathingExperience from './BreathingExperience';

/** Props of what is on screen, as of the last commit. */
const screen = vi.hoisted(() => ({
  canvas: null as unknown as BreathingCanvasProps,
  label: '',
  endHold: null as (() => void) | null,
  chips: {} as Record<string, () => void>,
  pace: null as { value: number; onChange: (value: number) => void } | null,
}));

vi.mock('react-native', () => ({
  AccessibilityInfo: { announceForAccessibility: vi.fn() },
  Alert: { alert: vi.fn() },
  StyleSheet: { create: (styles: unknown) => styles, absoluteFill: {} },
  Text: () => null,
  View: function View({ children, onLayout }: { children?: ReactNode; onLayout?: (event: unknown) => void }) {
    useLayoutEffect(() => onLayout?.({ nativeEvent: { layout: { x: 0, y: 0, width: 256, height: 256 } } }), []); // eslint-disable-line react-hooks/exhaustive-deps
    return children;
  },
  Pressable: function Pressable({ children, onPress }: { children: ReactElement<{ children: unknown }>; onPress: () => void }) {
    const text = String(children.props.children);
    useLayoutEffect(() => { screen.chips[text] = onPress; }, [text, onPress]);
    const endsHold = text === 'ui.end_hold_recovery';
    useLayoutEffect(() => {
      if (!endsHold) return;
      screen.endHold = onPress;
      return () => { screen.endHold = null; };
    }, [endsHold, onPress]);
    return null;
  },
}));
vi.mock('react-native-reanimated', () => ({
  default: { View: ({ children }: { children?: ReactNode }) => children },
  cubicBezier: () => '',
}));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'session' }));
vi.mock('../../../modules/breathing-canvas', () => ({
  BreathingCanvas: function BreathingCanvas(props: BreathingCanvasProps) {
    useLayoutEffect(() => { screen.canvas = props; });
    return props.children;
  },
}));
vi.mock('../../breathing/practice', () => ({ practice: null }));
vi.mock('../../i18n/useMobileLocale', () => ({
  useMobileLocale: () => ({
    bcp47: 'en-US', locale: 'en-us', tShell: (key: string) => key,
    tRuntime: (key: string, vars?: { n?: number }) => (vars?.n ? `${key} ${vars.n}` : key),
  }),
}));
vi.mock('./Icon', () => ({ Icon: () => null }));
vi.mock('./SettingsPanel', () => ({ SettingsPanel: () => null }));
vi.mock('./OrbLabel', () => ({
  OrbLabel: function OrbLabel({ label }: { label: string }) {
    useLayoutEffect(() => { screen.label = label; });
    return null;
  },
}));
vi.mock('./PaceSlider', () => ({
  PaceSlider: function PaceSlider(props: { value: number; onChange: (value: number) => void }) {
    useLayoutEffect(() => {
      screen.pace = props;
      return () => { screen.pace = null; };
    });
    return null;
  },
}));

const T0 = Date.UTC(2026, 0, 1);

/** Follows the schedule the way BreathTimeline.swift does, and hands over events without delivering them. */
function nativeClock() {
  let at = { id: 0, index: 0, startMs: 0 };
  let ended = 0;
  return () => {
    const { timeline, onSegment, onDeadline } = screen.canvas;
    if (!timeline) return null;
    const { id, segments, cyclic, deadlineMs } = timeline;
    if (at.id !== id) at = { id, index: timeline.index, startMs: timeline.startMs };
    if (deadlineMs !== undefined && Date.now() >= deadlineMs) {
      if (ended === id) return null;
      ended = id;
      return () => onDeadline({ nativeEvent: { id } } as Parameters<typeof onDeadline>[0]);
    }
    const from = at;
    while (Date.now() >= at.startMs + segments[at.index].durationMs && (cyclic || at.index + 1 < segments.length)) {
      at = { id, index: (at.index + 1) % segments.length, startMs: at.startMs + segments[at.index].durationMs };
    }
    const event = at;
    return at === from ? null : () => onSegment({ nativeEvent: event } as Parameters<typeof onSegment>[0]);
  };
}

describe('native breathing session when two inputs land in one React update', () => {
  let root: Root;
  let nextEvent: ReturnType<typeof nativeClock>;
  let commits: { label: string; canEndHold: boolean }[];
  const onEvent = vi.fn(async () => {});
  const onSessionComplete = vi.fn(async () => {});

  const calls = (name: string) => (onEvent.mock.calls as unknown as [string, Record<string, unknown>][])
    .filter(([event]) => event === name).map(([, params]) => params);
  const cues = () => calls('phase_haptic').map(({ phase }) => phase);
  const timeline = () => screen.canvas.timeline as CanvasTimeline;
  const pressOrb = () => screen.canvas.onOrbPress();

  /** Moves the clock, then lets the canvas report anything it reached. */
  const settle = (ms: number) => {
    act(() => { vi.advanceTimersByTime(T0 + ms - Date.now()); });
    for (let event = nextEvent(); event; event = nextEvent()) act(event);
  };
  /** Moves the clock and returns the canvas event due then, still undelivered. */
  const reach = (ms: number) => {
    act(() => { vi.advanceTimersByTime(T0 + ms - Date.now()); });
    const event = nextEvent();
    if (!event) throw new Error(`The canvas had nothing to report at ${ms} ms`);
    return event;
  };
  const together = (order: string, native: () => void, input: () => void) => act(() => {
    for (const deliver of order === 'native first' ? [native, input] : [input, native]) deliver();
  });

  const open = (mode: ModeName, duration: number | null, begin = true) => {
    act(() => root.render(
      <Profiler id="commits" onRender={() => commits.push({ label: screen.label, canEndHold: screen.endHold !== null })}>
        <BreathingExperience
          initialMode={mode}
          initialPersistedSnapshot={{ resonance_settings: JSON.stringify({ modePresets: { [mode]: { speed: 1, duration } } }) }}
          onEvent={onEvent}
          onSessionComplete={onSessionComplete}
        />
      </Profiler>,
    ));
    if (begin) act(pressOrb);
  };

  beforeEach(() => {
    vi.useFakeTimers({ now: T0 });
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    // Nothing here renders a host element, so React DOM only needs somewhere to attach.
    const document = {
      nodeType: 9, activeElement: null, defaultView: { HTMLIFrameElement: class {} },
      addEventListener() {}, removeEventListener() {},
    };
    vi.stubGlobal('document', document);
    vi.stubGlobal('window', document.defaultView);
    root = createRoot({
      nodeType: 1, nodeName: 'DIV', tagName: 'DIV', namespaceURI: 'http://www.w3.org/1999/xhtml', ownerDocument: document,
      addEventListener() {}, removeEventListener() {},
    } as unknown as HTMLElement);
    nextEvent = nativeClock();
    commits = [];
    screen.chips = {};
  });

  afterEach(() => {
    act(() => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  describe.each(['native first', 'input first'])('%s', (order) => {
    it('completes a timed session once when the deadline meets an orb press', () => {
      open(ModeName.Coherent, 60);
      for (let ms = 5000; ms < 60_000; ms += 5000) settle(ms);
      settle(59_999);
      together(order, reach(60_000), pressOrb);

      expect(onSessionComplete).toHaveBeenCalledTimes(1);
      expect(calls('breathing_session_end')).toEqual([{ mode: ModeName.Coherent, reason: 'completed', seconds_elapsed: 60 }]);
      expect(calls('breathing_session_start')).toHaveLength(1);
      expect(screen.canvas.timeline).toBeNull();
    });

    it('asks for one recovery inhale when the hold runs out as it is ended by hand', () => {
      open(ModeName.WimHof, null);
      settle(90_000);
      settle(269_999);
      const before = cues().length;
      together(order, reach(270_000), screen.endHold!);
      settle(270_001);

      expect(cues().slice(before)).toEqual([BreathingPhase.Inhale]);
      expect(screen.label).toBe('instruction.deep_breath_in');
      expect(screen.endHold).toBeNull();
    });

    it('applies a pace change made on a phase boundary and cues the new phase once', () => {
      open(ModeName.Box, 60);
      const boundary = reach(4000);
      together(order, boundary, () => screen.pace!.onChange(2));
      settle(4000);
      settle(11_999);

      expect(cues()).toEqual([BreathingPhase.Inhale, BreathingPhase.HoldIn]);
      expect(screen.pace!.value).toBe(2);
      expect(timeline().segments.map(({ durationMs }) => durationMs)).toEqual([8000, 8000, 8000, 8000]);

      settle(12_000);
      expect(cues()).toEqual([BreathingPhase.Inhale, BreathingPhase.HoldIn, BreathingPhase.Exhale]);
    });
  });

  describe.each(['press first', 'chip first'])('%s', (order) => {
    const pressWithChip = () => {
      const chip = screen.chips['ui.duration_sec 30'];
      act(() => { for (const input of order === 'press first' ? [pressOrb, chip] : [chip, pressOrb]) input(); });
    };
    const expectOneEnd = (seconds: number, totalSeconds: number) => {
      expect(calls('breathing_session_end').filter(({ reason }) => reason === 'completed'))
        .toEqual([{ mode: ModeName.Coherent, reason: 'completed', seconds_elapsed: seconds }]);
      expect(onSessionComplete).toHaveBeenCalledExactlyOnceWith(seconds, expect.objectContaining({ sessionsCompleted: 1 }));
      const saved = calls('persist').filter(({ key }) => key === RESONANCE_STORAGE_KEYS.STATS).at(-1)!;
      expect(JSON.parse(saved.value as string)).toMatchObject({ totalSeconds, sessionsCompleted: 1 });
      expect(screen.canvas.timeline).toBeNull();
    };

    it('starts one session with one length when a duration chip meets the orb press', () => {
      const seconds = order === 'press first' ? 60 : 30;
      open(ModeName.Coherent, 60, false);
      pressWithChip();

      expect(calls('breathing_session_start')).toEqual([{ mode: ModeName.Coherent, duration: seconds }]);
      expect(timeline().deadlineMs).toBe(T0 + seconds * 1000);
      expect(screen.canvas.progress).toEqual({ value: 0, startMs: T0, durationMs: seconds * 1000 });

      settle(seconds * 1000 - 1);
      expect(onSessionComplete).not.toHaveBeenCalled();
      settle(seconds * 1000);
      expectOneEnd(seconds, seconds);
    });

    it('credits all the practiced time when a duration chip meets a resume', () => {
      open(ModeName.Coherent, 60);
      settle(20_000);
      act(pressOrb);
      settle(25_000);
      pressWithChip();

      // The press resumes the last 40 s. The chip restarts the clock at its own length.
      const [startMs, seconds] = order === 'press first' ? [T0 + 5000, 60] : [T0 + 25_000, 30];
      expect(screen.canvas.progress).toMatchObject({ startMs, durationMs: seconds * 1000 });
      expect(timeline().deadlineMs).toBe(startMs + seconds * 1000);
      settle(startMs - T0 + seconds * 1000);
      expectOneEnd(seconds, order === 'press first' ? 60 : 50);
    });
  });

  it('starts the next hold from zero after a pause and resume within one millisecond', () => {
    open(ModeName.WimHof, null);
    settle(90_000);
    settle(100_000);
    expect(screen.label).toBe('0:10');
    act(pressOrb); // The first press in a hold only brings the pace bar back.
    act(pressOrb);
    act(pressOrb);
    settle(189_999);
    commits = [];
    settle(190_000);
    expect(commits.length).toBeGreaterThan(0);
    expect(commits.every(({ label, canEndHold }) => label === '0:00' && !canEndHold)).toBe(true);
  });

  it('starts every retention hold from zero without the recovery action', () => {
    open(ModeName.WimHof, null);
    // Round one: 90 s of power breaths, a full hold, then recovery and rest.
    for (const start of [90_000, 382_000, 674_000]) {
      settle(start - 1);
      commits = [];
      settle(start);
      expect(commits.length).toBeGreaterThan(0);
      expect(commits.every(({ label, canEndHold }) => label === '0:00' && !canEndHold)).toBe(true);

      settle(start + 2999);
      expect(screen.endHold).toBeNull();
      settle(start + 3000);
      expect(screen.endHold).not.toBeNull();
      settle(start + 179_999);
      expect(screen.label).toBe('2:59');
    }
  });

  it('keeps the hold time on screen through a pace change', () => {
    open(ModeName.WimHof, null);
    settle(90_000);
    settle(100_123);
    commits = [];
    act(() => screen.pace!.onChange(2));
    expect(commits.length).toBeGreaterThan(0);
    expect(commits.every(({ label, canEndHold }) => label === '0:10' && canEndHold)).toBe(true);
  });
});
