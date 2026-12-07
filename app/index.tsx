import { Redirect } from "expo-router";

export default function EntryRoute() {
  // Match the web welcome flow: show onboarding at the start of each fresh app session.
  return <Redirect href="/welcome" />;
}
