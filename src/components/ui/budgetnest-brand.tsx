import { MaterialIcons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

export function BudgetNestBrand({
  color = "#1F2937",
  size = 36,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <View style={styles.container}>
      <View
        style={[
          styles.logo,
          {
            width: size,
            height: size,
            borderRadius: size * 0.275,
          },
        ]}
      >
        <MaterialIcons
          name="account-balance-wallet"
          size={size * 0.58}
          color="#FFFFFF"
        />
      </View>
      <View style={styles.wordmarkContainer}>
        <Text style={[styles.wordmark, { color, fontSize: size * 0.42 }]}>
          BudgetNest
        </Text>
        <Text style={[styles.subtitle, { fontSize: size * 0.22 }]}>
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
    gap: 10,
  },
  logo: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#D32F2F",
    shadowColor: "#D32F2F",
    shadowOpacity: 0.16,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    flexShrink: 0,
  },
  wordmarkContainer: {
    minWidth: 0,
    flexShrink: 1,
  },
  wordmark: {
    fontWeight: "800",
    letterSpacing: -0.35,
    lineHeight: 1.15,
  },
  subtitle: {
    marginTop: 2,
    fontWeight: "600",
    letterSpacing: 1.05,
    lineHeight: 1.3,
    color: "#68717D",
  },
});
