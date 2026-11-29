import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import { useState } from "react";
import Animated, { cubicBezier, useReducedMotion } from "react-native-reanimated";
import type { ReactNode } from "react";
import { useAppTheme } from "@/theme/use-app-theme";
import { controlSize, motion, radius } from "@/theme/tokens";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";

export function Button({
  label, onPress, variant = "primary", disabled = false, loading = false,
  icon, fullWidth = false, style,
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { palette } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const [pressed, setPressed] = useState(false);
  const background = variant === "primary" ? palette.primary
    : variant === "secondary" ? palette.surfaceElevated
    : variant === "danger" ? palette.expense
    : "transparent";
  const foreground = variant === "primary" || variant === "danger" ? palette.onPrimary
    : variant === "outline" || variant === "ghost" ? palette.primaryText
    : palette.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={({ pressed: nativePressed }) => [
        styles.button,
        { backgroundColor: background, borderColor: variant === "outline" ? palette.border : background, opacity: disabled ? 0.48 : nativePressed ? 0.9 : 1 },
        variant === "outline" && styles.outline,
        variant === "ghost" && styles.ghost,
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      <Animated.View style={[styles.content, {
        transform: [{ scale: pressed && !reducedMotion ? 0.97 : 1 }],
        transitionProperty: "transform",
        transitionDuration: reducedMotion ? "0ms" : `${motion.press}ms`,
        transitionTimingFunction: cubicBezier(0.23, 1, 0.32, 1),
      }]}>
        {loading ? <ActivityIndicator size="small" color={foreground} /> : icon}
        <Text style={[styles.label, { color: foreground }]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  button: { minHeight: controlSize.buttonHeight, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  outline: { backgroundColor: "transparent" },
  ghost: { borderColor: "transparent" },
  fullWidth: { alignSelf: "stretch" },
  label: { fontSize: 14, fontWeight: "700" },
});