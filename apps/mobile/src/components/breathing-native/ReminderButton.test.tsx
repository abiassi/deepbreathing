import { act, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ModeName } from '@resonance/domain';

import { createHeadlessRoot } from '../../headless-root';
import { ReminderButton } from './ReminderButton';

const device = vi.hoisted(() => ({ languages: ['en-US'], uses24hourClock: false as boolean | null, minutes: 0 }));
const texts = vi.hoisted(() => new Set<string>());

vi.mock('react-native', () => ({
  AppState: { addEventListener: () => ({ remove() {} }) },
  Linking: {},
  Modal: () => null,
  Pressable: ({ children }: { children?: ReactNode }) => children,
  ScrollView: () => null,
  Switch: () => null,
  Text: ({ children }: { children: string }) => { texts.add(children); return null; },
  View: ({ children }: { children?: ReactNode }) => children,
  useWindowDimensions: () => ({ fontScale: 1 }),
}));
vi.mock('../../../modules/breathing-canvas', () => ({ textWidth: () => 0 }));
vi.mock('expo', () => ({ requireNativeView: () => () => null }));
vi.mock('expo-localization', () => ({
  useLocales: () => device.languages.map((languageTag) => ({ languageTag, languageCode: languageTag.split('-')[0] })),
  useCalendars: () => [{ uses24hourClock: device.uses24hourClock }],
}));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: {} }));
vi.mock('../../breathing/practice', () => ({
  practice: { reminder: async () => ({ minutes: device.minutes, setup: '', denied: false }) },
}));
// The app language stays English throughout. The time has to follow the device instead.
vi.mock('../../i18n/useMobileLocale', () => ({
  useMobileLocale: () => ({ bcp47: 'en-US', tShell: (key: string) => key, modeInfo: () => ({ name: 'Box' }) }),
}));

describe('saved reminder time', () => {
  let root: ReturnType<typeof createHeadlessRoot>;
  beforeEach(() => { root = createHeadlessRoot(); });
  afterEach(() => {
    root.unmount();
    vi.unstubAllGlobals();
  });

  const show = async (languages: string[], uses24hourClock: boolean | null, minutes: number) => {
    Object.assign(device, { languages, uses24hourClock, minutes });
    texts.clear();
    await act(async () => root.render(
      <ReminderButton theme="dark" setup={{ mode: ModeName.Box, speed: 1, duration: 60, muted: false, soundscape: 'melodic' }} />,
    ));
    const [title, time] = [...texts].join('').split(' · ');
    expect(title).toBe('reminder_title');
    return time.replace(/\s/g, ' ');
  };

  it.each([
    ['a 24-hour region', ['en-DE'], true, 1239, '20:39'],
    ['the 24-hour switch in a 12-hour region', ['en-US'], true, 1239, '20:39'],
    ['the 12-hour switch in a 24-hour region', ['de-DE'], false, 1239, '8:39 PM'],
    ['a 12-hour region', ['en-US'], false, 1239, '8:39 PM'],
    ['midnight on a 12-hour clock in a 12-hour region', ['en-US'], false, 5, '12:05 AM'],
    ['midnight on a 12-hour clock in a 24-hour region', ['de-DE'], false, 5, '12:05 AM'],
    ['noon on a 12-hour clock in a 12-hour region', ['en-US'], false, 750, '12:30 PM'],
    ['noon on a 12-hour clock in a 24-hour region', ['de-DE'], false, 750, '12:30 PM'],
    ['noon on a 24-hour clock in a 12-hour region', ['en-US'], true, 750, '12:30'],
    ['noon on a 24-hour clock in a 24-hour region', ['de-DE'], true, 750, '12:30'],
    ['the language of the device, not of the app', ['ja-JP'], false, 1239, '午後8:39'],
    ['the first device language the app ships in', ['ko-KR', 'en-US'], false, 1239, '8:39 PM'],
  ])('follows %s', async (_name, languages, uses24hourClock, minutes, expected) => {
    expect(await show(languages, uses24hourClock, minutes)).toBe(expected);
  });

  it.each(['en-US', 'de-DE'])('writes midnight as hour zero on a 24-hour clock in %s', async (language) => {
    expect(await show([language], true, 5)).toMatch(/^0?0:05$/);
  });

  it('updates when the clock setting changes', async () => {
    expect(await show(['en-US'], false, 1239)).toBe('8:39 PM');
    expect(await show(['en-US'], true, 1239)).toBe('20:39');
  });
});
