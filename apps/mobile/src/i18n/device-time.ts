import { resolveDeviceLocale } from './locale-storage';

/**
 * Minutes after midnight, written the way the system time picker shows them: in the device's
 * language, region and hour cycle, even when the app language is overridden.
 */
export function formatDeviceTime(
  minutes: number,
  preferences: readonly { languageTag: string; languageCode: string | null }[],
  uses24HourClock: boolean | null | undefined,
) {
  // The first device language the app ships in is the one iOS gives its native controls.
  const locale = resolveDeviceLocale(preferences, null);
  const tag = preferences.find(({ languageCode }) => languageCode === locale.split('-')[0])?.languageTag ?? locale;
  return new Date(2000, 0, 1, 0, minutes).toLocaleTimeString(tag, {
    hour: 'numeric',
    minute: '2-digit',
    // The 24-hour switch is separate from the region, so the tag alone does not carry it.
    ...(uses24HourClock == null ? {} : uses24HourClock ? { hourCycle: 'h23' } : { hour12: true }),
  });
}
