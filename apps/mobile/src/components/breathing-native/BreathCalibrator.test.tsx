import { act, useLayoutEffect, useState, type ReactElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ModeName } from '@resonance/domain';

import { createHeadlessRoot } from '../../headless-root';
import type { MobileLocaleId } from '../../i18n/generated-translations';
import { createRuntimePhraseResolver } from '../breathing-web/runtime-phrases';
import { BreathCalibrator } from './BreathCalibrator';

interface ButtonStyle { width?: number; flexBasis?: number; paddingHorizontal: number }

const app = vi.hoisted(() => ({
  locale: 'en-us',
  buttons: new Map<string, { width: number; padding: number; fontSize: number; press: () => void }>(),
  hold: null as unknown as { onActivate: () => void; onDeactivate: (event: { canceled: boolean }) => void },
}));
const glyphs = vi.hoisted(() => (text: string, size: number) => text.length * size * 0.6);

vi.mock('react-native', () => ({
  AccessibilityInfo: { announceForAccessibility: vi.fn() },
  StyleSheet: { create: (styles: unknown) => styles, absoluteFill: {} },
  Text: () => null,
  View: ({ children }: { children?: ReactNode }) => children,
  // Like Yoga on iOS, a mounted view keeps the first flexBasis it was given, but follows its width.
  Pressable: function Pressable({ children, style, onPress }: {
    children: ReactNode[]; style: [unknown, ButtonStyle]; onPress: () => void;
  }) {
    const [basis] = useState(style[1].flexBasis);
    const text = children.at(-1) as ReactElement<{ children: string; style: [unknown, { fontSize: number }] }>;
    const label = text.props.children;
    useLayoutEffect(() => {
      app.buttons.set(label, {
        width: basis ?? style[1].width ?? 0, padding: style[1].paddingHorizontal,
        fontSize: text.props.style[1].fontSize, press: onPress,
      });
      return () => { app.buttons.delete(label); };
    });
    return null;
  },
}));
vi.mock('react-native-gesture-handler', () => ({
  GestureDetector: ({ children }: { children?: ReactNode }) => children,
  useLongPressGesture: (gesture: typeof app.hold) => { app.hold = gesture; },
}));
vi.mock('react-native-reanimated', () => ({ default: { View: () => null } }));
vi.mock('../../../modules/breathing-canvas', () => ({ textWidth: glyphs }));
vi.mock('./Icon', () => ({ Icon: () => null }));
vi.mock('../../i18n/useMobileLocale', () => ({
  useMobileLocale: () => {
    const { resolve } = createRuntimePhraseResolver(app.locale as MobileLocaleId);
    return { tRuntime: (...args: Parameters<typeof resolve>) => resolve(...args).text };
  },
}));

describe('breath calibrator buttons', () => {
  let root: ReturnType<typeof createHeadlessRoot>;
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['performance', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    root = createHeadlessRoot();
  });
  afterEach(() => {
    root.unmount();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const open = (locale: string, scale: number) => {
    app.locale = locale;
    act(() => root.render(
      <BreathCalibrator theme="dark" scale={scale} mode={ModeName.Coherent} reduceMotion formatDecimal={String}
        onHaptic={() => {}} onApply={() => {}} onCancel={() => {}} />,
    ));
  };
  const breatheOut = () => {
    act(() => app.hold.onActivate());
    act(() => { vi.advanceTimersByTime(6000); });
    act(() => app.hold.onDeactivate({ canceled: false }));
  };
  const expectWholeWordsInEqualColumns = (count: number) => {
    const buttons = [...app.buttons];
    expect(buttons).toHaveLength(count);
    expect(new Set(buttons.map(([, { width }]) => width)).size).toBe(1);
    for (const [label, { width, padding, fontSize }] of buttons) {
      const word = Math.max(...label.split(' ').map((part) => glyphs(part, fontSize)));
      expect(width - 2 * padding, label).toBeGreaterThanOrEqual(word);
    }
  };

  describe.each(['en-us', 'de-de', 'pl-pl', 'nl-nl', 'ja-jp'])('in %s', (locale) => {
    it.each([1, 1.5, 2])('fit their labels after a calibration at text scale %d', (scale) => {
      open(locale, scale);
      const [back] = app.buttons.keys();
      expectWholeWordsInEqualColumns(1);

      breatheOut();
      expect(app.buttons.has(back)).toBe(false);
      expectWholeWordsInEqualColumns(2);

      const [tryAgain] = app.buttons.values();
      act(() => tryAgain.press());
      expect([...app.buttons.keys()]).toEqual([back]);
      breatheOut();
      expectWholeWordsInEqualColumns(2);
    });
  });

  it('follow a text size changed while the result is showing', () => {
    open('en-us', 1);
    breatheOut();
    open('en-us', 2);
    expectWholeWordsInEqualColumns(2);
  });
});
