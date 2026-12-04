import { useAppTheme } from "@/theme/use-app-theme";
import { spacing, typography, radius, controlSize } from "@/theme/tokens";
import { useCallback, useState } from "react";
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { todayLocalDate } from "@/domain/dates";
import { useSQLiteContext } from "expo-sqlite";
import { SafeAreaView } from "react-native-safe-area-context";
import { createAccountRepository, type AccountWithBalance } from "@/database/repositories/account-repository";
import { createBudgetRepository, type BudgetListItem } from "@/database/repositories/budget-repository";
import { toMinorUnits } from "@/domain/money";
import { compareDates } from "@/domain/dates";
import { colors } from "@/theme/colors";
import { EmptyState } from "@/components/EmptyState";
import { SelectField } from "@/components/ui/select-field";
import { DateField } from "@/components/ui/date-field";
import { ScreenBackButton } from "@/components/ui/screen-back-button";
import { useToast } from "@/context/toast-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { CardOverflowMenu } from "@/components/ui/card-overflow-menu";

type Period = "weekly" | "monthly" | "yearly" | "custom";
const makeId = () => "budget-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
const today = todayLocalDate;
const fmt = (n: number, c: string) => new Intl.NumberFormat("en-PH", { style: "currency", currency: c, maximumFractionDigits: 2 }).format(n / 100);

