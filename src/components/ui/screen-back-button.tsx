import { Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { controlSize, radius } from "@/theme/tokens";
import { MaterialCommunityIcons } from "@expo/vector-icons";

type ScreenBackButtonProps = {
  backgroundColor: string;
  borderColor: string;
  color: string;
};

export function ScreenBackButton({
  backgroundColor,
  borderColor,
  color,
}: ScreenBackButtonProps) {
  const router = useRouter();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go back"
      onPress={() => router.back()}
      hitSlop={8}
      style={[styles.button, { backgroundColor, borderColor }]}
    >
      <MaterialCommunityIcons name="arrow-left" size={21} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: controlSize.iconButton,
    height: controlSize.iconButton,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
