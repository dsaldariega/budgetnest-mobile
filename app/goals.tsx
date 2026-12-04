import { useAppTheme } from "@/theme/use-app-theme";
import { spacing, typography, radius } from "@/theme/tokens";
import { useCallback, useState } from "react";
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { SafeAreaView } from "react-native-safe-area-context";
import { createAccountRepository, type AccountWithBalance } from "@/database/repositories/account-repository";
import { createGoalRepository, type SavingsGoalListItem } from "@/database/repositories/goal-repository";
import { toMinorUnits } from "@/domain/money";
import { compareDates, todayLocalDate } from "@/domain/dates";
import { colors } from "@/theme/colors";
import { SelectField } from "@/components/ui/select-field";
import { DateField } from "@/components/ui/date-field";
import { ScreenBackButton } from "@/components/ui/screen-back-button";
import { useToast } from "@/context/toast-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { CardOverflowMenu } from "@/components/ui/card-overflow-menu";

const makeId = (p: string) => p + "-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
const today = todayLocalDate;
const fmt = (n: number, c: string) => new Intl.NumberFormat("en-PH", { style: "currency", currency: c, maximumFractionDigits: 2 }).format(n / 100);

export default function GoalsScreen() {
  const db = useSQLiteContext(); const { isDark: dark, palette: p } = useAppTheme();
  const { showToast } = useToast();
  const [items, setItems] = useState<SavingsGoalListItem[]>([]); const [accounts, setAccounts] = useState<AccountWithBalance[]>([]);
  const [open, setOpen] = useState(false); const [editingGoal, setEditingGoal] = useState<SavingsGoalListItem | null>(null); const [contributeGoal, setContributeGoal] = useState<SavingsGoalListItem | null>(null);
  const [name, setName] = useState(""); const [target, setTarget] = useState(""); const [initialSaved, setInitialSaved] = useState("0"); const [status, setStatus] = useState<"active" | "paused" | "completed">("active"); const [targetDate, setTargetDate] = useState(""); const [accountId, setAccountId] = useState("");
  const [contribution, setContribution] = useState(""); const [contributionNote, setContributionNote] = useState(""); const [saving, setSaving] = useState(false); const [error, setError] = useState("");
  const load = useCallback(async () => {
    try { const [goals, acc] = await Promise.all([createGoalRepository(db).list(), createAccountRepository(db).list()]); const safeGoals = Array.isArray(goals) ? goals : []; const safeAccounts = Array.isArray(acc) ? acc : []; setItems(safeGoals); setAccounts(safeAccounts); setAccountId(v => safeAccounts.some(a => a.id === v) ? v : safeAccounts[0]?.id ?? ""); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load goals."); }
  }, [db]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  const reset = () => { setName(""); setTarget(""); setInitialSaved("0"); setStatus("active"); setTargetDate(""); setError(""); setEditingGoal(null); };
  const openEdit = (item: SavingsGoalListItem) => { setError(""); setEditingGoal(item); setName(item.name); setTarget((item.targetAmountMinor / 100).toFixed(2)); setInitialSaved((item.initialSavedAmountMinor / 100).toFixed(2)); setStatus(item.status === "paused" || item.status === "completed" ? item.status : "active"); setTargetDate(item.targetDate ?? ""); setAccountId(item.accountId); setOpen(true); };
  const save = async () => {
    setError("");
    if (!/^\d+(\.\d{1,2})?$/.test(target.trim()) || Number(target) <= 0) { setError("Enter a positive target amount."); return; }
    if (!/^\d+(\.\d{1,2})?$/.test(initialSaved.trim()) || Number(initialSaved) < 0 || Number(initialSaved) > Number(target)) { setError("Already saved must be between zero and the target amount."); return; }
    try {
      if (!name.trim()) throw new Error("Enter a goal name.");
      if (!accountId) throw new Error("Choose an account.");
      if (targetDate) compareDates(targetDate, targetDate);
      setSaving(true);
      const repository = createGoalRepository(db);
      const initialSavedAmountMinor = toMinorUnits(Number(initialSaved));
      const targetAmountMinor = toMinorUnits(Number(target));
      const contributionsMinor = editingGoal ? editingGoal.currentAmountMinor - editingGoal.initialSavedAmountMinor : 0;
      const nextStatus = initialSavedAmountMinor + contributionsMinor >= targetAmountMinor ? "completed" : status;
      if (editingGoal) {
        await repository.update(editingGoal.id, { name, targetAmountMinor, initialSavedAmountMinor, status: nextStatus, targetDate: targetDate || null, accountId });
      } else {
        await repository.create({ id: makeId("goal"), name, targetAmountMinor, initialSavedAmountMinor, status: nextStatus, targetDate: targetDate || null, accountId });
      }
      setOpen(false); reset(); await load();
      showToast(editingGoal ? "Goal updated successfully." : "Goal added successfully.", "success");
    } catch (e) { const message = e instanceof Error ? e.message : "Unable to save goal."; setError(message); showToast(message, "error"); } finally { setSaving(false); }
  };
  const addContribution = async () => {
    setError("");
    if (!/^\d+(\.\d{1,2})?$/.test(contribution.trim()) || Number(contribution) <= 0) { setError("Enter a positive contribution."); return; }
    try {
      setSaving(true);
      await createGoalRepository(db).addContribution({ id: makeId("contribution"), goalId: contributeGoal!.id, amountMinor: toMinorUnits(Number(contribution)), contributedAt: today(), note: contributionNote.trim() || null });
      setContributeGoal(null); setContribution(""); setContributionNote(""); await load();
      showToast("Contribution added successfully.", "success");
    } catch (e) { const message = e instanceof Error ? e.message : "Unable to add contribution."; setError(message); showToast(message, "error"); } finally { setSaving(false); }
  };
  const remove = async (item: SavingsGoalListItem) => {
    try {
      const impact = await createGoalRepository(db).getDeleteImpact(item.id);
      Alert.alert(
        "Delete goal and contribution history?",
        `“${item.name}” and all ${impact.contributions} recorded contribution(s) will be permanently deleted. This action cannot be undone.`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Delete goal", style: "destructive", onPress: async () => {
            try { await createGoalRepository(db).delete(item.id); await load(); showToast("Goal deleted successfully.", "success"); }
            catch (e) { const message = e instanceof Error ? e.message : "Please try again."; Alert.alert("Unable to delete goal", message); showToast(message, "error"); }
          } },
        ],
      );
    } catch (e) {
      const message = e instanceof Error ? e.message : "Please try again.";
      Alert.alert("Unable to check goal history", message);
      showToast(message, "error");
    }
  };
  const updateStatus = async (item: SavingsGoalListItem, next: "active" | "paused" | "completed") => {
    try { await createGoalRepository(db).setStatus(item.id, next); await load(); showToast(next === "active" ? "Goal resumed." : next === "paused" ? "Goal paused." : "Goal marked completed.", "success"); }
    catch (e) { const message = e instanceof Error ? e.message : "Please try again."; Alert.alert("Unable to update goal", message); showToast(message, "error"); }
  };
  const archive = (item: SavingsGoalListItem) => Alert.alert("Archive goal?", "“" + item.name + "” will be hidden from active goals. Its contribution history will be kept.", [
    { text: "Cancel", style: "cancel" }, { text: "Archive", style: "destructive", onPress: async () => { try { await createGoalRepository(db).archive(item.id); await load(); showToast("Goal archived successfully.", "success"); } catch (e) { const message = e instanceof Error ? e.message : "Please try again."; Alert.alert("Unable to archive", message); showToast(message, "error"); } } },
  ]);
  return <SafeAreaView style={[s.safe, { backgroundColor: p.background }]} edges={["top", "left", "right"]}>
    <View style={s.page}>
      <View style={s.header}><ScreenBackButton backgroundColor={p.surface} borderColor={p.border} color={p.text}/><View style={{ flex: 1, minWidth: 0 }}><Text style={{ color: p.primary, fontSize: 11, fontWeight: "800", letterSpacing: 1 }}>SAVE WITH PURPOSE</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[s.title, { color: p.text }]}>Goals</Text></View>{items.length > 0 ? <Pressable onPress={() => { reset(); setOpen(true); }} style={[s.add, { backgroundColor: p.primary }]}><Text style={[s.addText, { color: p.onPrimary }]}>+ Add</Text></Pressable> : null}</View>
      <Text style={[s.sub, { color: p.textMuted }]}>Build progress toward something that matters to you.</Text>
      <ScrollView contentContainerStyle={{ gap: spacing.md, paddingBottom: 30 }} showsVerticalScrollIndicator={false}>
        {items.length === 0 ? <View style={[s.empty, { backgroundColor: p.surface, borderColor: p.border }]}><Text style={[s.cardTitle, { color: p.text }]}>No savings goals yet</Text><Text style={{ color: p.textMuted, marginTop: 6 }}>Create a goal, then record contributions as you save.</Text><Pressable onPress={() => setOpen(true)} style={[s.primary, { backgroundColor: p.primary }]}><Text style={[s.primaryText, { color: p.onPrimary }]}>Create a goal</Text></Pressable></View> :
        items.map(item => <View key={item.id} style={[s.card, { backgroundColor: p.surface, borderColor: p.border }]}>
          <View style={s.cardHeader}>
            <View style={s.cardIdentity}>
              <Text style={[s.cardTitle, { color: p.text }]} numberOfLines={1}>{item.name}</Text>
              <Text style={[s.cardMeta, { color: p.textMuted }]} numberOfLines={1}>{item.accountName} · {item.currencyCode} · {item.status}{item.targetDate ? " · target " + item.targetDate : ""}</Text>
            </View>
            <CardOverflowMenu label={item.name} actions={[
              { label: "Edit goal", icon: "pencil-outline", onPress: () => openEdit(item) },
              ...(item.status !== "active" ? [{ label: "Resume goal", icon: "play-circle-outline", onPress: () => void updateStatus(item, "active") } as const] : [{ label: "Pause goal", icon: "pause-circle-outline", onPress: () => void updateStatus(item, "paused") } as const]),
              ...(item.status !== "completed" ? [{ label: "Mark completed", icon: "check-circle-outline", onPress: () => void updateStatus(item, "completed") } as const] : []),
              { label: "Archive goal", icon: "archive-outline", onPress: () => archive(item) },
              { label: "Delete goal", icon: "trash-can-outline", destructive: true, onPress: () => void remove(item) },
            ]} />
          </View>

          <View style={s.progressSection}>
            <View style={s.moneyRow}>
              <Text style={[s.current, { color: p.text }]}>{fmt(item.currentAmountMinor, item.currencyCode)}</Text>
              <Text style={[s.target, { color: p.textMuted }]}>of {fmt(item.targetAmountMinor, item.currencyCode)}</Text>
            </View>
            <View style={[s.track, { backgroundColor: dark ? "#332B2B" : "#EEEFF2" }]}>
              <View style={[s.fill, { width: Math.min(100, Math.round(item.progress * 100)) + "%", backgroundColor: p.income }]} />
            </View>
            <View style={s.progressFooter}>
              <Text style={[s.remaining, { color: p.textMuted }]}>{fmt(item.remainingMinor, item.currencyCode)} remaining</Text>
              {item.status === "active" ? <Pressable
                onPress={() => { setError(""); setContributeGoal(item); }}
                accessibilityRole="button"
                accessibilityLabel={`Add contribution to ${item.name}`}
                hitSlop={4}
                style={({ pressed }) => [s.contributeButton, { borderColor: p.primarySoft, backgroundColor: p.primarySoft, opacity: pressed ? 0.72 : 1 }]}
              >
                <MaterialCommunityIcons name="plus" size={16} color={p.primary} />
                <Text style={[s.contribute, { color: p.primary }]}>Add contribution</Text>
              </Pressable> : null}
            </View>
          </View>

        </View>)}
      </ScrollView>
    </View>
    <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}><SafeAreaView style={[s.modal, { backgroundColor: p.background }]}><ScrollView contentContainerStyle={s.form} keyboardShouldPersistTaps="handled">
      <View style={s.header}><Text style={[s.modalTitle, { color: p.text }]}>{editingGoal ? "Edit savings goal" : "Add savings goal"}</Text><Pressable onPress={() => setOpen(false)}><MaterialCommunityIcons name="close" size={23} color={p.textMuted} /></Pressable></View>
      <Text style={[s.label, { color: p.text }]}>Goal name</Text><TextInput value={name} onChangeText={setName} placeholder="e.g. Emergency fund" placeholderTextColor={p.textMuted} style={[s.input, { color: p.text, backgroundColor: p.surface, borderColor: p.border }]} />
      <Text style={[s.label, { color: p.text }]}>Target amount</Text><TextInput value={target} onChangeText={setTarget} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={p.textMuted} style={[s.input, s.amount, { color: p.text, backgroundColor: p.surface, borderColor: p.border }]} />
      <Text style={[s.label, { color: p.text }]}>Already saved</Text><TextInput value={initialSaved} onChangeText={setInitialSaved} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={p.textMuted} style={[s.input, { color: p.text, backgroundColor: p.surface, borderColor: p.border }]} />
      <SelectField label="Goal status" required value={status} options={[{ value: "active", label: "Active" }, { value: "paused", label: "Paused" }, { value: "completed", label: "Completed" }]} onChange={value => setStatus(value as "active" | "paused" | "completed")} />
      <SelectField label="Account" required value={accountId} options={(accounts ?? []).filter(a=>!a.isArchived).map(a=>({value:a.id,label:a.name,description:a.currencyCode}))} onChange={setAccountId} placeholder="Select account" />
      <DateField label="Target date (optional)" value={targetDate} onChange={setTargetDate} placeholder="No target date" />
      {error ? <Text style={[s.error, { color: p.expense }]}>{error}</Text> : null}<Pressable disabled={saving} onPress={save} style={[s.primary, { backgroundColor: p.primary, opacity: saving ? 0.6 : 1 }]}><Text style={[s.primaryText, { color: p.onPrimary }]}>{saving ? "Saving…" : editingGoal ? "Save changes" : "Save goal"}</Text></Pressable>
    </ScrollView></SafeAreaView></KeyboardAvoidingView>
    </Modal>
    <Modal visible={!!contributeGoal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setContributeGoal(null)}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}><SafeAreaView style={[s.modal, { backgroundColor: p.background }]}><ScrollView contentContainerStyle={s.form} keyboardShouldPersistTaps="handled">
      <View style={s.header}><Text style={[s.modalTitle, { color: p.text }]}>Add contribution</Text><Pressable onPress={() => setContributeGoal(null)}><MaterialCommunityIcons name="close" size={23} color={p.textMuted} /></Pressable></View>
      {contributeGoal ? <Text style={[s.context, { color: p.textMuted }]}>Adding progress to <Text style={{ fontWeight: "800", color: p.text }}>{contributeGoal.name}</Text>. This records the contribution as a savings expense from the linked account.</Text> : null}
      <Text style={[s.label, { color: p.text }]}>Amount</Text><TextInput value={contribution} onChangeText={setContribution} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={p.textMuted} style={[s.input, s.amount, { color: p.text, backgroundColor: p.surface, borderColor: p.border }]} />
      <Text style={[s.label, { color: p.text }]}>Note (optional)</Text><TextInput value={contributionNote} onChangeText={setContributionNote} placeholder="e.g. March savings" placeholderTextColor={p.textMuted} style={[s.input, { color: p.text, backgroundColor: p.surface, borderColor: p.border }]} />
      {error ? <Text style={[s.error, { color: p.expense }]}>{error}</Text> : null}<Pressable disabled={saving} onPress={addContribution} style={[s.primary, { backgroundColor: p.primary, opacity: saving ? 0.6 : 1 }]}><Text style={[s.primaryText, { color: p.onPrimary }]}>{saving ? "Saving…" : "Save contribution"}</Text></Pressable>
    </ScrollView></SafeAreaView></KeyboardAvoidingView>
    </Modal>
  </SafeAreaView>;
}
const s = StyleSheet.create({
  safe: { flex: 1 },
  page: { flex: 1, paddingHorizontal: spacing.page, paddingTop: spacing.screenTop },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md, marginBottom: 4 },
  title: { fontSize: typography.screenTitle, fontWeight: "800", marginTop: 4, flexShrink: 1 },
  add: { paddingHorizontal: 17, paddingVertical: spacing.md, borderRadius: radius.md },
  addText: { color: "#fff", fontWeight: "700" },
  sub: { fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 16 },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.card },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 44, marginBottom: spacing.md },
  cardIdentity: { flex: 1, minWidth: 0 },
  cardTitle: { fontSize: 16, lineHeight: 21, fontWeight: "800" },
  cardMeta: { fontSize: 12, lineHeight: 18, marginTop: spacing.xs },
  progressSection: { gap: spacing.sm },
  moneyRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  current: { fontSize: 20, fontWeight: "800" },
  target: { fontSize: 12 },
  track: { height: 9, borderRadius: 9, overflow: "hidden" },
  fill: { height: 9, borderRadius: 9 },
  progressFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  remaining: { fontSize: 12, flex: 1 },
  contributeButton: { minHeight: 44, paddingHorizontal: spacing.md, borderRadius: radius.md, borderWidth: 1, flexDirection: "row", alignItems: "center", gap: spacing.xs },
  contribute: { fontSize: 12, fontWeight: "800" },
  cardActionRow: { alignItems: "flex-end", marginTop: spacing.md },
  empty: { borderWidth: 1, borderRadius: radius.card, padding: 20 },
  primary: { minHeight: 48, padding: 15, borderRadius: radius.md, alignItems: "center", marginTop: spacing.section },
  primaryText: { color: "#fff", fontWeight: "700" },
  modal: { flex: 1 },
  form: { padding: spacing.page, paddingBottom: 40 },
  modalTitle: { fontSize: 22, fontWeight: "800" },
  label: { fontSize: 13, fontWeight: "700", marginTop: spacing.section, marginBottom: 8 },
  context: { fontSize: 13, lineHeight: 20, marginTop: spacing.lg },
  options: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  option: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  input: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.md, fontSize: 14 },
  amount: { fontSize: 22, fontWeight: "800" },
  error: { fontSize: 13, marginTop: spacing.md }
});;