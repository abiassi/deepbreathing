import { sheetMaterial } from './SheetSurface';
import { metrics, palette } from './mobile-theme';
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  type ViewInstance,
  AccessibilityInfo,
  findNodeHandle,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetHandle,
  BottomSheetScrollView,
  useBottomSheetInternal,
  useGestureEventsHandlersDefault,
  useScrollEventsHandlersDefault,
  type BottomSheetBackdropProps,
  type BottomSheetHandleProps,
  type GestureEventsHandlersHookType,
} from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { ModeName, BREATHING_PATTERNS } from './breathing-web/constants';
import { LAUNCH_CURVES, LAUNCH_TIMING, scaleLaunchMs } from './breathing-web/launch-choreography';
import { useMobileLocale } from '../i18n/useMobileLocale';

const SHIPPED_MODES = [
  ModeName.Box,
  ModeName.Relax,
  ModeName.Coherent,
  ModeName.Sigh,
  ModeName.Ujjayi,
  ModeName.Belly,
  ModeName.PursedLip,
];

export interface ModeLibraryHandle {
  expanded: boolean;
  /** Back to the tab at the bottom, from any position. Never closes the sheet. */
  collapse: () => void;
}

interface Props {
  ref?: React.Ref<ModeLibraryHandle>;
  theme: 'light' | 'dark';
  hidden?: boolean;
  launchRevealed?: boolean;
  launchFadeDurationMs?: number;
  activeModeName: string | null;
  onSelectMode: (mode: ModeName) => void;
}

const ROW_HEIGHT = 62;
const HANDLE_HEIGHT = metrics.handleHeight;
const DRAWER_LABEL_HEIGHT = metrics.target;
// ANIMATION_SOURCE.GESTURE, which the library does not export.
const FROM_GESTURE = 2;

function relativeLuminance(hex: string) {
  const channels = hex.slice(1).match(/../g)?.map((value) => Number.parseInt(value, 16) / 255);
  if (!channels || channels.length !== 3) return 0;
  return channels.reduce((sum, channel, index) => {
    const linear = channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    return sum + linear * [0.2126, 0.7152, 0.0722][index];
  }, 0);
}

function contrastRatio(foreground: string, background: string) {
  const light = Math.max(relativeLuminance(foreground), relativeLuminance(background));
  const dark = Math.min(relativeLuminance(foreground), relativeLuminance(background));
  return (light + 0.05) / (dark + 0.05);
}

function accessibleTint(color: string, background: string) {
  // The mode swatches are intentionally saturated, but the lightest swatches
  // do not carry a 3:1 boundary contrast on the warm sheet. A darker fallback
  // keeps the selected checkmark legible without changing the swatch itself.
  if (contrastRatio(color, background) >= 3) return color;
  return relativeLuminance(background) > 0.5 ? '#8a4b1b' : '#e8d5b7';
}