export default function BudgetsScreen() {
  const db = useSQLiteContext(); const { isDark: dark, palette: p } = useAppTheme();
  const { showToast } = useToast();
  const [items, setItems] = useState<BudgetListItem[]>([]); const [accounts, setAccounts] = useState<AccountWithBalance[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]); const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<BudgetListItem | null>(null);
  const [name, setName] = useState(""); const [period, setPeriod] = useState<Period>("monthly");
  const [accountId, setAccountId] = useState(""); const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState(""); const [startDate, setStartDate] = useState(today()); const [endDate, setEndDate] = useState("");
  const [saving, setSaving] = useState(false); const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [budgets, acc, cats] = await Promise.all([
        createBudgetRepository(db).list(today()), createAccountRepository(db).list(),
        db.getAllAsync<{ id: string; name: string }>("SELECT id, name FROM categories WHERE type = 'expense' ORDER BY is_system DESC, name COLLATE NOCASE"),
      ]);
      setItems(Array.isArray(budgets) ? budgets : []); setAccounts((Array.isArray(acc) ? acc : []).filter(a => !a.isArchived)); setCategories(Array.isArray(cats) ? cats : []);
      setAccountId(v => v || acc.find(a => !a.isArchived)?.id || ""); setCategoryId(v => v || cats[0]?.id || "");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load budgets."); }
  }, [db]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const reset = () => { setEditing(null); setName(""); setPeriod("monthly"); setAmount(""); setStartDate(today()); setEndDate(""); setAccountId(accounts[0]?.id ?? ""); setCategoryId(categories[0]?.id ?? ""); setError(""); };
  const openEdit = (item: BudgetListItem) => { setEditing(item); setName(item.name); setPeriod(item.period as Period); setAmount((item.amountMinor / 100).toFixed(2)); setStartDate(item.startDate); setEndDate(item.endDate ?? ""); setAccountId(item.accountId); setCategoryId(item.categoryId); setError(""); setOpen(true); };

  const save = async () => {
    setError("");
    const categoryName = categories.find(c => c.id === categoryId)?.name ?? "Spending"; const budgetName = name.trim() || (categoryName + " " + period + " budget");
    if (!/^\d+(\.\d{1,2})?$/.test(amount.trim()) || Number(amount) <= 0) { setError("Enter a positive budget amount."); return; }
    if (!accountId || !categoryId) { setError("Choose an account and category."); return; }
    if (period === "custom" && (!endDate || compareDates(endDate, startDate) < 0)) { setError("Choose an end date on or after the start date."); return; }
    try {
      compareDates(startDate, startDate); setSaving(true);
      const payload = { id: editing?.id ?? makeId(), name: budgetName, categoryId, accountId, period, startDate, endDate: period === "custom" ? endDate : null, amountMinor: toMinorUnits(Number(amount)) };
      if (editing) await createBudgetRepository(db).update(payload); else await createBudgetRepository(db).create(payload);
      setOpen(false); reset(); await load();
      showToast(editing ? "Budget updated successfully." : "Budget added successfully.", "success");
    } catch (e) { const message = e instanceof Error ? e.message : "Unable to save budget."; setError(message); showToast(message, "error"); } finally { setSaving(false); }
  };

  const remove = (item: BudgetListItem) => Alert.alert("Delete budget?", "Delete “" + item.name + "” and its spending-limit setup?", [
    { text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: async () => { try { await createBudgetRepository(db).delete(item.id); await load(); showToast("Budget deleted successfully.", "success"); } catch (e) { const message = e instanceof Error ? e.message : "Please try again."; Alert.alert("Unable to delete", message); showToast(message, "error"); } } },
  ]);

  const accountOptions = (accounts ?? []).map(a => ({ value: a.id, label: a.name, description: a.currencyCode + " · " + fmt(a.balanceMinor, a.currencyCode) }));
  const categoryOptions = (categories ?? []).map(c => ({ value: c.id, label: c.name }));

  return <SafeAreaView style={[s.safe,{backgroundColor:p.background}]} edges={["top","left","right"]}>
    <View style={s.page}>
      <View style={s.header}><ScreenBackButton backgroundColor={p.surface} borderColor={p.border} color={p.text}/><View style={{flex:1,minWidth:0}}><Text style={{color:p.primary,fontSize:11,fontWeight:"800",letterSpacing:1}}>PLAN YOUR SPENDING</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[s.title,{color:p.text}]}>Budgets</Text></View>{items.length>0?<Pressable onPress={()=>{reset();setOpen(true)}} style={[s.add,{backgroundColor:p.primary}]}><Text style={[s.addText, { color: p.onPrimary }]}>+ Add</Text></Pressable>:null}</View>
      <Text style={[s.sub,{color:p.textMuted}]}>Set spending limits by category and period, then monitor actual spending against each limit.</Text>
      <ScrollView contentContainerStyle={{gap:spacing.cardGap,paddingBottom:30}}>
        {items.length===0?<EmptyState icon="chart-donut" title="No budgets yet" message="Create a weekly, monthly, yearly, or custom-period spending limit." actionLabel="Create a budget" onAction={()=>{reset();setOpen(true)}} palette={p} dark={dark} />:
        (items ?? []).map(item=><View key={item.id} style={[s.card,{backgroundColor:p.surface,borderColor:p.border}]}>
          <View style={s.cardHeader}>
            <View style={{flex:1,minWidth:0}}><Text style={[s.cardTitle,{color:p.text}]} numberOfLines={1}>{item.name}</Text><Text style={{color:p.textMuted,fontSize:11,marginTop:3}}>{item.categoryName} · {item.accountName} · {item.period}</Text></View>
            <CardOverflowMenu label={item.name} actions={[
              { label: "Edit budget", icon: "pencil-outline", onPress: () => openEdit(item) },
              { label: "Delete budget", icon: "trash-can-outline", destructive: true, onPress: () => remove(item) },
            ]} />
          </View>
          <View style={s.moneyRow}><Text style={[s.spent,{color:p.text}]}>{fmt(item.spentMinor,item.currencyCode)}</Text><Text style={{color:p.textMuted,fontSize:12}}>of {fmt(item.amountMinor,item.currencyCode)}</Text></View>
          <View style={[s.track,{backgroundColor:p.surfaceElevated}]}><View style={[s.fill,{width:Math.min(100,Math.round(item.progress*100))+"%",backgroundColor:item.remainingMinor<0?p.primary:p.income}]} /></View>
          <View style={[s.moneyRow, s.progressFooter]}><Text style={{color:item.remainingMinor<0?p.primary:p.textMuted,fontSize:12}}>{item.remainingMinor<0?fmt(Math.abs(item.remainingMinor),item.currencyCode)+" over budget":fmt(item.remainingMinor,item.currencyCode)+" remaining"}</Text><Text style={{color:p.textMuted,fontSize:11}}>Starts {item.startDate}</Text></View>
        </View>)}
      </ScrollView>
    </View>
    <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <SafeAreaView style={[s.modal,{backgroundColor:p.background}]}><ScrollView contentContainerStyle={s.form} keyboardShouldPersistTaps="handled">
        <View style={s.header}><View style={{flex:1}}><Text style={[s.modalTitle,{color:p.text}]}>{editing?"Edit budget":"Add budget"}</Text><Text style={{color:p.textMuted,fontSize:12,marginTop:3}}>Budgets are setup rules; actual spending comes from recorded expense transactions.</Text></View><Pressable onPress={()=>setOpen(false)}><MaterialCommunityIcons name="close" size={23} color={p.textMuted} /></Pressable></View>
        <Text style={[s.label,{color:p.text}]}>Budget name *</Text><TextInput value={name} onChangeText={setName} placeholder="e.g. Monthly groceries" placeholderTextColor={p.textMuted} style={[s.input,{color:p.text,backgroundColor:p.surface,borderColor:p.border}]}/>
        <SelectField label="Category" required value={categoryId} options={categoryOptions} onChange={setCategoryId} placeholder="Select spending category"/>
        <Text style={[s.label,{color:p.text}]}>Budget amount *</Text><TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={p.textMuted} style={[s.input,s.amount,{color:p.text,backgroundColor:p.surface,borderColor:p.border}]}/>
        <Text style={[s.label,{color:p.text}]}>Budget period</Text><View style={s.chips}>{(["weekly","monthly","yearly","custom"] as Period[]).map(v=><Pressable key={v} onPress={()=>setPeriod(v)} style={[s.chip,{backgroundColor:period===v?p.primary:p.surface,borderColor:period===v?p.primary:p.border}]}><Text style={{color:period===v?"#fff":p.text,fontWeight:"700"}}>{v[0].toUpperCase()+v.slice(1)}</Text></Pressable>)}</View>
        <DateField label="Start date" required value={startDate} onChange={setStartDate}/>
        {period === "custom" ? <DateField label="End date" required value={endDate} onChange={setEndDate}/> : null}
        <SelectField label="Account" required value={accountId} options={accountOptions} onChange={setAccountId} placeholder="Select account"/>
        {error?<Text style={[s.error, { color: p.expense }]}>{error}</Text>:null}
        <Pressable disabled={saving} onPress={()=>void save()} style={[s.primary,{backgroundColor:p.primary,opacity:saving?0.6:1}]}><Text style={[s.primaryText, { color: p.onPrimary }]}>{saving?"Saving…":editing?"Save changes":"Save budget"}</Text></Pressable>
      </ScrollView></SafeAreaView>
    </KeyboardAvoidingView>
    </Modal>
  </SafeAreaView>;
}
const s=StyleSheet.create({
 safe:{flex:1},page: { flex: 1, paddingHorizontal: spacing.page, paddingTop: spacing.screenTop },header:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:12},title: {fontSize: typography.screenTitle,fontWeight:"800",marginTop:4,flexShrink:1},add:{paddingHorizontal:17,paddingVertical:11,borderRadius:12},addText:{color:"#fff",fontWeight:"700"},
 sub:{fontSize:14,lineHeight:21,marginTop:8,marginBottom:18},card:{borderWidth:1,borderRadius:radius.lg,padding:spacing.card},cardHeader:{flexDirection:"row",alignItems:"center",gap:spacing.md,minHeight:controlSize.iconButton},row:{flexDirection:"row",alignItems:"center",gap:10},rowActions:{flexDirection:"row",alignItems:"center",gap:14},cardTitle:{fontSize:15,fontWeight:"700"},delete:{fontSize:12,fontWeight:"700"},
 moneyRow:{flexDirection:"row",alignItems:"baseline",justifyContent:"space-between",marginBottom:8},progressFooter:{marginTop:spacing.sm},spent:{fontSize:20,fontWeight:"800"},track:{height:8,borderRadius:8,overflow:"hidden"},fill:{height:8,borderRadius:8},empty:{borderWidth:1,borderRadius:18,padding:22,alignItems:"center"},primary:{ minHeight: 48, padding: 15,borderRadius: radius.md,alignItems:"center",marginTop:18},primaryText:{color:"#fff",fontWeight:"700"},
 modal:{flex:1},form: { padding: spacing.page,paddingBottom:40},modalTitle:{fontSize:22,fontWeight:"900"},label:{fontSize:13,fontWeight:"700",marginTop:17,marginBottom:8},chips:{flexDirection:"row",flexWrap:"wrap",gap:8},chip:{borderWidth:1,borderRadius:20,paddingHorizontal:13,paddingVertical:10},input:{borderWidth:1,borderRadius:12,paddingHorizontal:14,paddingVertical:12,fontSize:14},amount:{fontSize:22,fontWeight:"800"},error:{fontSize:13,marginTop:12}
});