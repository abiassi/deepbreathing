import { useEffect, useState } from 'react';
import { AppState, Switch, Text, View, useWindowDimensions } from 'react-native';

import { practice } from '../../breathing/practice';
import { useMobileLocale } from '../../i18n/useMobileLocale';
import { palette, type MobileTheme } from '../mobile-theme';
import { WholeWordText } from './WholeWordText';

export function HealthSetting({ theme }: { theme: MobileTheme }) {
  const { tShell } = useMobileLocale();
  const { fontScale } = useWindowDimensions();
  const colors = palette[theme];
  const [status, setStatus] = useState(() => practice?.healthStatus());
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') setStatus(practice?.healthStatus());
    });
    return () => subscription.remove();
  }, []);
  const toggle = async (value: boolean) => {
    setBusy(true);
    setFailed(false);
    try {
      setStatus(await practice?.enableHealth(value));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <WholeWordText size={16 * fontScale} style={{ flex: 1, color: colors.text, fontWeight: '600' }}>{tShell('health_title')}</WholeWordText>
        <Switch accessibilityLabel={tShell('health_title')} disabled={busy || status === 'unavailable' || status === 'denied'}
          value={status === 'on'} onValueChange={toggle} />
      </View>
      <Text style={{ color: colors.subtle, lineHeight: 20 }}>
        {tShell(failed ? 'health_error' : status === 'denied' ? 'health_denied' :
          status === 'unavailable' ? 'health_unavailable' : 'health_detail')}
      </Text>
    </View>
  );
}
