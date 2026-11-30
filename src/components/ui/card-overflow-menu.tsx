import { useState } from "react";
import { Text, Pressable, StyleSheet } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useAppTheme } from "@/theme/use-app-theme";
import { IconButton } from "@/components/ui/icon-button";
import { spacing } from "@/theme/tokens";

export type CardOverflowAction = {
  label: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  onPress: () => void | Promise<void>;
  destructive?: boolean;
  disabled?: boolean;
};

export function CardOverflowMenu({ label, actions }: { label: string; actions: CardOverflowAction[] }) {
  const [visible, setVisible] = useState(false);
  const { palette } = useAppTheme();
  const run = async (action: CardOverflowAction) => {
    if (action.disabled) return;
    setVisible(false);
    await action.onPress();
  };
  return (
    <>
      <IconButton icon="dots-vertical" label={`More actions for ${label}`} variant="ghost" onPress={() => setVisible(true)} />
      <BottomSheet visible={visible} title={`${label} actions`} onClose={() => setVisible(false)}>
        {actions.map(action => (
          <Pressable key={action.label} accessibilityRole="button" accessibilityLabel={action.label} accessibilityState={{ disabled: action.disabled }} disabled={action.disabled} onPress={() => void run(action)} style={({ pressed }) => [
            styles.action,
            { borderColor: palette.border, backgroundColor: pressed ? palette.background : palette.surface, opacity: action.disabled ? 0.45 : 1 },
          ]}>
            <MaterialCommunityIcons name={action.icon} size={20} color={action.destructive ? palette.expense : palette.primary} />
            <Text style={[styles.label, { color: action.destructive ? palette.expense : palette.text }]}>{action.label}</Text>
          </Pressable>
        ))}
      </BottomSheet>
    </>
  );
}
const styles=StyleSheet.create({
 action:{minHeight:48,borderWidth:1,borderRadius:12,paddingHorizontal:spacing.md,flexDirection:"row",alignItems:"center",gap:spacing.md},
 label:{flex:1,fontSize:14,fontWeight:"700"},
});
