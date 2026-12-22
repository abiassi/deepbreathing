import { sheetMaterial } from '../components/SheetSurface';
import { metrics, palette } from '../components/mobile-theme';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type TextInstance,
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  findNodeHandle,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetHandle,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
  type BottomSheetHandleProps,
} from '@gorhom/bottom-sheet';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  getOrCreateGuestId,
  prepareStorageOwner,
  type AccountPracticeSummary,
} from '../sync/session-sync-client';
import AuthActions from './AuthActions';
import { accountAvatarUri } from './account-avatar';
import { accountDeletionFetchOptions, authClient, signOut } from './auth-client';
import { ModeName } from '../components/breathing-web/types';
import { useMobileLocale } from '../i18n/useMobileLocale';

type AccountMessage = 'auth_sign_out_failed' | 'auth_delete_start_failed' | 'delete_account_check_email';

interface AccountUser {
  id?: string | null;
  email: string;
  name?: string | null;
  image?: string | null;
}

interface Props {
  open: boolean;
  theme: 'light' | 'dark';
  user: AccountUser | null;
  practice: AccountPracticeSummary | null;
  onClose: () => void;
  onPrivacyChoices?: () => void;
}

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function recentDays(count: number) {
  const today = new Date();
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (count - 1 - index));
    return dateKey(date);
  });
}

