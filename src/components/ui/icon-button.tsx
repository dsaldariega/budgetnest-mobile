import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { useAppTheme } from "@/theme/use-app-theme";
import { controlSize, motion, radius } from "@/theme/tokens";

export function IconButton({
  icon,
  label,
  onPress,
  variant = "surface",
  disabled = false,
  style,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  onPress: () => void;
  variant?: "surface" | "ghost" | "danger";
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { palette } = useAppTheme();
  const foreground = variant === "danger" ? palette.expense : palette.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: variant === "surface" ? palette.surface : "transparent",
          borderColor: variant === "surface" ? palette.border : "transparent",
          opacity: disabled ? 0.45 : pressed ? 0.72 : 1,
        },
        style,
      ]}
    >
      <MaterialCommunityIcons name={icon} size={20} color={foreground} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: controlSize.iconButton,
    height: controlSize.iconButton,
    borderWidth: 1,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    transitionProperty: "opacity, transform",
    transitionDuration: `${motion.press}ms`,
  },
});
