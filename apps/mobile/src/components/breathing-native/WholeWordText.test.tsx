import { act, useLayoutEffect } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { createHeadlessRoot } from '../../headless-root';
import { WholeWordText } from './WholeWordText';

const line = vi.hoisted(() => ({ width: 0, fontSize: 0 }));

vi.mock('react-native', () => ({
  Text: function Text({ style, onLayout }: { style: [unknown, { fontSize: number }]; onLayout: (event: unknown) => void }) {
    useLayoutEffect(() => { line.fontSize = style[1].fontSize; });
    useLayoutEffect(() => onLayout({ nativeEvent: { layout: { width: line.width } } }), []); // eslint-disable-line react-hooks/exhaustive-deps
    return null;
  },
}));
vi.mock('../../../modules/breathing-canvas', () => ({
  textWidth: (text: string, size: number, _weight: string, letterSpacing: number) => text.length * (size * 0.6 + letterSpacing),
}));

let root: ReturnType<typeof createHeadlessRoot>;
beforeEach(() => { root = createHeadlessRoot(); });
afterEach(() => {
  root.unmount();
  vi.unstubAllGlobals();
});

const drawnSize = (text: string, size: number, width: number, letterSpacing = 0) => {
  line.width = width;
  act(() => root.render(<WholeWordText size={size} letterSpacing={letterSpacing} style={{}}>{text}</WholeWordText>));
  return line.fontSize;
};

it('keeps its size when the text can wrap between words', () => {
  expect(drawnSize('Zdrowie Apple', 40, 180)).toBe(40);
});

it('shrinks until its longest word fits the line', () => {
  const size = drawnSize('Zdrowie Apple', 57, 200);
  expect(size).toBeLessThan(57);
  expect('Zdrowie'.length * size * 0.6).toBeLessThanOrEqual(200);
});

it('counts letter spacing', () => {
  const size = drawnSize('Sitzung', 24, 130, 8);
  expect('Sitzung'.length * (size * 0.6 + 8)).toBeLessThanOrEqual(130);
});
