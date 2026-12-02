import { useAppTheme } from "@/theme/use-app-theme";
import { controlSize, lineHeight, typography, radius, spacing } from "@/theme/tokens";
import { useCallback, useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  createActivityRepository,
  type ActivityEntityFilter,
  type ActivityLogItem,
  type ActivityPeriod,
} from "@/database/repositories/activity-repository";
import { activityActionLabel, activityEntityLabel, activityIconName } from "@/domain/activity";
import { ScreenBackButton } from "@/components/ui/screen-back-button";
import { colors } from "@/theme/colors";

const ENTITY_FILTERS: { value: ActivityEntityFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "account", label: "Accounts" },
  { value: "transaction", label: "Transactions" },
  { value: "budget", label: "Budgets" },
  { value: "goal", label: "Goals" },
  { value: "loan", label: "Loans" },
  { value: "subscription", label: "Subscriptions" },
  { value: "recurring", label: "Recurring" },
];

const PERIOD_FILTERS: { value: ActivityPeriod; label: string }[] = [
  { value: "7", label: "7d" },
  { value: "30", label: "30d" },
  { value: "90", label: "90d" },
  { value: "365", label: "1y" },
  { value: "all", label: "All" },
];

const formatDate = (value: string) => new Date(value).toLocaleString("en-PH", {
  dateStyle: "medium",
  timeStyle: "short",
});

