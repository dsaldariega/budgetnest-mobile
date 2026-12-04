import { Redirect } from "expo-router";

export default function EntryRoute() {
  // Google Drive is optional storage authorization, never an app sign-in gate.
  return <Redirect href="/(tabs)" />;
}