export default function ModeLibrarySheet({
  ref,
  theme,
  hidden = false,
  launchRevealed = true,
  launchFadeDurationMs = scaleLaunchMs(LAUNCH_TIMING.CHROME_DURATION_MS),
  activeModeName,
  onSelectMode,
}: Props) {
  const { bcp47, modeInfo, tShell } = useMobileLocale();
  const insets = useSafeAreaInsets();
  const { height: windowHeight, fontScale } = useWindowDimensions();
  const scrollY = useSharedValue(0);
  const contentHeight = useSharedValue(0);
  const viewportHeight = useSharedValue(0);
  const launchOpacity = useSharedValue(launchRevealed ? 1 : 0);
  const [rowsHeight, setRowsHeight] = useState(ROW_HEIGHT * SHIPPED_MODES.length);
  const [labelHeight, setLabelHeight] = useState(DRAWER_LABEL_HEIGHT);
  const sheetRef = useRef<BottomSheet>(null);
  const drawerLabelRef = useRef<ViewInstance>(null);
  const prevHiddenRef = useRef(hidden);
  const [sheetIndex, setSheetIndex] = useState(0);
  const collapsing = useSharedValue(false);
  const collapsedHeight = HANDLE_HEIGHT + Math.max(DRAWER_LABEL_HEIGHT, labelHeight) + insets.bottom;
  const expandedHeight = Math.max(
    collapsedHeight + 1,
    Math.min(HANDLE_HEIGHT + labelHeight + rowsHeight + insets.bottom, windowHeight * 0.85),
  );
  const useModeScrollHandlers: typeof useScrollEventsHandlersDefault = (ref, offset) => {
    const handlers = useScrollEventsHandlersDefault(ref, offset);
    const originalOnScroll = handlers.handleOnScroll;
    const handleOnScroll: NonNullable<typeof handlers.handleOnScroll> = useCallback((event, context) => {
      'worklet';
      originalOnScroll?.(event, context);
      scrollY.set(event.contentOffset.y);
      contentHeight.set(event.contentSize.height);
      viewportHeight.set(event.layoutMeasurement.height);
    }, [originalOnScroll]);
    return { ...handlers, handleOnScroll };
  };
  const fadeTiming = { duration: 150, easing: Easing.bezier(0.23, 1, 0.32, 1), reduceMotion: ReduceMotion.System };
  const topFadeStyle = useAnimatedStyle(() => ({
    opacity: withTiming(scrollY.get() > 0 ? 1 : 0, fadeTiming),
  }));
  const bottomFadeStyle = useAnimatedStyle(() => ({
    opacity: withTiming(contentHeight.get() - viewportHeight.get() - Math.max(scrollY.get(), 0) > 1 ? 1 : 0, fadeTiming),
  }));
  const launchOpacityStyle = useAnimatedStyle(() => ({
    opacity: launchOpacity.get(),
  }));
  const snapPoints = useMemo(
    () => [collapsedHeight, expandedHeight],
    [collapsedHeight, expandedHeight],
  );

  const { surface: bg, text, subtle, border: rowSep } = palette[theme];
  const contentHidden = !launchRevealed || hidden || sheetIndex < 0;
  const rowsHidden = contentHidden || sheetIndex !== 1;

  const collapseSheet = useCallback(() => {
    // A hidden sheet comes back collapsed by itself.
    if (hidden) return;
    collapsing.set(true);
    setSheetIndex(0);
    sheetRef.current?.snapToIndex(0);
  }, [collapsing, hidden]);

  // A drag under way when the sheet is told to collapse must not carry it back up.
  const useSheetGestureHandlers: GestureEventsHandlersHookType = () => {
    const { handleOnStart: start, handleOnChange: change, handleOnEnd: end, handleOnFinalize } = useGestureEventsHandlersDefault();
    const { animatedDetentsState, animateToPosition } = useBottomSheetInternal();
    const settle = useCallback(() => {
      'worklet';
      const collapsed = animatedDetentsState.get().detents?.[0];
      if (collapsed !== undefined) animateToPosition(collapsed, FROM_GESTURE);
    }, [animateToPosition, animatedDetentsState]);
    const handleOnStart: typeof start = useCallback((source, event) => {
      'worklet';
      collapsing.set(false);
      start(source, event);
    }, [start]);
    const handleOnChange: typeof change = useCallback((source, event) => {
      'worklet';
      if (collapsing.get()) settle();
      else change(source, event);
    }, [change, settle]);
    const handleOnEnd: typeof end = useCallback((source, event) => {
      'worklet';
      if (collapsing.get()) settle();
      else end(source, event);
    }, [end, settle]);
    return { handleOnStart, handleOnChange, handleOnEnd, handleOnFinalize };
  };

  useImperativeHandle(ref, () => ({
    expanded: !rowsHidden,
    collapse: collapseSheet,
  }), [collapseSheet, rowsHidden]);

  const focusDrawerLabel = useCallback(() => {
    const tag = findNodeHandle(drawerLabelRef.current);
    if (tag != null) AccessibilityInfo.setAccessibilityFocus(tag);
  }, []);

  useEffect(() => {
    if (!launchRevealed || hidden || sheetIndex !== 1) return;
    const timer = setTimeout(focusDrawerLabel, 260);
    return () => clearTimeout(timer);
  }, [focusDrawerLabel, hidden, launchRevealed, sheetIndex]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={1}
        disappearsOnIndex={0}
        opacity={0.45}
        pressBehavior={0}
        accessible
        accessibilityRole="button"
        accessibilityLanguage={bcp47}
        accessibilityLabel={tShell('mode_library_collapse')}
        accessibilityHint={tShell('mode_library_collapse_hint')}
      />
    ),
    [bcp47, tShell],
  );
  const renderHandle = useCallback(
    (props: BottomSheetHandleProps) => (
      <BottomSheetHandle
        {...props}
        accessible={!contentHidden}
        accessibilityElementsHidden={contentHidden}
        importantForAccessibility={contentHidden ? 'no-hide-descendants' : 'yes'}
        accessibilityRole="adjustable"
        accessibilityLanguage={bcp47}
        accessibilityLabel={tShell('mode_library_handle')}
        accessibilityHint={tShell('mode_library_handle_hint')}
      />
    ),
    [bcp47, contentHidden, tShell],
  );
  const handleRowPress = useCallback((mode: ModeName) => {
    onSelectMode(mode);
    setSheetIndex(0);
    sheetRef.current?.snapToIndex(0);
  }, [onSelectMode]);
  const openSheet = useCallback(() => {
    sheetRef.current?.snapToIndex(1);
  }, []);

  useEffect(() => {
    if (!launchRevealed) {
      launchOpacity.set(0);
      return;
    }
    if (launchFadeDurationMs <= 0) {
      launchOpacity.set(1);
      return;
    }
    launchOpacity.set(
      withTiming(1, {
        duration: launchFadeDurationMs,
        easing: Easing.bezier(...LAUNCH_CURVES.CHROME_FADE),
        reduceMotion: ReduceMotion.Never,
      }),
    );
  }, [launchFadeDurationMs, launchOpacity, launchRevealed]);

  useEffect(() => {
    if (prevHiddenRef.current === hidden) return;
    prevHiddenRef.current = hidden;
    if (hidden) sheetRef.current?.close();
    else sheetRef.current?.snapToIndex(0);
  }, [hidden]);

  // Mount at index={0} inside the opacity-gated wrapper so launch fades in
  // cleanly without a 75pt slide; runtime hidden transitions still close/snap.
  return (
    <Animated.View
      pointerEvents={launchRevealed && !hidden ? 'box-none' : 'none'}
      style={[StyleSheet.absoluteFill, styles.sheetContainer, !rowsHidden && styles.expandedContainer, launchOpacityStyle, hidden && styles.hidden]}
    >
      <BottomSheet
        ref={sheetRef}
        index={0}
        snapPoints={snapPoints}
        animateOnMount={false}
        enableDynamicSizing={false}
        enablePanDownToClose={false}
        enableContentPanningGesture
        enableHandlePanningGesture
        gestureEventsHandlersHook={useSheetGestureHandlers}
        backdropComponent={renderBackdrop}
        {...sheetMaterial(theme)}
        handleComponent={renderHandle}
        onAnimate={(_fromIndex, toIndex) => setSheetIndex(toIndex)}
        onChange={setSheetIndex}
        accessible={false}
        accessibilityRole={null}
        accessibilityLabel={null}
        style={styles.sheet}
      >
        <View
          style={{ height: expandedHeight - HANDLE_HEIGHT }}
          accessible={false}
          accessibilityElementsHidden={contentHidden}
          importantForAccessibility={contentHidden ? 'no-hide-descendants' : 'yes'}
          accessibilityViewIsModal={sheetIndex === 1 && !hidden && launchRevealed}
          onAccessibilityEscape={collapseSheet}
        >
        <Pressable
          ref={drawerLabelRef}
          onPress={() => {
            if (sheetIndex === 1) {
              setSheetIndex(0);
              sheetRef.current?.snapToIndex(0);
            } else openSheet();
          }}
          style={[styles.drawerLabel, sheetIndex === 1
            ? { minHeight: DRAWER_LABEL_HEIGHT }
            : { paddingBottom: insets.bottom, minHeight: DRAWER_LABEL_HEIGHT + insets.bottom }]}
          onLayout={(event) => {
            setLabelHeight(event.nativeEvent.layout.height - (sheetIndex === 1 ? 0 : insets.bottom));
          }}
          accessibilityRole="button"
          accessibilityLanguage={bcp47}
          accessibilityLabel={tShell(sheetIndex === 1 ? 'mode_library_collapse' : 'mode_library_open')}
          accessibilityHint={tShell(sheetIndex === 1 ? 'mode_library_collapse_hint' : 'mode_library_choose_hint')}
          accessibilityState={{ expanded: sheetIndex === 1 }}
          onAccessibilityEscape={collapseSheet}
        >
          <Text style={[styles.drawerLabelText, { color: subtle }]}>{tShell('modes')}</Text>
        </Pressable>
        <View style={styles.scrollContainer} onLayout={(event) => viewportHeight.set(event.nativeEvent.layout.height)}>
          <BottomSheetScrollView
            scrollEventsHandlersHook={useModeScrollHandlers}
            onContentSizeChange={(_width, height) => contentHeight.set(height)}
            contentContainerStyle={[styles.rowList, { paddingBottom: insets.bottom }]}
            showsVerticalScrollIndicator
            accessible={false}
          >
            <View
              onLayout={(event) => setRowsHeight(event.nativeEvent.layout.height)}
              accessible={false}
              accessibilityElementsHidden={rowsHidden}
              importantForAccessibility={rowsHidden ? 'no-hide-descendants' : 'yes'}
            >
              {SHIPPED_MODES.map((mode, index) => {
                const { name, phaseLabel, use } = modeInfo(mode);
                const { color } = BREATHING_PATTERNS[mode];
                const active = (activeModeName ?? ModeName.Box) === mode;
                const checkColor = accessibleTint(color, bg);
                return (
                  <Pressable
                    key={mode}
                    style={({ pressed }) => [
                      styles.row,
                      index < SHIPPED_MODES.length - 1 && { borderBottomColor: rowSep, borderBottomWidth: StyleSheet.hairlineWidth },
                      pressed && styles.pressed,
                    ]}
                    onPress={() => handleRowPress(mode)}
                    accessibilityRole="radio"
                    accessibilityLanguage={bcp47}
                    accessibilityLabel={tShell('mode_library_row_aria', { name, phaseLabel, use })}
                    accessibilityHint={tShell('mode_library_switch_hint')}
                    aria-checked={active}
                    accessibilityValue={{ text: tShell(active ? 'mode_selected' : 'mode_not_selected') }}
                  >
                    <View style={styles.rowText} accessible={false}>
                      <View style={styles.titleRow}>
                        <View style={[styles.dot, { backgroundColor: color, marginTop: Math.max(0, (18 * fontScale - 12) / 2) }]} />
                        <Text style={[styles.modeName, { color: text }]}>{name}</Text>
                      </View>
                      <Text style={[styles.modeDetail, { color: subtle }]}>{phaseLabel} · {use}</Text>
                    </View>
                    {active ? <Text style={[styles.check, { color: checkColor }]} accessible={false}>✓</Text> : null}
                  </Pressable>
                );
              })}
            </View>
          </BottomSheetScrollView>
          <Animated.View pointerEvents="none" style={[styles.fade, styles.topFade, topFadeStyle]}>
            <LinearGradient colors={[bg, `${bg}00`]} style={StyleSheet.absoluteFill} />
          </Animated.View>
          <Animated.View pointerEvents="none" style={[styles.fade, styles.bottomFade, bottomFadeStyle]}>
            <LinearGradient colors={[`${bg}00`, bg]} style={StyleSheet.absoluteFill} />
          </Animated.View>
        </View>
      </View>
      </BottomSheet>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hidden: { display: 'none' },
  sheetContainer: { zIndex: 90 },
  expandedContainer: { zIndex: 99 },
  sheet: { zIndex: 90 },
  rowList: { paddingHorizontal: metrics.gutter },
  scrollContainer: { flex: 1 },
  fade: { position: 'absolute', left: 0, right: 0, height: 24 },
  topFade: { top: 0 },
  bottomFade: { bottom: 0 },
  drawerLabel: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  drawerLabelText: { fontSize: metrics.labelSize, fontWeight: '600', letterSpacing: 0.5 },
  row: { minHeight: ROW_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 },
  pressed: { opacity: 0.62 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  rowText: { flex: 1 },
  modeName: { flex: 1, fontSize: metrics.bodySize, fontWeight: '600' },
  modeDetail: { fontSize: metrics.labelSize, marginTop: 3, marginLeft: 26 },
  check: { fontSize: 16, fontWeight: '700' },
});
