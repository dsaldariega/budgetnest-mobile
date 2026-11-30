import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text } from "react-native";
import { useAppTheme } from "@/theme/use-app-theme";
import { controlSize, radius, spacing } from "@/theme/tokens";

export function CardAction({
  icon,
  label,
  onPress,
  destructive = false,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  onPress: () => void;
  destructive?: boolean;
}) {
  const { palette } = useAppTheme();
  const color = destructive ? palette.expense : palette.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        {
          backgroundColor: pressed ? palette.background : palette.surface,
          borderColor: palette.border,
        },
      ]}
    >
      <MaterialCommunityIcons name={icon} size={18} color={color} />
      <Text style={[styles.label, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  action: {
    flex: 1,
    minHeight: controlSize.iconButton,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
  },
  label: {
    fontSize: 12,
    fontWeight: "800",
  },
});
