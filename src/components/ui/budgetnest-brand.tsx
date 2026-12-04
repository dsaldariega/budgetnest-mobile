import { StyleSheet, Text, View } from "react-native";
import { BudgetNestIcon } from "../../../assets/svg/BudgetNestIcon";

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
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel="BudgetNest logo"
        style={styles.logo}
      >
        <BudgetNestIcon size={size} variant="duotone" color="#355C4A" />
      </View>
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
  logo: {
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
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
