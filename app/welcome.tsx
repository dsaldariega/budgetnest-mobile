import { useRef, useState, type ComponentRef } from "react";
import { useWindowDimensions, NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { BudgetNestBrand } from "@/components/ui/budgetnest-brand";
import { useAppTheme } from "@/theme/use-app-theme";

const slides = [
  {
    title: "Keep track of your money in one place.",
    description: "Log daily expenses fast, check your balances, and see where your spending goes each month.",
    icon: "wallet-outline" as const,
  },
  {
    title: "Track at your own pace, anytime.",
    description: "Record spending in seconds, set budgets that fit your routine, and use the app anytime—even without internet. Your records stay on your phone.",
    icon: "chart-box-outline" as const,
  },
  {
    title: "Your data stays on your device.",
    description: "Your records stay in local storage. When you want an extra copy, you can manually back up or restore through Google Drive in Settings.",
    icon: "google-drive" as const,
  },
];

export default function WelcomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { palette } = useAppTheme();
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const lastSlide = activeIndex === slides.length - 1;

  const explore = () => router.replace("/(tabs)");

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    setActiveIndex(Math.max(0, Math.min(slides.length - 1, next)));
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <View style={styles.topBar}>
        <BudgetNestBrand color={palette.text} subtitleColor={palette.textMuted} size={30} />
        <Pressable onPress={explore} hitSlop={12} accessibilityRole="button">
          <Text style={[styles.skipTop, { color: palette.textMuted }]}>Skip</Text>
        </Pressable>
      </View>

      <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleScroll}
          style={styles.slider}
          contentContainerStyle={styles.sliderContent}
        >
        {(slides ?? []).map((slide, index) => (
          <View key={slide.title} style={[styles.slide, { width }]}>
            <View style={[styles.illustration, { backgroundColor: palette.primarySoft }]}>
              <View style={[styles.illustrationInner, { backgroundColor: palette.primary }]}>
                <MaterialCommunityIcons name={slide.icon} size={58} color={palette.onPrimary} />
              </View>
            </View>

            <Text style={[styles.heading, { color: palette.text }]}>{slide.title}</Text>
            <Text style={[styles.description, { color: palette.textMuted }]}>{slide.description}</Text>

            {index === slides.length - 1 ? (
              <View style={styles.slideActions}>
                <Pressable onPress={explore} style={[styles.primaryButton, { backgroundColor: palette.primary }]}>
                  <Text style={[styles.primaryButtonText, { color: palette.onPrimary }]}>Start using BudgetNest</Text>
                  <MaterialCommunityIcons name="arrow-right" size={18} color={palette.onPrimary} />
                </Pressable>
              </View>
            ) : null}
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.pagination}>
          {[0, 1, 2].map(index => (
              <View
                key={index}
                style={[
                  styles.dot,
                  {
                    backgroundColor: index === activeIndex ? palette.primary : palette.border,
                    width: index === activeIndex ? 22 : 7,
                  },
                ]}
              />
            ))}
          </View>

        {!lastSlide ? (
          <Pressable
            onPress={() => scrollRef.current?.scrollTo({ x: width * (activeIndex + 1), animated: true })}
            style={[styles.primaryButton, { backgroundColor: palette.primary }]}
          >
            <Text style={[styles.primaryButtonText, { color: palette.onPrimary }]}>Next</Text>
            <MaterialCommunityIcons name="arrow-right" size={18} color={palette.onPrimary} />
          </Pressable>
        ) : null}
        <Text style={[styles.footerNote, { color: palette.textMuted }]}>Your money. Your pace. Your privacy.</Text>
      </View>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: { height: 58, paddingHorizontal: 22, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  skipTop: { fontSize: 13, fontWeight: "700" },
  slider: { flex: 1 },
  sliderContent: { alignItems: "stretch" },
  slide: { flex: 1, alignItems: "center", paddingHorizontal: 30, paddingTop: 22 },
  slideActions: { width: "100%", marginTop: 24, gap: 12 },
  illustration: { width: 188, height: 188, borderRadius: 60, alignItems: "center", justifyContent: "center", marginBottom: 34 },
  illustrationInner: { width: 132, height: 132, borderRadius: 42, alignItems: "center", justifyContent: "center" },
  heading: { fontSize: 29, lineHeight: 36, fontWeight: "900", letterSpacing: -0.8, textAlign: "center", marginTop: 12, maxWidth: 340 },
  description: { fontSize: 14, lineHeight: 22, textAlign: "center", marginTop: 12, maxWidth: 340 },
  footer: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, gap: 10 },
  pagination: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 7, marginBottom: 8 },
  dot: { height: 7, borderRadius: 5 },
  primaryButton: { minHeight: 54, borderRadius: 16, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 9 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  secondaryAction: { minHeight: 36, alignItems: "center", justifyContent: "center" },
  secondaryActionText: { fontSize: 13, fontWeight: "700" },
  footerNote: { fontSize: 10, textAlign: "center", marginTop: 1 },
});