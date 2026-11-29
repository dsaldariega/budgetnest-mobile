import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => {
  const iosUrlScheme = process.env.GOOGLE_IOS_URL_SCHEME?.trim();
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON?.trim();

  const plugins = (config.plugins ?? []).filter(
    (plugin) =>
      plugin !== "react-native-nitro-google-signin" && plugin !== "expo-sharing",
  );

  plugins.push("expo-sharing");

  const googleSignInPlugin = iosUrlScheme
    ? [
        "react-native-nitro-google-signin",
        {
          iosUrlScheme,
          ...(googleServicesFile
            ? { androidGoogleServicesFile: googleServicesFile }
            : {}),
        },
      ]
    : [
        "react-native-nitro-google-signin",
        ...(googleServicesFile
          ? [{ androidGoogleServicesFile: googleServicesFile }]
          : []),
      ];

  plugins.push(googleSignInPlugin);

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
