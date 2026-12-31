import { act, createRef, useCallback, useImperativeHandle, useRef, type ReactNode, type Ref } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createHeadlessRoot } from '../headless-root';
import ModeLibrarySheet, { type ModeLibraryHandle } from './ModeLibrarySheet';

const CLOSED = -1;
const COLLAPSED = 0;
const EXPANDED = 1;
/** Where the sheet rests: closed, one of its two snap points, or partway during a drag. */
const sheet = vi.hoisted(() => ({
  at: 0,
  drag: null as unknown as { start(): void; to(at: number): void; release(): void },
}));

vi.mock('react-native', () => ({
  AccessibilityInfo: { setAccessibilityFocus() {} },
  findNodeHandle: () => null,
  Pressable: () => null,
  StyleSheet: { create: (styles: unknown) => styles, absoluteFill: {}, hairlineWidth: 1 },
  Text: () => null,
  View: ({ children }: { children?: ReactNode }) => children,
  useWindowDimensions: () => ({ height: 800, fontScale: 1 }),
}));
vi.mock('react-native-reanimated', () => ({
  default: { View: ({ children }: { children?: ReactNode }) => children },
  Easing: { bezier: () => null },
  ReduceMotion: {},
  useAnimatedStyle: () => ({}),
  useSharedValue: function useSharedValue<T>(initial: T) {
    const box = useRef(initial);
    return useRef({ get: () => box.current, set: (next: T) => { box.current = next; } }).current;
  },
  withTiming: (value: unknown) => value,
}));
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
vi.mock('expo-linear-gradient', () => ({ LinearGradient: () => null }));
vi.mock('./SheetSurface', () => ({ sheetMaterial: () => ({}) }));
vi.mock('../i18n/useMobileLocale', () => ({
  useMobileLocale: () => ({ bcp47: 'en-US', tShell: (key: string) => key, modeInfo: () => ({}) }),
}));

// Follows @gorhom/bottom-sheet: a drag stops the running animation, and its release picks the snap point.
vi.mock('@gorhom/bottom-sheet', () => {
  let report: (at: number) => void = () => {};
  const moveTo = (at: number) => {
    if (sheet.at === at) return;
    sheet.at = at;
    report(at);
  };
  return {
    default: function BottomSheet({ ref, onAnimate, onChange, gestureEventsHandlersHook, children }: {
      ref: Ref<unknown>;
      onAnimate: (from: number, to: number) => void;
      onChange: (at: number) => void;
      gestureEventsHandlersHook?: () => Record<'handleOnStart' | 'handleOnChange' | 'handleOnEnd', (source: number, event: unknown) => void>;
      children: ReactNode;
    }) {
      const useHandlers = gestureEventsHandlersHook ?? useDefaultHandlers as never;
      const handlers = useHandlers();
      report = (at) => { onAnimate(sheet.at, at); onChange(at); };
      sheet.drag = {
        start: () => handlers.handleOnStart(1, {}),
        to: (at) => handlers.handleOnChange(1, { at }),
        release: () => handlers.handleOnEnd(1, {}),
      };
      useImperativeHandle(ref, () => ({ snapToIndex: moveTo, close: () => moveTo(-1) }), []);
      return children;
    },
    BottomSheetBackdrop: () => null,
    BottomSheetHandle: () => null,
    BottomSheetScrollView: ({ children }: { children: ReactNode }) => children,
    useScrollEventsHandlersDefault: () => ({}),
    useBottomSheetInternal: () => ({
      animatedDetentsState: { get: () => ({ detents: [0, 1] }) },
      animateToPosition: moveTo,
    }),
    useGestureEventsHandlersDefault: useDefaultHandlers,
  };
  function useDefaultHandlers() {
    return {
      handleOnStart: useCallback(() => {}, []),
      handleOnChange: useCallback((_source: number, { at }: { at: number }) => { sheet.at = at; }, []),
      handleOnEnd: useCallback(() => moveTo(Math.round(sheet.at)), []),
      handleOnFinalize: useCallback(() => {}, []),
    };
  }
});

describe('mode library sheet', () => {
  let root: ReturnType<typeof createHeadlessRoot>;
  let library: React.RefObject<ModeLibraryHandle | null>;
  const show = (hidden = false) => act(() => root.render(
    <ModeLibrarySheet ref={library} theme="dark" hidden={hidden} activeModeName={null} onSelectMode={() => {}} />,
  ));
  const collapse = () => act(() => library.current!.collapse());
  const dragTo = (at: number) => act(() => { sheet.drag.start(); sheet.drag.to(at); });
  const release = () => act(() => sheet.drag.release());

  beforeEach(() => {
    vi.useFakeTimers();
    sheet.at = COLLAPSED;
    library = createRef();
    root = createHeadlessRoot();
    show();
  });
  afterEach(() => {
    root.unmount();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('stays at its tab when told to collapse while collapsed', () => {
    collapse();
    collapse();
    expect(sheet.at).toBe(COLLAPSED);
  });

  it('collapses when expanded and can be opened again', () => {
    dragTo(0.9);
    release();
    expect(sheet.at).toBe(EXPANDED);
    expect(library.current!.expanded).toBe(true);

    collapse();
    expect(sheet.at).toBe(COLLAPSED);
    expect(library.current!.expanded).toBe(false);

    dragTo(0.9);
    release();
    expect(sheet.at).toBe(EXPANDED);
  });

  it.each([['up from the tab', COLLAPSED], ['on the open sheet', EXPANDED]])('ends collapsed during a drag %s', (_name, from) => {
    if (from === EXPANDED) {
      dragTo(0.9);
      release();
    }
    dragTo(0.8);
    collapse();
    act(() => sheet.drag.to(0.95));
    release();
    expect(sheet.at).toBe(COLLAPSED);
    expect(library.current!.expanded).toBe(false);
  });

  it('stays out of the way while hidden and returns collapsed', () => {
    show(true);
    collapse();
    expect(sheet.at).toBe(CLOSED);
    show(false);
    expect(sheet.at).toBe(COLLAPSED);
  });
});