export default function AccountSheet({ open, theme, user, practice, onClose, onPrivacyChoices }: Props) {
  const sheetRef = useRef<BottomSheet>(null);
  const titleRef = useRef<TextInstance>(null);
  const insets = useSafeAreaInsets();
  const { bcp47, modeInfo, privacyPolicyUrl, tShell } = useMobileLocale();
  const [message, setMessage] = useState<AccountMessage | null>(null);
  const [sheetIndex, setSheetIndex] = useState(-1);
  const [pendingAction, setPendingAction] = useState<'signOut' | 'delete' | null>(null);
  const dark = theme === 'dark';
  const { card, text, subtle, border, accent } = palette[theme];
  const snapPoints = useMemo(() => user ? ['68%', '92%'] : ['58%', '88%'], [user]);
  const days = useMemo(() => recentDays(28), []);
  const activeDays = useMemo(() => new Set(practice?.activeDays ?? []), [practice?.activeDays]);
  const sheetVisible = open && sheetIndex >= 0;
  const currentMode = Object.values(ModeName).find((mode) => mode === practice?.currentMode);
  const numberFormat = useMemo(() => new Intl.NumberFormat(bcp47), [bcp47]);
  const dateFormat = useMemo(
    () => new Intl.DateTimeFormat(bcp47, { dateStyle: 'long' }),
    [bcp47],
  );

  const closeSheet = useCallback(() => {
    sheetRef.current?.close();
  }, []);

  const focusTitle = useCallback(() => {
    const tag = findNodeHandle(titleRef.current);
    if (tag != null) AccessibilityInfo.setAccessibilityFocus(tag);
  }, []);

  useEffect(() => {
    if (!sheetVisible) return;
    const timer = setTimeout(focusTitle, 260);
    return () => clearTimeout(timer);
  }, [focusTitle, sheetVisible]);

  useEffect(() => {
    if (pendingAction === 'signOut') {
      AccessibilityInfo.announceForAccessibility(tShell('signing_out'));
    } else if (pendingAction === 'delete') {
      AccessibilityInfo.announceForAccessibility(tShell('delete_account_requesting'));
    } else if (message) {
      AccessibilityInfo.announceForAccessibility(tShell(message));
    }
  }, [message, pendingAction, tShell]);

  // Plain BottomSheet (not BottomSheetModal): present() on the modal variant
  // no-ops silently under reanimated 4 / RN new architecture, which left the
  // account button doing nothing. ModeLibrarySheet uses this same pattern.
  useEffect(() => {
    if (open) sheetRef.current?.snapToIndex(0);
    else sheetRef.current?.close();
  }, [open]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.45}
        pressBehavior="close"
        accessible
        accessibilityRole="button"
        accessibilityLanguage={bcp47}
        accessibilityLabel={tShell('account_sheet_dismiss')}
        accessibilityHint={tShell('double_tap_close')}
      />
    ),
    [bcp47, tShell],
  );

  const renderHandle = useCallback(
    (props: BottomSheetHandleProps) => (
      <BottomSheetHandle
        {...props}
        accessible={sheetVisible}
        accessibilityElementsHidden={!sheetVisible}
        importantForAccessibility={sheetVisible ? 'yes' : 'no-hide-descendants'}
        accessibilityRole="adjustable"
        accessibilityLanguage={bcp47}
        accessibilityLabel={tShell('account_sheet_handle')}
        accessibilityHint={tShell('account_sheet_handle_hint')}
      />
    ),
    [bcp47, sheetVisible, tShell],
  );

  const requestDeletion = useCallback(async () => {
    setPendingAction('delete');
    setMessage(null);
    try {
      const result = await authClient.deleteUser({ callbackURL: '/' }, accountDeletionFetchOptions(bcp47));
      setMessage(result.error ? 'auth_delete_start_failed' : 'delete_account_check_email');
    } catch {
      setMessage('auth_delete_start_failed');
    } finally {
      setPendingAction(null);
    }
  }, [bcp47]);

  const confirmDeletion = useCallback(() => {
    Alert.alert(
      tShell('delete_account_start_title'),
      tShell('delete_account_body'),
      [
        { text: tShell('cancel'), style: 'cancel' },
        {
          text: tShell('delete_account'),
          style: 'destructive',
          onPress: () => void requestDeletion(),
        },
      ],
    );
  }, [requestDeletion, tShell]);

  const signOutAccount = useCallback(async () => {
    setPendingAction('signOut');
    setMessage(null);
    try {
      const result = await signOut();
      if (result && 'error' in result && result.error) {
        setMessage('auth_sign_out_failed');
        return;
      }
      const guestId = await getOrCreateGuestId();
      await prepareStorageOwner({ kind: 'guest', id: guestId });
      AccessibilityInfo.announceForAccessibility(tShell('signed_out'));
      closeSheet();
    } catch {
      setMessage('auth_sign_out_failed');
    } finally {
      setPendingAction(null);
    }
  }, [closeSheet, tShell]);

  return (
    <BottomSheet
      ref={sheetRef}
      index={-1}
      snapPoints={snapPoints}
      animateOnMount={false}
      enableDynamicSizing={false}
      enablePanDownToClose
      enableContentPanningGesture
      enableHandlePanningGesture
      backdropComponent={open ? renderBackdrop : undefined}
      {...sheetMaterial(theme)}
      handleComponent={renderHandle}
      onChange={setSheetIndex}
      onClose={onClose}
      accessible={false}
      accessibilityRole={null}
      accessibilityLabel={null}
      style={styles.sheet}
    >
      <View
        style={styles.accessibilityContainer}
        accessible={false}
        accessibilityElementsHidden={!sheetVisible}
        importantForAccessibility={sheetVisible ? 'yes' : 'no-hide-descendants'}
        accessibilityViewIsModal={sheetVisible}
        onAccessibilityEscape={closeSheet}
      >
        <BottomSheetScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]}
          showsVerticalScrollIndicator={false}
          accessible={false}
        >
          <View style={styles.header}>
            <View style={styles.headerCopy} accessible={false}>
              <Text style={[styles.eyebrow, { color: subtle }]}>{tShell('your_practice')}</Text>
              <Text
                ref={titleRef}
                style={[styles.title, { color: text }]}
                accessible
                accessibilityRole="header"
              >
                {tShell(user ? 'your_practice' : 'keep_it_with_you')}
              </Text>
            </View>
            <Pressable
              onPress={closeSheet}
              accessibilityRole="button"
              accessibilityLanguage={bcp47}
              accessibilityLabel={tShell('account_sheet_close')}
              accessibilityHint={tShell('double_tap_close')}
              accessibilityState={{ disabled: false }}
              onAccessibilityEscape={closeSheet}
              style={styles.close}
            >
              <Text style={[styles.closeText, { color: subtle }]} accessible={false}>×</Text>
            </Pressable>
          </View>

          {user ? (
            <View style={styles.accountBody}>
              <View style={[styles.identity, { backgroundColor: card, borderColor: border }]}>
                <Image source={accountAvatarUri(user)} style={styles.avatar} contentFit="cover" alt={tShell('account_portrait')} />
                <View style={styles.identityCopy}>
                  <Text style={[styles.accountName, { color: text }]} selectable>{user.name || tShell('your_account')}</Text>
                  <Text style={[styles.email, { color: subtle }]} selectable numberOfLines={1}>{user.email}</Text>
                  <Text style={[styles.syncing, { color: subtle }]}>{tShell('synced_web_phone')}</Text>
                </View>
              </View>

              {practice ? (
                <>
                  <View style={styles.statsRow}>
                    <View style={[styles.stat, { backgroundColor: card, borderColor: border }]}>
                      <Text style={[styles.statValue, { color: text }]} selectable>{numberFormat.format(practice.totalMinutes)}</Text>
                      <Text style={[styles.statLabel, { color: subtle }]} numberOfLines={2} adjustsFontSizeToFit>{tShell('stat_minutes')}</Text>
                    </View>
                    <View style={[styles.stat, { backgroundColor: card, borderColor: border }]}>
                      <Text style={[styles.statValue, { color: text }]} selectable>{numberFormat.format(practice.sessionsCompleted)}</Text>
                      <Text style={[styles.statLabel, { color: subtle }]} numberOfLines={2} adjustsFontSizeToFit>{tShell('stat_sessions')}</Text>
                    </View>
                    <View style={[styles.stat, { backgroundColor: card, borderColor: border }]}>
                      <Text style={[styles.statValue, { color: text }]} selectable>{numberFormat.format(practice.currentStreak)}</Text>
                      <Text style={[styles.statLabel, { color: subtle }]} numberOfLines={2} adjustsFontSizeToFit>{tShell('stat_day_streak')}</Text>
                    </View>
                  </View>

                  {practice.sessionsCompleted > 0 ? (
                    <View style={[styles.gardenCard, { backgroundColor: card, borderColor: border }]}>
                      <View style={styles.sectionHeader}>
                        <Text style={[styles.sectionTitle, { color: text }]} accessibilityRole="header">{tShell('practice_last_28_days')}</Text>
                        <Text style={[styles.sectionMeta, { color: subtle }]}>{tShell('practice_garden')}</Text>
                      </View>
                      <View style={styles.garden} accessibilityLabel={tShell('practice_garden_aria')}>
                        {days.map((day) => (
                          <View
                            key={day}
                            accessible
                            accessibilityRole="image"
                            accessibilityLanguage={bcp47}
                            accessibilityLabel={tShell(activeDays.has(day) ? 'practice_day_active' : 'practice_day_rest', {
                              date: dateFormat.format(new Date(`${day}T00:00:00`)),
                            })}
                            style={[
                              styles.gardenDay,
                              activeDays.has(day)
                                ? { backgroundColor: accent }
                                : { backgroundColor: dark ? '#463329' : '#efe2d6' },
                            ]}
                          />
                        ))}
                      </View>
                      {currentMode ? (
                        <View style={[styles.patternRow, { borderTopColor: border }]}>
                          <Text style={[styles.patternLabel, { color: subtle }]}>{tShell('current_pattern')}</Text>
                          <Text style={[styles.patternValue, { color: text }]} numberOfLines={1}>{modeInfo(currentMode).name}</Text>
                        </View>
                      ) : null}
                    </View>
                  ) : (
                    <View style={[styles.freshStart, { backgroundColor: card, borderColor: border }]}>
                      <View style={[styles.freshOrb, { backgroundColor: accent }]} accessible={false} />
                      <View style={styles.freshCopy}>
                        <Text style={[styles.sectionTitle, { color: text }]}>{tShell('fresh_start')}</Text>
                        <Text style={[styles.freshBody, { color: subtle }]}>{tShell('first_practice_day')}</Text>
                      </View>
                    </View>
                  )}
                </>
              ) : (
                <View style={styles.loadingPractice}>
                  <ActivityIndicator color={accent} accessibilityLabel={tShell('practice_loading')} />
                  <Text style={[styles.loadingText, { color: subtle }]} accessibilityLiveRegion="polite">{tShell('practice_loading')}</Text>
                </View>
              )}

              <Pressable
                style={[styles.action, { borderColor: border }]}
                onPress={() => void signOutAccount()}
                disabled={pendingAction !== null}
                accessibilityRole="button"
                accessibilityLabel={tShell(pendingAction === 'signOut' ? 'signing_out' : 'sign_out')}
                accessibilityState={{ disabled: pendingAction !== null, busy: pendingAction === 'signOut' }}
              >
                {pendingAction === 'signOut' ? <ActivityIndicator color={accent} accessibilityLabel={tShell('signing_out')} /> : <Text style={[styles.actionText, { color: text }]}>{tShell('sign_out')}</Text>}
              </Pressable>
              <Pressable
                style={styles.deleteAction}
                onPress={confirmDeletion}
                disabled={pendingAction !== null}
                accessibilityRole="button"
                accessibilityLanguage={bcp47}
                accessibilityLabel={tShell('delete_account_permanently')}
                accessibilityHint={tShell('delete_account_hint')}
                accessibilityState={{ disabled: pendingAction !== null, busy: pendingAction === 'delete' }}
              >
                {pendingAction === 'delete' ? <ActivityIndicator color={dark ? '#f0a08c' : '#9f352b'} accessibilityLabel={tShell('delete_account_requesting')} /> : <Text style={[styles.deleteText, { color: dark ? '#f0a08c' : '#9f352b' }]}>{tShell('delete_account_permanently')}</Text>}
              </Pressable>
              {pendingAction === 'delete' ? <Text style={[styles.message, { color: subtle }]} accessibilityRole="alert" accessibilityLiveRegion="polite">{tShell('delete_account_requesting')}</Text> : null}
              {message ? <Text style={[styles.message, { color: subtle }]} accessibilityRole="alert" accessibilityLiveRegion="polite" selectable>{tShell(message)}</Text> : null}
            </View>
          ) : (
            <View style={styles.guestBody}>
              <Text style={[styles.bodyCopy, { color: subtle }]}>{tShell('guest_sync_body')}</Text>
              <AuthActions theme={theme} onAuthenticated={closeSheet} />
              <Text style={[styles.privacy, { color: subtle }]}>{tShell('guest_account_optional')}</Text>
            </View>
          )}
          <View style={styles.privacyFooter}>
            {onPrivacyChoices && (
              <Pressable
                style={styles.privacyLinkButton}
                onPress={onPrivacyChoices}
                accessibilityRole="button"
                accessibilityLanguage={bcp47}
                accessibilityLabel={tShell('privacy_choices_open')}
              >
                <Text style={[styles.privacyLink, { color: accent }]}>{tShell('privacy_choices')}</Text>
              </Pressable>
            )}
            <Pressable
              style={styles.privacyLinkButton}
              onPress={() => void Linking.openURL(privacyPolicyUrl(Platform.OS))}
              accessibilityRole="link"
              accessibilityLanguage={bcp47}
              accessibilityLabel={tShell('privacy_policy_open')}
              accessibilityHint={tShell('privacy_policy_hint')}
            >
              <Text style={[styles.privacyLink, { color: accent }]}>{tShell('privacy_policy')}</Text>
            </Pressable>
          </View>
        </BottomSheetScrollView>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheet: { zIndex: 100 },
  accessibilityContainer: { flex: 1 },
  content: { paddingHorizontal: metrics.gutter, paddingTop: 8 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 },
  headerCopy: { flex: 1, minWidth: 0 },
  eyebrow: { fontSize: 11, letterSpacing: 2.2, fontWeight: '700', textTransform: 'uppercase' },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '700', marginTop: 6, letterSpacing: -0.5 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginTop: -6, marginRight: -8 },
  closeText: { fontSize: 32, lineHeight: 34 },
  guestBody: { paddingTop: 28, gap: 22 },
  bodyCopy: { fontSize: metrics.bodySize, lineHeight: 24 },
  privacy: { fontSize: metrics.labelSize, textAlign: 'center', paddingTop: 2 },
  privacyFooter: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 20, alignItems: 'center', paddingTop: 4, paddingBottom: 4 },
  privacyLinkButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  privacyLink: { fontSize: metrics.labelSize, fontWeight: '600', textDecorationLine: 'underline' },
  accountBody: { paddingTop: 22, gap: 14 },
  identity: { padding: 14, borderRadius: metrics.cardRadius, borderWidth: StyleSheet.hairlineWidth, flexDirection: 'row', alignItems: 'center', gap: 13 },
  avatar: { width: 54, height: 54, borderRadius: 27 },
  identityCopy: { flex: 1, minWidth: 0 },
  accountName: { fontSize: 17, fontWeight: '700' },
  email: { fontSize: metrics.labelSize, marginTop: 2 },
  syncing: { fontSize: 12, marginTop: 7 },
  statsRow: { flexDirection: 'row', gap: 9 },
  stat: { flex: 1, minHeight: 82, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontSize: 24, fontWeight: '700', fontVariant: ['tabular-nums'] },
  statLabel: { fontSize: 10, marginTop: 4, paddingHorizontal: 4, textAlign: 'center', textTransform: 'uppercase', letterSpacing: 0.7 },
  gardenCard: { borderRadius: metrics.cardRadius, borderWidth: StyleSheet.hairlineWidth, padding: 16 },
  sectionHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  sectionTitle: { fontSize: metrics.bodySize, fontWeight: '700' },
  sectionMeta: { fontSize: 11 },
  garden: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingTop: 16 },
  gardenDay: { width: 14, height: 14, borderRadius: 4 },
  patternRow: { marginTop: 16, paddingTop: 13, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  patternLabel: { fontSize: 12 },
  patternValue: { flex: 1, textAlign: 'right', fontSize: 12, fontWeight: '600' },
  freshStart: { padding: 18, borderRadius: metrics.cardRadius, borderWidth: StyleSheet.hairlineWidth, flexDirection: 'row', alignItems: 'center', gap: 14 },
  freshOrb: { width: 42, height: 42, borderRadius: 21, opacity: 0.9 },
  freshCopy: { flex: 1 },
  freshBody: { fontSize: metrics.labelSize, lineHeight: 19, marginTop: 3 },
  loadingPractice: { minHeight: 110, alignItems: 'center', justifyContent: 'center', gap: 10 },
  loadingText: { fontSize: metrics.labelSize },
  action: { height: 50, borderRadius: 15, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  actionText: { fontSize: 15, fontWeight: '600' },
  deleteAction: { height: 46, alignItems: 'center', justifyContent: 'center' },
  deleteText: { color: '#bd4c3e', fontSize: 14, fontWeight: '600' },
  message: { textAlign: 'center', fontSize: 12 },
});
