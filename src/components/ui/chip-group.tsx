import { ScrollView, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import Animated, { cubicBezier, useReducedMotion } from "react-native-reanimated";
import { useAppTheme } from "@/theme/use-app-theme";
import { controlSize, motion, radius, spacing } from "@/theme/tokens";

export type ChipOption = { value: string; label: string; disabled?: boolean };

export function ChipGroup({
  options, value, onChange, scrollable = false, style,
}: {
  options: ChipOption[];
  value: string;
  onChange: (value: string) => void;
  scrollable?: boolean;
  style?: ViewStyle;
}) {
  const { palette } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const chips = options.map(option => {
    const active = option.value === value;
    return (
      <Pressable
        key={option.value}
        accessibilityRole="button"
        accessibilityState={{ selected: active, disabled: Boolean(option.disabled) }}
        disabled={option.disabled}
        onPress={() => onChange(option.value)}
        style={[styles.chip, { opacity: option.disabled ? 0.45 : 1 }]}
      >
        <Animated.View style={[styles.chipContent, {
          backgroundColor: active ? palette.primarySoft : palette.surface,
          borderColor: active ? palette.primary : palette.border,
          transitionProperty: "backgroundColor, borderColor",
          transitionDuration: reducedMotion ? "0ms" : `${motion.state}ms`,
          transitionTimingFunction: cubicBezier(0.23, 1, 0.32, 1),
        }]}>
          <Animated.Text style={[styles.label, {
            color: active ? palette.primaryText : palette.text,
            transitionProperty: "color",
            transitionDuration: reducedMotion ? "0ms" : `${motion.state}ms`,
            transitionTimingFunction: cubicBezier(0.23, 1, 0.32, 1),
          }]}>{option.label}</Animated.Text>
        </Animated.View>
      </Pressable>
    );
  });
  return scrollable ? (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.row, style]}>{chips}</ScrollView>
  ) : <View style={[styles.row, style]}>{chips}</View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: { minHeight: controlSize.chipHeight, borderRadius: radius.pill, overflow: "hidden" },
  chipContent: { minHeight: controlSize.chipHeight, borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 14, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 13, fontWeight: "700" },
});