import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) => readFileSync(path, "utf8");
const settings = read("app/settings.tsx");
const entry = read("app/index.tsx");
const context = read("src/context/google-drive-context.tsx");
const auth = read("src/services/google/google-auth.ts");
const drive = read("src/services/google/google-drive-service.ts");
const brand = read("src/components/ui/budgetnest-brand.tsx");
const welcome = read("app/welcome.tsx");

test("app entry never depends on a Google profile connection", () => {
  assert.doesNotMatch(entry, /useGoogleAuth|user\s*\?/);
  assert.match(entry, /Redirect href="\/\(tabs\)"/);
});

test("Google connection state is represented only as Google Drive availability", () => {
  assert.match(context, /connected: boolean/);
  assert.match(context, /connectDrive/);
  assert.match(context, /disconnectDrive/);
  assert.doesNotMatch(context, /OneTapSuccessData|user:/);
  assert.doesNotMatch(settings, /GOOGLE ACCOUNT|Google account connected|Change Google account|Disconnect Google account/);
  assert.match(settings, /Connect Google Drive/);
  assert.match(settings, /Disconnect Google Drive/);
});

test("Google Drive requests only the private app-data scope", () => {
  assert.match(auth, /https:\/\/www\.googleapis\.com\/auth\/drive\.appdata/);
  assert.match(auth, /requestScopes\(\[GOOGLE_DRIVE_APP_DATA_SCOPE\]\)/);
  assert.match(drive, /appDataFolder/);
});

test("portable Drive backup and legacy restore remain supported", () => {
  assert.match(drive, /PORTABLE_BACKUP_FILENAME/);
  assert.match(drive, /LEGACY_BACKUP_FILENAME/);
  assert.match(drive, /downloadLatestBackupFromGoogleDrive/);
});

test("welcome screen describes optional Drive backup without profile sign-in", () => {
  assert.doesNotMatch(welcome, /useGoogleAuth|Connect with Google|signIn\(/);
  assert.match(welcome, /Google Drive in Settings/);
});

test("brand typography uses font-size-relative line heights", () => {
  assert.match(brand, /lineHeight: size \* 0\.58/);
  assert.match(brand, /lineHeight: size \* 0\.34/);
  assert.doesNotMatch(brand, /lineHeight: 1\.15|lineHeight: 1\.3/);
});
