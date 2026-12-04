import { useCallback, useState } from "react";
import Constants from "expo-constants";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { useFocusEffect, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { SafeAreaView } from "react-native-safe-area-context";
import { createBackupRepository } from "@/services/backup/backup-repository";
import { createCompleteMobileCanonicalSnapshot } from "@/sync/complete-adapters";
import { validateCanonicalSnapshot } from "@/sync/contract";
import { restoreCompleteMobileCanonicalSnapshot } from "@/sync/complete-import";
import { parseBackup } from "@/services/backup/backup-format";
import { useGoogleDrive } from "@/context/google-drive-context";
import { hasInternetConnection } from "@/services/google/google-connectivity";
import { createSettingsRepository, DEFAULT_CURRENCY_CODE, SUPPORTED_DEFAULT_CURRENCIES, type DefaultCurrencyCode } from "@/database/repositories/settings-repository";
import type { ThemePreference } from "@/database/repositories/settings-repository";
import { TransactionDataTools } from "@/components/settings/transaction-data-tools";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ScreenBackButton } from "@/components/ui/screen-back-button";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { AppDialog } from "@/components/ui/app-dialog";
import { SelectField } from "@/components/ui/select-field";
import { useAppTheme } from "@/theme/use-app-theme";
import { typography, spacing, radius } from "@/theme/tokens";
import { useToast } from "@/context/toast-context";

