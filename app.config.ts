import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => {
  const iosUrlScheme = process.env.GOOGLE_IOS_URL_SCHEME?.trim();
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON?.trim();

  const plugins = (config.plugins ?? []).filter(
    (plugin) =>
      plugin !== "react-native-nitro-google-signin" && plugin !== "expo-sharing",
  );

  plugins.push("expo-sharing");

  const googleSignInOptions: {
    iosUrlScheme?: string;
    androidGoogleServicesFile?: string;
  } = {
    ...(iosUrlScheme ? { iosUrlScheme } : {}),
    ...(googleServicesFile
      ? { androidGoogleServicesFile: googleServicesFile }
      : {}),
  };

  const googleSignInPlugin: [
    string,
    {
      iosUrlScheme?: string;
      androidGoogleServicesFile?: string;
    },
  ] = ["react-native-nitro-google-signin", googleSignInOptions];

  if (iosUrlScheme || googleServicesFile) {
    plugins.push(googleSignInPlugin);
  }

  return {
    ...config,
    name: config.name ?? "BudgetNest",
    slug: config.slug ?? "budgetnest-mobile",
    version: config.version ?? "1.0.0",
    android: {
      ...config.android,
      ...(googleServicesFile ? { googleServicesFile } : {}),
    },
    plugins,
  };
};
