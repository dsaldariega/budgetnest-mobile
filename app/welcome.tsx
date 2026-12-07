import { useRef, useState, type ComponentRef } from "react";
import {
  useWindowDimensions,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAppTheme } from "@/theme/use-app-theme";

const welcomeBrandMark = require("../assets/expo-app-assets/splash-icon.png");

const slides = [
  {
    eyebrow: "Welcome to BudgetNest",
    title: "A calmer place for your money.",
    description:
      "BudgetNest helps you keep your spending, budgets, and financial goals in one simple place.",
    icon: "wallet-outline" as const,
  },
  {
    eyebrow: "Take control of your finances",
    title: "See where your money is going.",
    description:
      "Track everyday spending, set budgets, and keep an eye on your progress without making money management feel complicated.",
    icon: "chart-box-outline" as const,
  },
  {
    eyebrow: "Your money, your device",
    title: "Start with your local workspace.",
    description:
      "Your financial records stay on this device. No account or online service is required to use BudgetNest. You can optionally back up or restore your data through Google Drive in Settings.",
    icon: "trending-up" as const,
  },
];

const benefits = [
  { icon: "swap-horizontal" as const, label: "Track spending" },
  { icon: "chart-box-outline" as const, label: "Set budgets" },
  { icon: "piggy-bank-outline" as const, label: "Build goals" },
];

export default function WelcomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { palette } = useAppTheme();
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const lastSlide = activeIndex === slides.length - 1;

  const continueToApp = () => router.replace("/(tabs)");

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    setActiveIndex(Math.max(0, Math.min(slides.length - 1, next)));
  };

  const goToSlide = (index: number) => {
    const next = Math.max(0, Math.min(slides.length - 1, index));
    scrollRef.current?.scrollTo({ x: width * next, animated: true });
    setActiveIndex(next);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <View style={styles.topBar}>
        <Pressable
          onPress={continueToApp}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Skip welcome"
        >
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
        {slides.map((slide, index) => (
          <View key={slide.eyebrow} style={[styles.slide, { width }]}>
            <View style={[styles.illustration, { backgroundColor: palette.primarySoft }]}>
              <View style={[styles.illustrationInner, { backgroundColor: palette.primary }]}>
                {index === 0 ? (
                  <Image
                    source={welcomeBrandMark}
                    resizeMode="contain"
                    accessibilityLabel="BudgetNest logo"
                    style={styles.welcomeLogo}
                  />
                ) : (
                  <MaterialCommunityIcons name={slide.icon} size={58} color={palette.onPrimary} />
                )}
              </View>
            </View>

            <Text style={[styles.eyebrow, { color: palette.primaryText }]}>{slide.eyebrow}</Text>
            <Text style={[styles.heading, { color: palette.text }]}>{slide.title}</Text>
            <Text style={[styles.description, { color: palette.textMuted }]}>{slide.description}</Text>

            {index === 1 ? (
              <View style={styles.benefits}>
                {benefits.map((benefit) => (
                  <View
                    key={benefit.label}
                    style={[styles.benefit, { backgroundColor: palette.surface, borderColor: palette.border }]}
                  >
                    <MaterialCommunityIcons name={benefit.icon} size={19} color={palette.primaryText} />
                    <Text style={[styles.benefitText, { color: palette.text }]}>{benefit.label}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.pagination} accessibilityLabel={`Onboarding slide ${activeIndex + 1} of ${slides.length}`}>
          {slides.map((slide, index) => (
            <View
              key={slide.eyebrow}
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

        {lastSlide ? (
          <Pressable
            onPress={continueToApp}
            accessibilityRole="button"
            style={[styles.primaryButton, { backgroundColor: palette.primary }]}
          >
            <Text style={[styles.primaryButtonText, { color: palette.onPrimary }]}>Continue to BudgetNest</Text>
            <MaterialCommunityIcons name="arrow-right" size={18} color={palette.onPrimary} />
          </Pressable>
        ) : (
          <View style={styles.navigation}>
            <Pressable
              onPress={() => goToSlide(activeIndex - 1)}
              disabled={activeIndex === 0}
              accessibilityRole="button"
              accessibilityState={{ disabled: activeIndex === 0 }}
              style={[styles.backButton, { borderColor: palette.border, opacity: activeIndex === 0 ? 0.35 : 1 }]}
            >
              <Text style={[styles.backButtonText, { color: palette.text }]}>Back</Text>
            </Pressable>
            <Pressable
              onPress={() => goToSlide(activeIndex + 1)}
              accessibilityRole="button"
              style={[styles.primaryButton, styles.nextButton, { backgroundColor: palette.primary }]}
            >
              <Text style={[styles.primaryButtonText, { color: palette.onPrimary }]}>Next</Text>
              <MaterialCommunityIcons name="arrow-right" size={18} color={palette.onPrimary} />
            </Pressable>
          </View>
        )}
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
  slide: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 30, paddingTop: 12, paddingBottom: 18 },
  illustration: { width: 168, height: 168, borderRadius: 48, alignItems: "center", justifyContent: "center", marginBottom: 26 },
  illustrationInner: { width: 118, height: 118, borderRadius: 36, alignItems: "center", justifyContent: "center" },
  welcomeLogo: { width: 82, height: 82 },
  eyebrow: { fontSize: 11, fontWeight: "800", letterSpacing: 1.2, textTransform: "uppercase", textAlign: "center" },
  heading: { fontSize: 28, lineHeight: 35, fontWeight: "900", letterSpacing: -0.8, textAlign: "center", marginTop: 9, maxWidth: 340 },
  description: { fontSize: 14, lineHeight: 22, textAlign: "center", marginTop: 12, maxWidth: 340 },
  benefits: { width: "100%", maxWidth: 360, flexDirection: "row", gap: 7, marginTop: 20 },
  benefit: { flex: 1, minHeight: 58, borderWidth: 1, borderRadius: 13, alignItems: "center", justifyContent: "center", paddingHorizontal: 4, paddingVertical: 7, gap: 4 },
  benefitText: { fontSize: 10, fontWeight: "700", textAlign: "center" },
  footer: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, gap: 12 },
  pagination: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 7, marginBottom: 4 },
  dot: { height: 7, borderRadius: 5 },
  navigation: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  backButton: { flex: 1, minHeight: 54, borderWidth: 1, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  backButtonText: { fontSize: 15, fontWeight: "800" },
  primaryButton: { minHeight: 54, borderRadius: 16, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 9, paddingHorizontal: 16 },
  nextButton: { flex: 1 },
  primaryButtonText: { fontSize: 15, fontWeight: "800" },
  footerNote: { fontSize: 10, textAlign: "center", marginTop: 1 },
});
