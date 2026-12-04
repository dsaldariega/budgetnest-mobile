import "react-native-gesture-handler";

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { DatabaseProvider } from "@/database/provider";
import { GoogleDriveProvider } from "@/context/google-drive-context";
import { ThemePreferenceProvider } from "@/context/theme-context";
import { useAppTheme } from "@/theme/use-app-theme";
import { ToastProvider } from "@/context/toast-context";
import { useReducedMotion } from "react-native-reanimated";

function RootNavigator() {
  const { mode, loading, palette } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const pushScreenOptions = {
    presentation: "card" as const,
    animation: reducedMotion ? "fade" as const : "slide_from_right" as const,
    animationMatchesGesture: true,
  };

  if (loading) {
    return <View style={{ flex: 1, backgroundColor: palette.background }} />;
  }

  return (
    <>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: reducedMotion ? "fade" : "default",
          contentStyle: { backgroundColor: palette.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="welcome" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="budgets" options={pushScreenOptions} />
        <Stack.Screen name="goals" options={pushScreenOptions} />
        <Stack.Screen name="loans" options={pushScreenOptions} />
        <Stack.Screen name="subscriptions" options={pushScreenOptions} />
        <Stack.Screen name="settings" options={pushScreenOptions} />
        <Stack.Screen name="recurring" options={pushScreenOptions} />
        <Stack.Screen name="reports" options={pushScreenOptions} />
        <Stack.Screen name="activity-log" options={pushScreenOptions} />
        <Stack.Screen name="about" options={pushScreenOptions} />
        <Stack.Screen name="privacy" options={pushScreenOptions} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <DatabaseProvider>
      <ThemePreferenceProvider>
        <GoogleDriveProvider>
          <ToastProvider>
            <RootNavigator />
          </ToastProvider>
        </GoogleDriveProvider>
      </ThemePreferenceProvider>
    </DatabaseProvider>
  );
}