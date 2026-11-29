import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAppTheme } from "@/theme/use-app-theme";
import { radius, spacing, typography } from "@/theme/tokens";

type ToastKind = "success" | "error" | "info";
type ToastState = { message: string; kind: ToastKind } | null;
type ToastContextValue = { showToast: (message: string, kind?: ToastKind) => void };

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const { palette } = useAppTheme();
  const [toast, setToast] = useState<ToastState>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(() => {
    Animated.timing(opacity, { toValue: 0, duration: 150, useNativeDriver: true }).start(() => setToast(null));
  }, [opacity]);

  const showToast = useCallback((message: string, kind: ToastKind = "info") => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ message, kind });
    opacity.setValue(0);
    Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    timer.current = setTimeout(dismiss, 3000);
  }, [dismiss, opacity]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast ? (
        <Animated.View style={[styles.host, { opacity }]}>
          <Pressable
            accessibilityRole="alert"
            accessibilityLabel={toast.message}
            onPress={dismiss}
            style={[styles.toast, { backgroundColor: palette.surface, borderColor: toast.kind === "success" ? palette.success : toast.kind === "error" ? palette.expense : palette.primary }]}
          >
            <View style={[styles.icon, { backgroundColor: toast.kind === "success" ? palette.successSoft : toast.kind === "error" ? palette.dangerSoft : palette.primarySoft }]}>
              <MaterialCommunityIcons
                name={toast.kind === "success" ? "check-circle-outline" : toast.kind === "error" ? "alert-circle-outline" : "information-outline"}
                size={19}
                color={toast.kind === "success" ? palette.success : toast.kind === "error" ? palette.expense : palette.primary}
              />
            </View>
            <Text style={[styles.message, { color: palette.text }]}>{toast.message}</Text>
          </Pressable>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const value = useContext(ToastContext);
  if (!value) throw new Error("useToast must be used inside ToastProvider");
  return value;
}

const styles = StyleSheet.create({
  host: { position: "absolute", left: spacing.md, right: spacing.md, bottom: spacing.xl, zIndex: 1000 },
  toast: { minHeight: 52, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  icon: { width: 32, height: 32, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  message: { flex: 1, fontSize: typography.bodySmall, lineHeight: 18, fontWeight: "600" },
});
