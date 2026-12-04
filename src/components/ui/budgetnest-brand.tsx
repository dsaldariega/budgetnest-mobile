import { Image, StyleSheet, Text, View } from "react-native";

const brandMark = require("../../../assets/budgetnest-logo.png");

type BudgetNestBrandProps = { color?: string; subtitleColor?: string; size?: number };

export function BudgetNestBrand({
  color = "#26352D",
  subtitleColor = "#66756B",
  size = 36,
}: BudgetNestBrandProps) {
  const wordmarkSize = size * 0.46;
  const subtitleSize = size * 0.25;

  return (
    <View style={[styles.container, { gap: size * 0.24 }]}>
      <Image source={brandMark} accessibilityLabel="BudgetNest logo" resizeMode="contain"
        style={[styles.logo, { width: size, height: size, borderRadius: size * 0.27 }]} />
      <View style={styles.wordmarkContainer}>
        <Text numberOfLines={1} style={[styles.wordmark, { color, fontSize: wordmarkSize, lineHeight: size * 0.58 }]}>
          BudgetNest
        </Text>
        <Text numberOfLines={1} style={[styles.subtitle, { color: subtitleColor, fontSize: subtitleSize, lineHeight: size * 0.34 }]}>
          PERSONAL FINANCE
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start" },
  logo: { flexShrink: 0, shadowColor: "#355C4A", shadowOpacity: 0.16, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  wordmarkContainer: { minWidth: 0, flexShrink: 1, justifyContent: "center" },
  wordmark: { fontWeight: "800", letterSpacing: -0.45, includeFontPadding: false },
  subtitle: { marginTop: 1, fontWeight: "700", letterSpacing: 0.9, includeFontPadding: false },
});
