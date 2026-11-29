import "react-native-gesture-handler";

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { DatabaseProvider } from "@/database/provider";
import { GoogleAuthProvider } from "@/context/google-auth-context";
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
        <Stack.Screen name="goals" options={slideScreenOptions} />
        <Stack.Screen name="loans" options={slideScreenOptions} />
        <Stack.Screen name="subscriptions" options={slideScreenOptions} />
        <Stack.Screen name="settings" options={slideScreenOptions} />
        <Stack.Screen name="recurring" options={slideScreenOptions} />
        <Stack.Screen name="reports" options={slideScreenOptions} />
        <Stack.Screen name="activity-log" options={slideScreenOptions} />
        <Stack.Screen name="about" options={slideScreenOptions} />
        <Stack.Screen name="privacy" options={slideScreenOptions} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <DatabaseProvider>
      <ThemePreferenceProvider>
        <GoogleAuthProvider>
          <ToastProvider>
            <RootNavigator />
          </ToastProvider>
        </GoogleAuthProvider>
      </ThemePreferenceProvider>
    </DatabaseProvider>
  );
}