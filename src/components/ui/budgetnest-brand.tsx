import { Image, StyleSheet, Text, View } from "react-native";

const brandMark = require("../../../assets/budgetnest-logo.png");

export function BudgetNestBrand({ color = "#26352D", subtitleColor = "#66756B", size = 36 }: { color?: string; subtitleColor?: string; size?: number }) {
  return (
    <View style={styles.container}>
      <Image source={brandMark} accessibilityLabel="BudgetNest logo" resizeMode="contain" style={[styles.logo, { width: size, height: size, borderRadius: size * 0.275 }]} />
      <View style={styles.wordmarkContainer}>
        <Text style={[styles.wordmark, { color, fontSize: size * 0.46 }]}>BudgetNest</Text>
        <Text style={[styles.subtitle, { color: subtitleColor, fontSize: size * 0.25 }]}>PERSONAL FINANCE</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: "row", alignItems: "center", gap: 10 },
  logo: { flexShrink: 0, shadowColor: "#355C4A", shadowOpacity: 0.18, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  wordmarkContainer: { minWidth: 0, flexShrink: 1 },
  wordmark: { fontWeight: "700", letterSpacing: -0.5, lineHeight: 1.15 },
  subtitle: { marginTop: 2, fontWeight: "600", letterSpacing: 1.05, lineHeight: 1.3 },
});