export default function ActivityLogScreen() {
  const db = useSQLiteContext();
  const { isDark: dark, palette } = useAppTheme();
  const [items, setItems] = useState<ActivityLogItem[]>([]);
  const [todayCount, setTodayCount] = useState(0);
  const [entityFilter, setEntityFilter] = useState<ActivityEntityFilter>("all");
  const [periodFilter, setPeriodFilter] = useState<ActivityPeriod>("30");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const repository = useMemo(() => createActivityRepository(db), [db]);
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [activities, today] = await Promise.all([
        repository.list({ entityType: entityFilter, period: periodFilter, limit: 500 }),
        repository.countToday(),
      ]);
      setItems(Array.isArray(activities) ? activities : []);
      setTodayCount(today);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load activity.");
    } finally {
      setLoading(false);
    }
  }, [repository, entityFilter, periodFilter]);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return items;
    return items.filter((item) => [
      activityActionLabel(item.action),
      item.entityType,
      item.summary,
      item.action,
    ].join(" ").toLocaleLowerCase().includes(query));
  }, [items, search]);

  const chipStyle = (active: boolean) => [
    styles.chip,
    {
      backgroundColor: active ? palette.primary : palette.surface,
      borderColor: active ? palette.primary : palette.border,
    },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={["top", "left", "right"]}>
      <View style={styles.page}>
        <View style={styles.header}>
          <ScreenBackButton backgroundColor={palette.surface} borderColor={palette.border} color={palette.text} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.eyebrow, { color: palette.primaryText }]}>YOUR HISTORY</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.title, { color: palette.text }]}>Activity Log</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Refresh activity" onPress={() => void load()} disabled={loading} style={styles.refresh}>
            <MaterialCommunityIcons name="refresh" size={21} color={palette.primary} />
          </Pressable>
        </View>

        <Text style={[styles.subtitle, { color: palette.textMuted }]}>
          A timeline of changes made across your BudgetNest records.
        </Text>

        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Text style={[styles.summaryLabel, { color: palette.textMuted }]}>IN SELECTED PERIOD</Text>
            <Text style={[styles.summaryValue, { color: palette.text }]}>{items.length}</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Text style={[styles.summaryLabel, { color: palette.textMuted }]}>RECORDED TODAY</Text>
            <Text style={[styles.summaryValue, { color: palette.text }]}>{todayCount}</Text>
          </View>
        </View>

        <View style={[styles.searchBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <MaterialCommunityIcons name="magnify" size={19} color={palette.textMuted} />
          <TextInput value={search} onChangeText={setSearch} placeholder="Search activity" placeholderTextColor={palette.textMuted} style={[styles.searchInput, { color: palette.text }]} />
          {search ? <Pressable onPress={() => setSearch("")}><MaterialCommunityIcons name="close-circle" size={18} color={palette.textMuted} /></Pressable> : null}
        </View>

        <Text style={[styles.filterLabel, { color: palette.textMuted }]}>RECORD TYPE</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow} style={styles.filterScroll}>
          {(ENTITY_FILTERS ?? []).map((item) => (
            <Pressable key={item.value} onPress={() => setEntityFilter(item.value)} style={chipStyle(entityFilter === item.value)}>
              <Text numberOfLines={1} allowFontScaling={false} style={{ color: entityFilter === item.value ? "#FFFFFF" : palette.text, fontSize: typography.caption, lineHeight: lineHeight.chip, fontWeight: "800" }}>{item.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={[styles.filterLabel, { color: palette.textMuted }]}>DATE RANGE</Text>
        <View style={styles.dateFilterRow}>
          {(PERIOD_FILTERS ?? []).map((item) => (
            <Pressable key={item.value} onPress={() => setPeriodFilter(item.value)} style={chipStyle(periodFilter === item.value)}>
              <Text style={{ color: periodFilter === item.value ? "#FFFFFF" : palette.text, fontSize: typography.caption, lineHeight: lineHeight.chip, fontWeight: "800" }}>{item.label}</Text>
            </Pressable>
          ))}
        </View>

        {error ? <Text style={[styles.error, { color: palette.expense }]}>{error}</Text> : null}

        {loading ? (
          <View style={[styles.empty, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Text style={{ color: palette.textMuted }}>Loading activity…</Text>
          </View>
        ) : filtered.length === 0 ? (
          <View style={[styles.empty, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={[styles.emptyIcon, { backgroundColor: dark ? "#30323A" : "#EEF1F5" }]}>
              <MaterialCommunityIcons name="history" size={27} color={palette.textMuted} />
            </View>
            <Text style={[styles.itemTitle, { color: palette.text }]}>
              {items.length ? "No matching activity" : "Your activity will appear here"}
            </Text>
            <Text style={[styles.emptyText, { color: palette.textMuted }]}>
              {items.length ? "Try another search or filter." : "Create an account, record a transaction, or manage a budget to start building your activity history."}
            </Text>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
            {(filtered ?? []).map((item) => (
              <View key={item.id} style={[styles.activityCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                <View style={[styles.activityIcon, { backgroundColor: palette.primarySoft }]}>
                  <MaterialCommunityIcons name={activityIconName(item.entityType) as never} size={20} color={palette.primary} />
                </View>
                <View style={styles.activityCopy}>
                  <Text style={[styles.itemTitle, { color: palette.text }]}>{activityActionLabel(item.action)}</Text>
                  <Text style={[styles.itemSummary, { color: palette.textMuted }]}>{item.summary}</Text>
                  <View style={styles.metaRow}>
                    <Text style={[styles.entityLabel, { color: palette.primary }]}>{activityEntityLabel(item.entityType)}</Text>
                    <Text style={[styles.dateLabel, { color: palette.textMuted }]}>{formatDate(item.createdAt)}</Text>
                  </View>
                </View>
              </View>
            ))}
            <Text style={[styles.footer, { color: palette.textMuted }]}>Showing up to 500 recent activity records.</Text>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  page: { flex: 1, paddingHorizontal: spacing.page, paddingTop: spacing.screenTop },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  eyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  title: { fontSize: typography.screenTitle, fontWeight: "900", marginTop: 2, flexShrink: 1 },
  refresh: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  subtitle: { fontSize: typography.caption, lineHeight: lineHeight.body, marginTop: spacing.sm, marginBottom: spacing.lg },
  summaryRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.md },
  summaryCard: { flex: 1, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, gap: spacing.xs },
  summaryLabel: { fontSize: 9, fontWeight: "800", letterSpacing: 0.5 },
  summaryValue: { fontSize: 23, fontWeight: "900" },
  searchBox: { minHeight: controlSize.searchHeight, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.md },
  searchInput: { flex: 1, paddingVertical: spacing.sm, fontSize: 13 },
  filterLabel: { fontSize: 9, fontWeight: "900", letterSpacing: 0.8, marginTop: spacing.lg, marginBottom: spacing.sm },
  filterScroll: { minHeight: controlSize.chipHeight, flexGrow: 0 },
  filterRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingRight: spacing.lg, paddingVertical: spacing.xs },
  dateFilterRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.md },
  chip: { minHeight: controlSize.chipHeight, borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  list: { gap: spacing.cardGap, paddingTop: spacing.lg, paddingBottom: spacing["3xl"] },
  activityCard: { borderWidth: 1, borderRadius: radius.card, padding: spacing.card, flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  activityIcon: { width: 39, height: 39, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  activityCopy: { flex: 1, gap: spacing.xs },
  itemTitle: { fontSize: 13, fontWeight: "800" },
  itemSummary: { fontSize: 11, lineHeight: 16 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.xs, marginTop: 3 },
  entityLabel: { fontSize: 9, fontWeight: "800" },
  dateLabel: { fontSize: 9 },
  footer: { fontSize: 10, textAlign: "center", marginTop: 4 },
  empty: { borderWidth: 1, borderRadius: radius.card, padding: 24, alignItems: "center", marginTop: spacing.md },
  emptyIcon: { width: 52, height: 52, borderRadius: radius.card, alignItems: "center", justifyContent: "center", marginBottom: spacing.md },
  emptyText: { textAlign: "center", fontSize: 11, lineHeight: 17, marginTop: 7 },
  error: { fontSize: 11, marginTop: 10 },
});
