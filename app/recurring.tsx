import { useAppTheme } from "@/theme/use-app-theme";
import { spacing, typography, radius, controlSize } from "@/theme/tokens";
import { useCallback, useState } from "react";
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { CardOverflowMenu } from "@/components/ui/card-overflow-menu";
import { createAccountRepository, type AccountWithBalance } from "@/database/repositories/account-repository";
import { createTransactionRepository } from "@/database/repositories/transaction-repository";
import { createRecurringRepository, type RecurringRule } from "@/database/repositories/recurring-repository";
import { colors } from "@/theme/colors";
import { todayLocalDate } from "@/domain/dates";
import type { RecurringFrequency } from "@/domain/recurring";
import { useToast } from "@/context/toast-context";
import { SelectField } from "@/components/ui/select-field";
import { DateField } from "@/components/ui/date-field";
const today=todayLocalDate;
const makeId=()=>"recurring-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8);
const fmt=(minor:number,currency:string)=>new Intl.NumberFormat("en-PH",{style:"currency",currency}).format(minor/100);
const repeatLabel=(f:RecurringFrequency,n:number)=>"Every "+(n===1?"":n+" ")+(f==="daily"?"day":f==="weekly"?"week":f==="monthly"?"month":"year")+(n===1?"":"s");
export default function RecurringScreen(){
 const db=useSQLiteContext(),router=useRouter(),theme=useAppTheme(),dark=theme.isDark,p=theme.palette;
 const { showToast } = useToast();
 const [rules,setRules]=useState<RecurringRule[]>([]),[accounts,setAccounts]=useState<AccountWithBalance[]>([]);
 const [categories,setCategories]=useState<{id:string;name:string}[]>([]);
 const [formOpen,setFormOpen]=useState(false),[editing,setEditing]=useState<RecurringRule|null>(null);
 const [name,setName]=useState(""),[type,setType]=useState<"income"|"expense">("expense"),[amount,setAmount]=useState("");
 const [accountId,setAccountId]=useState(""),[categoryId,setCategoryId]=useState(""),[frequency,setFrequency]=useState<RecurringFrequency>("monthly");
 const [intervalCount,setIntervalCount]=useState("1"),[startDate,setStartDate]=useState(today()),[endDate,setEndDate]=useState("");
 const [showEndDate,setShowEndDate]=useState(false);
 const [saving,setSaving]=useState(false),[error,setError]=useState("");
 const load=useCallback(async()=>{const [r,a]=await Promise.all([createRecurringRepository(db).list(),createAccountRepository(db).list()]);setRules(Array.isArray(r) ? r : []);setAccounts((Array.isArray(a) ? a : []).filter(x=>!x.isArchived));},[db]);
 useFocusEffect(useCallback(()=>{void load();},[load]));
 const loadCategories=async(t:"income"|"expense",preferred?:string)=>{const rows=await createTransactionRepository(db).listCategories(t,preferred);setCategories(rows);setCategoryId(preferred&&rows.some(x=>x.id===preferred)?preferred:rows[0]?.id??"");};
 const openForm=async(item?:RecurringRule)=>{setEditing(item??null);setName(item?.name??"");setType(item?.type??"expense");setAmount(item?(item.amountMinor/100).toFixed(2):"");setAccountId(item?.accountId??accounts[0]?.id??"");setFrequency(item?.frequency??"monthly");setIntervalCount(String(item?.intervalCount??1));setStartDate(item?.startDate??today());setEndDate(item?.endDate??"");setShowEndDate(Boolean(item?.endDate));setError("");await loadCategories(item?.type??"expense",item?.categoryId);setFormOpen(true);};
 const save=async()=>{setError("");if(!/^\d+(\.\d{1,2})?$/.test(amount.trim())||Number(amount)<=0){setError("Enter a positive amount with up to two decimal places.");return;}const interval=Number(intervalCount);if(!Number.isInteger(interval)||interval<1||interval>120){setError("Repeat interval must be between 1 and 120.");return;}if(!accountId||!categoryId){setError("Choose an account and category.");return;}try{setSaving(true);await createRecurringRepository(db).save({id:editing?.id??makeId(),name,type,amountMinor:Math.round(Number(amount)*100),accountId,categoryId,frequency,intervalCount:interval,startDate,endDate:endDate.trim()||null});setFormOpen(false);await load();showToast(editing?"Recurring schedule updated successfully.":"Recurring schedule added successfully.","success");}catch(e){const message=e instanceof Error?e.message:"Unable to save recurring schedule.";setError(message);showToast(message,"error");}finally{setSaving(false);}};
 const generate=()=>Alert.alert("Generate due entries?","This adds all scheduled income and expenses due through today to transaction history. Existing occurrences will not be duplicated.",[{text:"Cancel",style:"cancel"},{text:"Generate",onPress:async()=>{try{const result=await createRecurringRepository(db).generateDue(today());await load();showToast(result.generatedCount+" recurring transaction(s) generated"+(result.skippedCount?". "+result.skippedCount+" duplicate(s) skipped.":"."),"success");}catch(e){const message=e instanceof Error?e.message:"Please try again.";Alert.alert("Unable to generate entries",message);showToast(message,"error");}}}]);
 const toggle=async(item:RecurringRule)=>{try{await createRecurringRepository(db).setActive(item.id,!item.isActive);await load();showToast(item.isActive?"Recurring schedule paused successfully.":"Recurring schedule resumed successfully.","success");}catch(e){const message=e instanceof Error?e.message:"Please try again.";Alert.alert("Unable to update schedule",message);showToast(message,"error");}};
 const remove=(item:RecurringRule)=>Alert.alert("Delete recurring schedule?",item.generatedCount?"Generated transactions will remain in your history.":"This schedule will be permanently deleted.",[{text:"Cancel",style:"cancel"},{text:"Delete",style:"destructive",onPress:async()=>{try{await createRecurringRepository(db).delete(item.id);await load();showToast("Recurring schedule deleted successfully.","success");}catch(e){const message=e instanceof Error?e.message:"Please try again.";Alert.alert("Unable to delete",message);showToast(message,"error");}}}]);
 return <SafeAreaView style={[s.safe,{backgroundColor:p.background}]} edges={["top","left","right"]}><View style={s.page}>
  <View style={s.header}><Pressable onPress={()=>router.back()} style={[s.back,{backgroundColor:p.surface,borderColor:p.border}]}><MaterialCommunityIcons name="arrow-left" size={21} color={p.text}/></Pressable><View style={{flex:1,minWidth:0}}><Text style={[s.eyebrow,{color:p.primary}]}>AUTOMATED PLANNING</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[s.title,{color:p.text}]}>Recurring</Text></View>{rules.length>0?<Pressable onPress={()=>void openForm()} style={[s.add,{backgroundColor:p.primary}]}><MaterialCommunityIcons name="plus" size={18} color={p.onPrimary}/><Text style={[s.addText,{color:p.onPrimary}]}>Add</Text></Pressable>:null}</View>
  <View style={[s.info,{backgroundColor:p.surface,borderColor:p.border}]}><MaterialCommunityIcons name="calendar-sync-outline" size={22} color={p.primary}/><Text style={[s.infoText,{color:p.textMuted}]}>Set up regular income and expenses. Nothing is added to your accounts until you review and generate due entries.</Text></View>
  <Pressable onPress={generate} style={[s.generate,{backgroundColor:p.primarySoft,borderColor:p.primary}]}><MaterialCommunityIcons name="play-circle-outline" size={21} color={p.primary}/><Text style={[s.generateText,{color:p.primary}]}>Generate entries due through today</Text><MaterialCommunityIcons name="chevron-right" size={20} color={p.primary}/></Pressable>
  <ScrollView contentContainerStyle={{gap:spacing.cardGap,paddingBottom:30}}>
   {rules.length===0?<View style={[s.empty,{backgroundColor:p.surface,borderColor:p.border}]}><MaterialCommunityIcons name="autorenew" size={34} color={p.primary}/><Text style={[s.cardTitle,{color:p.text,textAlign:"center",marginTop:10}]}>No recurring schedules yet</Text><Text style={{color:p.textMuted,textAlign:"center",lineHeight:19,marginTop:6}}>Add salary, rent, utilities, allowances, or any income and expense that repeats.</Text><Pressable onPress={()=>void openForm()} style={[s.primary,{backgroundColor:p.primary}]}><Text style={[s.primaryText,{color:p.onPrimary}]}>Create a schedule</Text></Pressable></View>:(rules ?? []).map(item=><View key={item.id} style={[s.card,{backgroundColor:p.surface,borderColor:p.border,opacity:item.isActive?1:0.68}]}>
    <View style={s.cardTop}>
      <View style={[s.iconBox,{backgroundColor:item.type==="income"?p.successSoft:p.warningSoft}]}><MaterialCommunityIcons name={item.type==="income"?"trending-up":"repeat"} size={21} color={item.type==="income"?p.income:p.warning}/></View>
      <View style={{flex:1,minWidth:0}}><Text style={[s.cardTitle,{color:p.text}]} numberOfLines={1}>{item.name}</Text><Text style={[s.subText,{color:p.textMuted}]} numberOfLines={1}>{item.type==="income"?"Income":"Expense"} · {repeatLabel(item.frequency,item.intervalCount)}</Text></View>
      <View style={s.cardHeaderActions}>
        <Text style={[s.status,{color:item.isActive?p.success:p.textMuted}]}>{item.isActive?"Active":"Paused"}</Text>
        <CardOverflowMenu label={item.name} actions={[
          { label: "Edit schedule", icon: "pencil-outline", onPress: () => void openForm(item) },
          { label: item.isActive ? "Pause schedule" : "Resume schedule", icon: item.isActive ? "pause-circle-outline" : "play-circle-outline", onPress: () => void toggle(item) },
          { label: "Delete schedule", icon: "trash-can-outline", destructive: true, onPress: () => remove(item) },
        ]} />
      </View>
    </View>
    <Text style={[s.amountText,{color:p.text}]}>{fmt(item.amountMinor,item.currencyCode)}</Text>
    <View style={s.metaRow}>
      <Text style={[s.meta,{color:p.textMuted}]} numberOfLines={1}>{item.accountName} · {item.categoryName}</Text>
      <Text style={[s.meta,{color:p.textMuted}]} numberOfLines={1}>Next: {item.nextOccurrenceDate}</Text>
    </View>
   </View>)}
  </ScrollView>
 </View>
 <Modal visible={formOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setFormOpen(false)}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}><SafeAreaView style={[s.modal,{backgroundColor:p.background}]} edges={["top","left","right"]}><ScrollView contentContainerStyle={s.form} keyboardShouldPersistTaps="handled">
  <View style={s.header}><Text style={[s.modalTitle,{color:p.text}]}>{editing?"Edit schedule":"New schedule"}</Text><Pressable onPress={()=>setFormOpen(false)}><MaterialCommunityIcons name="close" size={23} color={p.textMuted} /></Pressable></View>
  <Text style={[s.label,{color:p.text}]}>Name</Text><TextInput value={name} onChangeText={setName} placeholder="e.g. Monthly salary" placeholderTextColor={p.textMuted} style={[s.input,{color:p.text,backgroundColor:p.surface,borderColor:p.border}]}/>
  <Text style={[s.label,{color:p.text}]}>Type</Text><View style={s.chips}>{(["income","expense"] as const).map(v=><Pressable key={v} onPress={()=>{setType(v);void loadCategories(v);}} style={[s.chip,{backgroundColor:type===v?p.primary:p.surface,borderColor:type===v?p.primary:p.border}]}><Text style={{color:type===v?"#fff":p.text,fontWeight:"700",textTransform:"capitalize"}}>{v}</Text></Pressable>)}</View>
  <Text style={[s.label,{color:p.text}]}>Amount</Text><TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={p.textMuted} style={[s.input,s.amountInput,{color:p.text,backgroundColor:p.surface,borderColor:p.border}]}/>
  <SelectField label="Linked account" required value={accountId} options={(accounts ?? []).map(a=>({value:a.id,label:a.name,description:a.currencyCode}))} onChange={setAccountId} placeholder="Select account" />
  <SelectField label="Category" required value={categoryId} options={(categories ?? []).map(c=>({value:c.id,label:c.name}))} onChange={setCategoryId} placeholder="Select category" />
  <Text style={[s.label,{color:p.text}]}>Repeat</Text><View style={s.repeatRow}><Text style={{color:p.text,fontWeight:"700",fontSize:13}}>Every</Text><TextInput value={intervalCount} onChangeText={setIntervalCount} keyboardType="number-pad" placeholder="1" placeholderTextColor={p.textMuted} style={[s.intervalInput,{color:p.text,backgroundColor:p.surface,borderColor:p.border}]}/>{(["daily","weekly","monthly","yearly"] as RecurringFrequency[]).map(v=><Pressable key={v} onPress={()=>setFrequency(v)} style={[s.unitChip,{backgroundColor:frequency===v?p.primary:p.surface,borderColor:frequency===v?p.primary:p.border}]}><Text numberOfLines={1} style={{color:frequency===v?"#fff":p.text,fontWeight:"700",fontSize:12}}>{v === "daily" ? "Day" : v === "weekly" ? "Week" : v === "monthly" ? "Month" : "Year"}</Text></Pressable>)}</View>
  <DateField label="Start date" required value={startDate} onChange={setStartDate} />
  <Pressable onPress={()=>{ if (showEndDate) setEndDate(""); setShowEndDate(v=>!v); }} style={s.endToggle}><MaterialCommunityIcons name={showEndDate?"minus-circle-outline":"plus-circle-outline"} size={18} color={p.primary}/><Text style={{color:p.primary,fontWeight:"800",fontSize:12}}>{showEndDate?"Hide end date":"Set end date"}{showEndDate?"":" (optional)"}</Text></Pressable>
  {showEndDate ? <DateField label="End date" value={endDate} onChange={setEndDate} placeholder="No end date" /> : null}
  {error?<Text style={[s.error,{color:p.expense}]}>{error}</Text>:null}<Pressable disabled={saving} onPress={()=>void save()} style={[s.primary,{backgroundColor:p.primary,opacity:saving?0.6:1}]}><Text style={[s.primaryText,{color:p.onPrimary}]}>{saving?"Saving…":editing?"Save changes":"Create schedule"}</Text></Pressable>
 </ScrollView></SafeAreaView></KeyboardAvoidingView>
    </Modal>
 </SafeAreaView>;
}
const s=StyleSheet.create({
 safe:{flex:1},page: { flex: 1, paddingHorizontal: spacing.page, paddingTop: spacing.screenTop },header:{flexDirection:"row",alignItems:"center",gap:12,marginBottom:spacing.lg},
 back:{width:44,height:44,borderRadius: radius.md,borderWidth:1,alignItems:"center",justifyContent:"center"},eyebrow:{fontSize:10,fontWeight:"800",letterSpacing:1},title: {fontSize: typography.screenTitle,fontWeight:"800",marginTop:2,flexShrink:1},
 add:{flexDirection:"row",alignItems:"center",gap:4,paddingHorizontal:14,paddingVertical:10,borderRadius:12},addText:{color:"#fff",fontWeight:"700"},
 info:{borderWidth:1,borderRadius:15,padding:13,flexDirection:"row",alignItems:"center",gap:10,marginBottom:10},infoText:{flex:1,fontSize:11,lineHeight:17},
 generate:{borderWidth:1,borderRadius: radius.md,padding:13,flexDirection:"row",alignItems:"center",gap:9,marginBottom:14},generateText:{flex:1,fontSize:12,fontWeight:"800"},
 card:{borderWidth:1,borderRadius:radius.lg,padding:spacing.card,gap:spacing.sm},cardTop:{flexDirection:"row",alignItems:"center",gap:spacing.md,minHeight:controlSize.iconButton},iconBox:{width:40,height:40,borderRadius: radius.md,alignItems:"center",justifyContent:"center"},
 cardTitle:{fontSize:14,fontWeight:"900"},subText:{fontSize:11,marginTop:3},status:{fontSize:10,fontWeight:"800",textTransform:"uppercase"},amountText:{fontSize:21,fontWeight:"800"},
 metaRow:{flexDirection:"row",flexWrap:"wrap",justifyContent:"space-between",gap:5},meta:{fontSize:10},cardFooter:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:spacing.md,marginTop:spacing.sm},cardHeaderActions:{flexDirection:"row",alignItems:"center",gap:spacing.xs},empty:{borderWidth:1,borderRadius:18,padding:22,alignItems:"center",marginTop:8},
 primary:{ minHeight: 48, padding: spacing.card,borderRadius: radius.md,alignItems:"center",marginTop:16},primaryText:{color:"#fff",fontWeight:"700"},modal:{flex:1},form: { padding: spacing.page,paddingBottom:40},modalTitle:{flex:1,fontSize:22,fontWeight:"800"},
 label:{fontSize:13,fontWeight:"700",marginTop:16,marginBottom:8},chips:{flexDirection:"row",flexWrap:"wrap",gap:8},chip:{borderWidth:1,borderRadius:20,paddingHorizontal:12,paddingVertical:9},repeatRow:{flexDirection:"row",alignItems:"center",gap:7},intervalInput:{width:46,minHeight:38,borderWidth:1,borderRadius:11,paddingHorizontal:8,paddingVertical:8,textAlign:"center",fontSize:13,fontWeight:"800"},unitChip:{flex:1,minHeight:38,borderWidth:1,borderRadius:19,paddingHorizontal:5,paddingVertical:8,alignItems:"center",justifyContent:"center"},endToggle:{flexDirection:"row",alignItems:"center",gap:7,marginTop:14,paddingVertical:4},
 input:{borderWidth:1,borderRadius:12,paddingHorizontal:13,paddingVertical:12,fontSize:14},amountInput:{fontSize:21,fontWeight:"800"},error:{fontSize:12,marginTop:12}
});