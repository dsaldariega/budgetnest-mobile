import { Image, StyleSheet, Text, View } from "react-native";

const brandMark = require("../../../assets/svg/budgetnest-mui-preview-1024.png");

type BudgetNestBrandProps = {
  color?: string;
  subtitleColor?: string;
  size?: number;
};

export function BudgetNestBrand({
  color = "#26352D",
  subtitleColor = "#66756B",
  size = 36,
}: BudgetNestBrandProps) {
  const wordmarkSize = size * 0.46;
  const subtitleSize = size * 0.25;

  return (
    <View style={[styles.container, { gap: size * 0.2 }]}>
      <Image
        accessible
        accessibilityLabel="BudgetNest logo"
        source={brandMark}
        resizeMode="contain"
        style={{ width: size, height: size }}
      />
      <View style={styles.wordmarkContainer}>
        <Text
          numberOfLines={1}
          style={[
            styles.wordmark,
            { color, fontSize: wordmarkSize, lineHeight: size * 0.58 },
          ]}
        >
          <Text style={{ color: "#355C4A" }}>Budget</Text>
          <Text style={{ color: "#789B82" }}>Nest</Text>
        </Text>
        <Text
          numberOfLines={1}
          style={[
            styles.subtitle,
            { color: subtitleColor, fontSize: subtitleSize, lineHeight: size * 0.34 },
          ]}
        >
          PERSONAL FINANCE
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
  },
  wordmarkContainer: {
    minWidth: 0,
    flexShrink: 1,
    justifyContent: "center",
  },
  wordmark: {
    fontWeight: "800",
    letterSpacing: -0.45,
    includeFontPadding: false,
  },
  subtitle: {
    marginTop: 1,
    fontWeight: "700",
    letterSpacing: 0.9,
    includeFontPadding: false,
  },
});
