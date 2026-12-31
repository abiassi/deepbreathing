import { requireNativeView } from 'expo';
import { useCalendars, useLocales } from 'expo-localization';
import { useEffect, useState } from 'react';
import { AppState, Linking, Modal, Pressable, ScrollView, Switch, Text, View, useWindowDimensions, type ViewProps } from 'react-native';

import { parseReminderSetup, type PracticeSetup } from '../../breathing/restore-experience';
import { practice, type DailyReminder } from '../../breathing/practice';
import { formatDeviceTime } from '../../i18n/device-time';
import { useMobileLocale } from '../../i18n/useMobileLocale';
import { palette, type MobileTheme } from '../mobile-theme';
import { WholeWordText } from './WholeWordText';

const TimePicker = practice && requireNativeView<ViewProps & {
  minutes: number;
  dark: boolean;
  onTime: (event: { nativeEvent: { minutes: number } }) => void;
}>('Practice');

interface Props {
  theme: MobileTheme;
  setup: PracticeSetup;
}

export function ReminderButton({ theme, setup }: Props) {
  const { modeInfo, tShell } = useMobileLocale();
  const locales = useLocales();
  const [calendar] = useCalendars();
  const { fontScale } = useWindowDimensions();
  const colors = palette[theme];
  const [current, setCurrent] = useState<DailyReminder | null>();
  const [minutes, setMinutes] = useState<number | null>(null);
  const [replaceSetup, setReplaceSetup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<'reminder_denied' | 'reminder_error'>();
  useEffect(() => {
    const refresh = () => {
      void practice?.reminder().then(setCurrent).catch(() => setError('reminder_error'));
    };
    refresh();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, []);
  if (!practice || !TimePicker || (current === undefined && !error)) return null;
  const previous = parseReminderSetup(current?.setup ?? null);
  const target = previous && !replaceSetup ? previous : setup;
  const title = tShell('reminder_title');
  const time = current && formatDeviceTime(current.minutes, locales, calendar?.uses24hourClock);
  const denied = current?.denied || error === 'reminder_denied';
  const save = async (remove: boolean) => {
    if (!practice || minutes === null || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      if (remove) {
        await practice.cancel();
        setCurrent(null);
      } else {
        const raw = JSON.stringify(target);
        if (!await practice.schedule(minutes, raw, tShell('reminder_body'))) {
          setError('reminder_denied');
          return;
        }
        setCurrent({ minutes, setup: raw, denied: false });
      }
      setMinutes(null);
    } catch {
      setError('reminder_error');
    } finally {
      setBusy(false);
    }
  };
  const button = (text: string, action: () => void) => (
    <Pressable accessibilityRole="button" disabled={busy} onPress={action}
      style={{ minHeight: 44, justifyContent: 'center', opacity: busy ? 0.5 : 1 }}>
      <WholeWordText size={15 * fontScale} style={{ color: colors.accent, fontWeight: '600' }}>{text}</WholeWordText>
    </Pressable>
  );
  return (
    <View>
      {button(current ? [title, time, previous && modeInfo(previous.mode).name].filter(Boolean).join(' · ') : title, () => {
        setError(undefined);
        setReplaceSetup(false);
        setMinutes(current?.minutes ?? 540);
      })}
      {error === 'reminder_error' && minutes === null && <Text style={{ color: colors.subtle }}>{tShell(error)}</Text>}
      {denied && <Text style={{ color: colors.subtle }}>{tShell('reminder_denied')}</Text>}
      <Modal visible={minutes !== null} transparent animationType="fade" onRequestClose={() => setMinutes(null)}>
        <View style={{ flex: 1, justifyContent: 'center', padding: 16, backgroundColor: 'rgba(20,10,5,0.5)' }}>
          <ScrollView style={{ flexGrow: 0, borderRadius: 22, backgroundColor: colors.card }}
            contentContainerStyle={{ padding: 18 }} accessibilityViewIsModal>
            <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: '700', color: colors.text }}>{title}</Text>
            <Text style={{ marginTop: 6, color: colors.subtle }}>{modeInfo(target.mode).name}</Text>
            {previous && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 }}>
                <Text style={{ flex: 1, color: colors.text }}>{tShell('reminder_use_current')}</Text>
                <Switch accessibilityLabel={tShell('reminder_use_current')} value={replaceSetup}
                  disabled={busy} onValueChange={setReplaceSetup} />
              </View>
            )}
            <TimePicker style={{ height: 216 }} dark={theme === 'dark'} minutes={minutes ?? 540}
              onTime={event => setMinutes(event.nativeEvent.minutes)} />
            {denied && button(tShell('reminder_denied'), () => void Linking.openSettings())}
            {error === 'reminder_error' && <Text style={{ color: colors.text }}>{tShell(error)}</Text>}
            {button(tShell('reminder_save'), () => void save(false))}
            {current && button(tShell('reminder_remove'), () => void save(true))}
            {button(tShell('cancel'), () => setMinutes(null))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