const formatCount = (value: number) => new Intl.NumberFormat("en-PH").format(value);
function parseAnyBackup(text:string){let value:unknown;try{value=JSON.parse(text);}catch{throw new Error("The selected backup is not valid JSON.");}if(typeof value==="object"&&value!==null&&"format" in value&&(value as {format?:unknown}).format==="budgetnest.sync-snapshot"){validateCanonicalSnapshot(value);const s=value as {exportedAt:string;collections:Record<string,unknown[]>};return{kind:"canonical" as const,value,exportedAt:s.exportedAt,appVersion:"Portable snapshot v1",recordCount:Object.values(s.collections).reduce((n,rows)=>n+(Array.isArray(rows)?rows.length:0),0)};}const b=parseBackup(text);return{kind:"legacy" as const,value,exportedAt:b.metadata.exportedAt,appVersion:b.metadata.appVersion,recordCount:Object.values(b.metadata.recordCounts).reduce((n,x)=>n+x,0)};}

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { preference, mode, setPreference, palette } = useAppTheme();
  const { showToast } = useToast();
  const { connected: driveConnected, loading: driveLoading, connecting, connectDrive, disconnectDrive } = useGoogleDrive();

  const [busy, setBusy] = useState(false);
  const [backupDestinationOpen, setBackupDestinationOpen] = useState(false);
  const [restoreSourceOpen, setRestoreSourceOpen] = useState(false);
  const [restoreSource, setRestoreSource] = useState<"Phone Storage" | "Google Drive">("Google Drive");
  const [error, setError] = useState("");
  const [defaultCurrency, setDefaultCurrency] = useState<DefaultCurrencyCode>(DEFAULT_CURRENCY_CODE);
  const [savingCurrency, setSavingCurrency] = useState(false);
  const [savingTheme, setSavingTheme] = useState(false);
  const [overview, setOverview] = useState<{ counts: Record<string, number>; schemaVersion: number } | null>(null);
  const [restoreText, setRestoreText] = useState<string | null>(null);
  const [restoreExportedAt, setRestoreExportedAt] = useState("");
  const [restoreAppVersion, setRestoreAppVersion] = useState("");
  const [restoreRecordCount, setRestoreRecordCount] = useState(0);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [expandedDataSection, setExpandedDataSection] = useState<"csv" | "technical" | null>(null);

  const changeThemePreference = async (next: ThemePreference) => {
    if (next === preference) return;
    setSavingTheme(true);
    setError("");
    try {
      await setPreference(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save your appearance preference.");
    } finally {
      setSavingTheme(false);
    }
  };

  const loadSettings = useCallback(async () => {
    try {
      const repository = createSettingsRepository(db);
      const [currency, data] = await Promise.all([
        repository.getDefaultCurrency(),
        repository.getDataOverview(),
      ]);
      setDefaultCurrency(currency);
      setOverview(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load app settings.");
    }
  }, [db]);

  useFocusEffect(useCallback(() => { void loadSettings(); }, [loadSettings]));

  const changeDefaultCurrency = async (currency: DefaultCurrencyCode) => {
    if (currency === defaultCurrency) return;
    setError("");
    setSavingCurrency(true);
    try {
      await createSettingsRepository(db).setDefaultCurrency(currency);
      setDefaultCurrency(currency);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save your preference.");
    } finally {
      setSavingCurrency(false);
    }
  };

  const exportBackupToGoogle = async () => {
    setError("");
    setBusy(true);
    try {
      if (!driveConnected) await connectDrive();
      const snapshot = await createCompleteMobileCanonicalSnapshot(db, "mobile-" + Platform.OS);
      const json = JSON.stringify(snapshot, null, 2);
      const { uploadBackupToGoogleDrive } = await import("@/services/google/google-drive-service");
      await uploadBackupToGoogleDrive(json);
      showToast("Backup completed successfully.", "success");
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unable to save the backup to Google Drive.";
      setError(message);
      showToast(message, "error");
    } finally {
      setBusy(false);
    }
  };


  const exportBackupToLocal = async () => {
    setError("");
    setBusy(true);
    try {
      const snapshot = await createCompleteMobileCanonicalSnapshot(db, "mobile-" + Platform.OS);
      const json = JSON.stringify(snapshot, null, 2);
      const filename = "budgetnest-portable-" + snapshot.exportedAt.slice(0, 10) + ".json";

      if (Platform.OS === "android") {
        const permission = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
        if (!permission.granted) return;
        const fileUri = await FileSystem.StorageAccessFramework.createFileAsync(
          permission.directoryUri,
          filename,
          "application/json",
        );
        await FileSystem.writeAsStringAsync(fileUri, json, { encoding: FileSystem.EncodingType.UTF8 });
      } else {
        const directory = FileSystem.cacheDirectory;
        if (!directory) throw new Error("Unable to access temporary file storage.");
        const fileUri = directory + filename;
        await FileSystem.writeAsStringAsync(fileUri, json, { encoding: FileSystem.EncodingType.UTF8 });
        if (!(await Sharing.isAvailableAsync())) throw new Error("File sharing is not available on this device.");
        await Sharing.shareAsync(fileUri, { mimeType: "application/json", dialogTitle: "Save BudgetNest backup" });
      }

      setBackupDestinationOpen(false);
      showToast("Local backup saved successfully.", "success");
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unable to save the local backup.";
      setError(message);
      showToast(message, "error");
    } finally {
      setBusy(false);
    }
  };

  const selectLocalRestore = async () => {
    setError("");
    setBusy(true);
    try {
      const selection = await DocumentPicker.getDocumentAsync({
        type: "application/json",
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (selection.canceled || !selection.assets[0]) return;
      const text = await FileSystem.readAsStringAsync(selection.assets[0].uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      const backup = parseAnyBackup(text);
      setRestoreSource("Phone Storage");
      setRestoreText(text);
      setRestoreExportedAt(backup.exportedAt);
      setRestoreAppVersion(backup.appVersion);
      setRestoreRecordCount(backup.recordCount);
      setRestoreSourceOpen(false);
      setConfirmRestore(true);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unable to read the selected local backup.";
      setError(message);
      showToast(message, "error");
    } finally {
      setBusy(false);
    }
  };

  const selectGoogleRestore = async () => {
    setError("");
    setBusy(true);
    try {
      if (!driveConnected) await connectDrive();
      const { downloadLatestBackupFromGoogleDrive } = await import("@/services/google/google-drive-service");
      const text = await downloadLatestBackupFromGoogleDrive();
      if (!text) {
        setError("No BudgetNest backup was found in Google Drive.");
        return;
      }

      const backup = parseAnyBackup(text);
      setRestoreSource("Google Drive");
      setRestoreText(text);
      setRestoreExportedAt(backup.exportedAt);
      setRestoreAppVersion(backup.appVersion);
      setRestoreRecordCount(backup.recordCount);
      setConfirmRestore(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to read the Google Drive backup.");
    } finally {
      setBusy(false);
    }
  };

  const restoreBackup = async () => {
    if (!restoreText) return;
    setError("");
    setBusy(true);
    try {
      const selected = parseAnyBackup(restoreText);
      if (selected.kind === "canonical") await restoreCompleteMobileCanonicalSnapshot(db, selected.value);
      else await createBackupRepository(db, Constants.expoConfig?.version ?? "unknown").restoreJson(restoreText);
      await setPreference(await createSettingsRepository(db).getThemePreference());
      setConfirmRestore(false);
      setRestoreText(null);
      setRestoreExportedAt("");
      setRestoreAppVersion("");
      setRestoreRecordCount(0);
      await loadSettings();
      showToast("Restore completed successfully.", "success");
      Alert.alert("Restore complete", "Your local BudgetNest data has been replaced with the selected " + restoreSource + " backup.", [
        { text: "Continue", onPress: () => router.replace("/") },
      ]);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unable to restore the selected backup.";
      setError(message);
      showToast(message, "error");
    } finally {
      setBusy(false);
    }
  };

  const totalRecords = overview
    ? Object.values(overview.counts).reduce((total, count) => total + count, 0)
    : 0;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.pageHeader}>
          <ScreenBackButton backgroundColor={palette.surface} borderColor={palette.border} color={palette.text} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.eyebrow, { color: palette.primary }]}>PREFERENCES</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.title, { color: palette.text }]}>Settings</Text>
          </View>
        </View>
        <Text style={[styles.subtitle, { color: palette.textMuted }]}>
          Simple controls for how BudgetNest looks and how your data is stored.
        </Text>

        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={styles.googleHeader}>
            <View style={[styles.appearanceIcon, { backgroundColor: palette.primarySoft }]}>
              <MaterialCommunityIcons name="google-drive" size={22} color={palette.primary} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>GOOGLE DRIVE</Text>
              <View style={styles.driveStatusRow}>
                <Text style={[styles.cardTitle, { color: palette.text }]}>
                  {driveLoading ? "Checking connection…" : driveConnected ? "Connected" : "Not connected"}
                </Text>
                {!driveLoading ? <MaterialCommunityIcons name={driveConnected ? "check-circle" : "cloud-outline"} size={18} color={driveConnected ? palette.income : palette.textMuted} /> : null}
              </View>
              <Text style={[styles.cardDescription, { color: palette.textMuted }]}>
                {driveConnected ? "Ready for manual backup and restore. Your financial records remain stored on this device." : "Connect only when you want to back up or restore your data through Google Drive."}
              </Text>
            </View>
          </View>
          <Pressable
            disabled={driveLoading || connecting || busy}
            onPress={() => {
              setError("");
              if (driveConnected) {
                Alert.alert("Disconnect Google Drive?", "BudgetNest will no longer access your Drive backups until you connect again. Existing backup files will remain in Google Drive.", [
                  { text: "Cancel", style: "cancel" },
                  { text: "Disconnect", style: "destructive", onPress: () => {
                    void disconnectDrive().then(() => showToast("Google Drive disconnected.", "success")).catch(e => {
                      const message = e instanceof Error ? e.message : "Unable to disconnect Google Drive.";
                      setError(message); showToast(message, "error");
                    });
                  } },
                ]);
                return;
              }
              void (async () => {
                try {
                  if (!(await hasInternetConnection())) throw new Error("Connect to the internet to connect Google Drive.");
                  await connectDrive();
                  showToast("Google Drive connected successfully.", "success");
                } catch (e) {
                  const message = e instanceof Error ? e.message : "Unable to connect Google Drive.";
                  setError(message); showToast(message, "error");
                }
              })();
            }}
            style={[styles.driveConnectButton, { borderColor: palette.border, opacity: driveLoading || connecting || busy ? 0.6 : 1 }]}
          >
            <MaterialCommunityIcons name={connecting ? "progress-clock" : driveConnected ? "cloud-off-outline" : "google-drive"} size={19} color={palette.text} />
            <Text style={[styles.driveConnectText, { color: palette.text }]}>
              {connecting ? "Connecting…" : driveConnected ? "Disconnect Google Drive" : "Connect Google Drive"}
            </Text>
          </Pressable>
        </View>

        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={styles.appearanceHeader}>
            <View style={[styles.appearanceIcon, { backgroundColor: palette.primarySoft }]}>
              <MaterialCommunityIcons name="palette-outline" size={21} color={palette.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: palette.text }]}>Appearance</Text>
              <Text style={[styles.cardDescription, { color: palette.textMuted }]}>Choose how BudgetNest looks.</Text>
            </View>
          </View>
          <View style={styles.appearanceOptions}>
            {([
              { value: "system", label: "System", icon: "theme-light-dark" },
              { value: "light", label: "Light", icon: "white-balance-sunny" },
              { value: "dark", label: "Dark", icon: "moon-waning-crescent" },
            ] as const).map((option) => {
              const selected = preference === option.value;
              return (
                <Pressable key={option.value} disabled={savingTheme} onPress={() => void changeThemePreference(option.value)} accessibilityRole="radio" accessibilityState={{ checked: selected, disabled: savingTheme }} style={[styles.appearanceOption, { borderColor: selected ? palette.primary : palette.border, backgroundColor: selected ? (palette.primarySoft) : palette.surface }]}>
                  <MaterialCommunityIcons name={option.icon} size={19} color={selected ? palette.primary : palette.textMuted} />
                  <Text style={{ color: selected ? palette.primary : palette.text, fontSize: 11, fontWeight: "800", marginTop: 5 }}>{option.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={[styles.note, { color: palette.textMuted }]}>
            {preference === "system" ? "Following your device appearance. Currently " + mode + "." : (mode === "dark" ? "Dark" : "Light") + " appearance is saved on this device."}
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.cardTitle, { color: palette.text }]}>Default currency</Text>
          <Text style={[styles.cardDescription, { color: palette.textMuted }]}>
            Starting currency for new accounts.
          </Text>
          <SelectField
            label="Preferred currency"
            value={defaultCurrency}
            options={SUPPORTED_DEFAULT_CURRENCIES.map(currency => ({ value: currency.code, label: currency.code, description: currency.label }))}
            onChange={value => void changeDefaultCurrency(value as DefaultCurrencyCode)}
            disabled={savingCurrency}
            placeholder="Select currency"
          />
          {savingCurrency ? <Text style={[styles.note, { color: palette.textMuted }]}>Saving preference…</Text> : null}
        </View>

        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={styles.googleHeader}>
            <View style={[styles.appearanceIcon, { backgroundColor: palette.primarySoft }]}>
              <MaterialCommunityIcons name="cloud-upload-outline" size={22} color={palette.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: palette.text }]}>Backup & restore</Text>
              <Text style={[styles.cardDescription, { color: palette.textMuted }]}>Save a complete copy of your BudgetNest data or restore a previous backup.</Text>
            </View>
          </View>
          <View style={styles.backupRestoreActions}>
            <Pressable disabled={busy} onPress={() => setBackupDestinationOpen(true)} style={[styles.dataAction, { borderColor: palette.border, opacity: busy ? 0.6 : 1 }]}>
              <View style={[styles.dataActionIcon, { backgroundColor: palette.primarySoft }]}><MaterialCommunityIcons name="cloud-upload-outline" size={20} color={palette.primary} /></View>
              <View style={{ flex: 1, minWidth: 0 }}><Text style={[styles.dataActionTitle, { color: palette.text }]}>Back up your data</Text><Text style={[styles.dataActionDescription, { color: palette.textMuted }]}>Save a copy to phone storage or Google Drive</Text></View>
              <MaterialCommunityIcons name="chevron-right" size={20} color={palette.textMuted} />
            </Pressable>
            <Pressable disabled={busy} onPress={() => setRestoreSourceOpen(true)} style={[styles.dataAction, { borderColor: palette.border, opacity: busy ? 0.6 : 1 }]}>
              <View style={[styles.dataActionIcon, { backgroundColor: palette.primarySoft }]}><MaterialCommunityIcons name="cloud-download-outline" size={20} color={palette.primary} /></View>
              <View style={{ flex: 1, minWidth: 0 }}><Text style={[styles.dataActionTitle, { color: palette.text }]}>Restore your data</Text><Text style={[styles.dataActionDescription, { color: palette.textMuted }]}>Choose a backup from phone storage or Google Drive</Text></View>
              <MaterialCommunityIcons name="chevron-right" size={20} color={palette.textMuted} />
            </Pressable>
          </View>
          <Text style={[styles.note, { color: palette.textMuted }]}>Backups are manual copies, not live sync. Restore replaces this device's local data. Backup files, including Google Drive backups, are not encrypted by BudgetNest; anyone with access to a file can read their contents.</Text>
        </View>

        <TransactionDataTools onImported={() => void loadSettings()} />

        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>

          <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>YOUR DATA ON THIS DEVICE</Text>
          <Text style={[styles.dataSummary, { color: palette.text }]}>
            Records on this device: {overview ? formatCount(totalRecords) : "—"} · Local storage
          </Text>
          <Pressable onPress={() => setExpandedDataSection(expandedDataSection === "csv" ? null : "csv")} style={styles.expandRow}>
            <View style={{ flex: 1 }}><Text style={[styles.expandTitle, { color: palette.text }]}>CSV import rules & template</Text><Text style={[styles.expandHint, { color: palette.textMuted }]}>Columns, matching, duplicates, and limits</Text></View>
            <MaterialCommunityIcons name={expandedDataSection === "csv" ? "chevron-up" : "chevron-down"} size={20} color={palette.textMuted} />
          </Pressable>
          {expandedDataSection === "csv" ? <Text style={[styles.expandBody, { color: palette.textMuted }]}>Required columns: account_name, currency, transaction_type, amount, category, description, and transaction_date. Active accounts match by name and currency. Missing categories can be created; duplicates are skipped. Transfers are excluded. Maximum: 5 MB and 5,000 rows. Use the Share CSV import template action above.</Text> : null}
          <Pressable onPress={() => setExpandedDataSection(expandedDataSection === "technical" ? null : "technical")} style={styles.expandRow}>
            <View style={{ flex: 1 }}><Text style={[styles.expandTitle, { color: palette.text }]}>Technical details</Text><Text style={[styles.expandHint, { color: palette.textMuted }]}>Local SQLite and database version</Text></View>
            <MaterialCommunityIcons name={expandedDataSection === "technical" ? "chevron-up" : "chevron-down"} size={20} color={palette.textMuted} />
          </Pressable>
          {expandedDataSection === "technical" ? <View style={styles.expandBody}><Text style={[styles.expandLine, { color: palette.textMuted }]}>Storage: Local SQLite on this device</Text><Text style={[styles.expandLine, { color: palette.textMuted }]}>Records: {overview ? formatCount(totalRecords) : "—"}</Text><Text style={[styles.expandLine, { color: palette.textMuted }]}>Database version: {overview?.schemaVersion ?? "—"}</Text></View> : null}
        </View>

        {error ? (
          <View style={[styles.errorCard, { backgroundColor: palette.dangerSoft }]}>
            <Text style={[styles.errorTitle, { color: palette.primary }]}>Settings action failed</Text>
            <Text style={[styles.errorText, { color: palette.text }]}>{error}</Text>
          </View>
        ) : null}
      </ScrollView>


      <BottomSheet visible={backupDestinationOpen} title="Choose backup destination" onClose={() => { if (!busy) setBackupDestinationOpen(false); }}>
        <Text style={[styles.confirmText, { color: palette.textMuted }]}>Choose where to save a complete copy of your BudgetNest data.</Text>
        <Pressable disabled={busy} onPress={() => void exportBackupToLocal()} style={[styles.choiceButton, { borderColor: palette.border }]}>
          <View style={[styles.dataActionIcon, { backgroundColor: palette.primarySoft }]}><MaterialCommunityIcons name="folder-outline" size={20} color={palette.primary} /></View>
          <View style={{ flex: 1 }}><Text style={[styles.choiceTitle, { color: palette.text }]}>Phone Storage</Text><Text style={[styles.choiceDescription, { color: palette.textMuted }]}>Choose a folder on this device</Text></View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={palette.textMuted} />
        </Pressable>
        <Pressable disabled={busy} onPress={() => { setBackupDestinationOpen(false); void exportBackupToGoogle(); }} style={[styles.choiceButton, { borderColor: palette.border }]}>
          <View style={[styles.dataActionIcon, { backgroundColor: palette.primarySoft }]}><MaterialCommunityIcons name="google-drive" size={20} color={palette.primary} /></View>
          <View style={{ flex: 1 }}><Text style={[styles.choiceTitle, { color: palette.text }]}>Google Drive</Text><Text style={[styles.choiceDescription, { color: palette.textMuted }]}>Connect Google Drive when you choose this option</Text></View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={palette.textMuted} />
        </Pressable>
      </BottomSheet>

      <BottomSheet visible={restoreSourceOpen} title="Choose backup source" onClose={() => { if (!busy) setRestoreSourceOpen(false); }}>
        <Text style={[styles.confirmText, { color: palette.textMuted }]}>Restoring replaces the current local records after the backup is validated.</Text>
        <Pressable disabled={busy} onPress={() => void selectLocalRestore()} style={[styles.choiceButton, { borderColor: palette.border }]}>
          <View style={[styles.dataActionIcon, { backgroundColor: palette.primarySoft }]}><MaterialCommunityIcons name="folder-open-outline" size={20} color={palette.primary} /></View>
          <View style={{ flex: 1 }}><Text style={[styles.choiceTitle, { color: palette.text }]}>Phone Storage</Text><Text style={[styles.choiceDescription, { color: palette.textMuted }]}>Select a BudgetNest JSON backup file</Text></View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={palette.textMuted} />
        </Pressable>
        <Pressable disabled={busy} onPress={() => { setRestoreSourceOpen(false); void selectGoogleRestore(); }} style={[styles.choiceButton, { borderColor: palette.border }]}>
          <MaterialCommunityIcons name="google-drive" size={21} color={palette.primary} />
          <View style={{ flex: 1 }}><Text style={[styles.choiceTitle, { color: palette.text }]}>Google Drive</Text><Text style={[styles.choiceDescription, { color: palette.textMuted }]}>Connect Google Drive when you choose this option</Text></View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={palette.textMuted} />
        </Pressable>
      </BottomSheet>

      <AppDialog
        visible={confirmRestore}
        title={`Restore this ${restoreSource} backup?`}
        message={`This will replace the current local records with the selected ${restoreSource} backup.\\n\\nBackup date: ${restoreExportedAt ? new Date(restoreExportedAt).toLocaleString() : "Unknown"}\\nBackup app version: ${restoreAppVersion || "Unknown"}\\nRecords included: ${formatCount(restoreRecordCount)}\\n\\nThe backup is integrity-checked before any data is changed.`}
        confirmLabel={busy ? "Restoring…" : "Restore data"}
        cancelLabel="Cancel"
        onCancel={() => setConfirmRestore(false)}
        onConfirm={() => void restoreBackup()}
        destructive
        busy={busy}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { paddingHorizontal: spacing.page, paddingTop: spacing.screenTop, paddingBottom: spacing.screenBottom, gap: spacing.lg },
  pageHeader: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  eyebrow: { fontSize: 11, fontWeight: "800", letterSpacing: 1.1 },
  title: { fontSize: typography.screenTitle, fontWeight: "800", marginTop: 1, flexShrink: 1 },
  subtitle: { fontSize: 14, lineHeight: 21, marginTop: 0, marginBottom: spacing.sm },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg },
  cardTitle: { fontSize: 17, fontWeight: "800" },
  sectionLabel: { fontSize: 10, fontWeight: "900", letterSpacing: 0.8 },
  dataSummary: { fontSize: 13, fontWeight: "800", marginTop: 8 },
  cardDescription: { fontSize: 13, lineHeight: 20, marginTop: 7 },
  googleHeader: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  choiceButton: { minHeight: 72, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: spacing.md },
  choiceTitle: { fontSize: 13, fontWeight: "800" },
  choiceDescription: { fontSize: 11, lineHeight: 16, marginTop: 3 },
  appearanceHeader: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  appearanceIcon: { width: 44, height: 44, borderRadius: radius.card, alignItems: "center", justifyContent: "center" },
  appearanceOptions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.lg },
  appearanceOption: { flex: 1, minHeight: 68, borderWidth: 1, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  driveStatusRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: 4 },
  driveConnectButton: { minHeight: 48, paddingHorizontal: spacing.md, borderRadius: radius.md, borderWidth: 1, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: spacing.sm, marginTop: spacing.lg },
  driveConnectText: { fontSize: 13, fontWeight: "800" },
  backupRestoreActions: { gap: spacing.sm, marginTop: spacing.lg },
  dataAction: { minHeight: 68, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, flexDirection: "row", alignItems: "center", gap: spacing.md },
  dataActionIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  dataActionTitle: { fontSize: 13, fontWeight: "800" },
  dataActionDescription: { fontSize: 11, lineHeight: 16, marginTop: 3 },
  note: { fontSize: 11, lineHeight: 17, marginTop: spacing.md },
  primaryButton: { padding: 15, borderRadius: radius.md, alignItems: "center", marginTop: spacing.lg },
  primaryText: { color: "#fff", fontWeight: "700" },
  secondaryButton: { padding: 15, borderRadius: radius.md, borderWidth: 1, alignItems: "center", marginTop: 10 },
  secondaryText: { fontWeight: "700" },
  expandRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "rgba(15, 23, 42, 0.08)", marginTop: 6 },
  expandTitle: { fontSize: 12, fontWeight: "800" },
  expandHint: { fontSize: 10, lineHeight: 15, marginTop: 3 },
  expandBody: { fontSize: 11, lineHeight: 17, paddingBottom: 10, paddingTop: 2 },
  expandLine: { fontSize: 11, lineHeight: 18 },
  overviewRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: "rgba(15, 23, 42, 0.08)" },
  overviewLabel: { fontSize: 12 },
  overviewValue: { fontSize: 13, fontWeight: "800" },
  errorCard: { borderRadius: radius.card, padding: spacing.card, marginTop: spacing.md },
  errorTitle: { fontSize: 13, fontWeight: "800" },
  errorText: { fontSize: 12, lineHeight: 18, marginTop: 4 },
  confirmText: { fontSize: 13, lineHeight: 20, marginTop: 2 },
  dismissError: { marginTop: 8, alignSelf: "flex-start" },
});