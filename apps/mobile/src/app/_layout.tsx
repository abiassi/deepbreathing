import { useColorScheme } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { MobileLocaleProvider } from '../i18n/useMobileLocale';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const backgroundColor = colorScheme === 'dark' ? '#221711' : '#fdf8f2';

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor }}>
      <BottomSheetModalProvider>
        <MobileLocaleProvider>
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor } }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="breathe-web" />
          </Stack>
        </MobileLocaleProvider>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}
