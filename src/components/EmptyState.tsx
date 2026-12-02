import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAppTheme } from "@/theme/use-app-theme";
import { AppCard } from "@/components/ui/app-card";
import { Button } from "@/components/ui/button";

export function EmptyState({
  icon = "wallet-outline",
  title,
  message,
  actionLabel,
  onAction,
  palette: paletteOverride,
  dark: _dark = false,
}: {
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  palette?: { surface: string; border: string; primary: string; primarySoft?: string; onPrimary?: string; text: string; textMuted: string };
  dark?: boolean;
}) {
  const { palette } = useAppTheme();
  const p = paletteOverride ?? palette;
  return (
    <AppCard style={styles.card}>
      <View style={[styles.icon, { backgroundColor: p.primarySoft }]}>
        <MaterialCommunityIcons name={icon} size={28} color={p.primary} />
      </View>
      <Text style={[styles.title, { color: p.text }]}>{title}</Text>
      <Text style={[styles.message, { color: p.textMuted }]}>{message}</Text>
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} style={styles.button} /> : null}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: "center" },
  icon: { width: 54, height: 54, borderRadius: 16, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  title: { fontSize: 15, fontWeight: "800", textAlign: "center" },
  message: { textAlign: "center", fontSize: 12, lineHeight: 19, marginTop: 8 },
  button: { marginTop: 16, minWidth: 160 },
});
