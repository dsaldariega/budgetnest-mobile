import Constants from "expo-constants";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";

type GoogleDriveContextValue = {
  connected: boolean;
  loading: boolean;
  connecting: boolean;
  error: string;
  isGoogleDriveAvailable: boolean;
  connectDrive: () => Promise<void>;
  disconnectDrive: () => Promise<void>;
  getDriveToken: () => Promise<string>;
  clearError: () => void;
};

const GoogleDriveContext = createContext<GoogleDriveContextValue | null>(null);
const isExpoGo = Constants.executionEnvironment === "storeClient";

export function GoogleDriveProvider({ children }: PropsWithChildren) {
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(!isExpoGo);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isExpoGo) {
      setConnected(false);
      setLoading(false);
      return;
    }
    let mounted = true;
    void import("@/services/google/google-auth")
      .then(({ restoreGoogleDriveConnection }) => {
        if (mounted) setConnected(restoreGoogleDriveConnection());
      })
      .catch(() => {
        if (mounted) setConnected(false);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  const connectDrive = useCallback(async () => {
    setError("");
    if (isExpoGo) {
      const message = "Google Drive backup requires a BudgetNest development build. Expo Go does not include the required native module. You can continue using BudgetNest locally.";
      setError(message);
      throw new Error(message);
    }
    setConnecting(true);
    try {
      const { connectGoogleDrive } = await import("@/services/google/google-auth");
      await connectGoogleDrive();
      setConnected(true);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unable to connect Google Drive.";
      setError(message);
      throw e;
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnectDrive = useCallback(async () => {
    setError("");
    if (isExpoGo) { setConnected(false); return; }
    setConnecting(true);
    try {
      const { disconnectGoogleDrive } = await import("@/services/google/google-auth");
      await disconnectGoogleDrive();
      setConnected(false);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unable to disconnect Google Drive.";
      setError(message);
      throw e;
    } finally {
      setConnecting(false);
    }
  }, []);

  const getDriveToken = useCallback(async () => {
    if (isExpoGo) throw new Error("Google Drive backup requires a BudgetNest development build.");
    const { getDriveAccessToken } = await import("@/services/google/google-auth");
    return getDriveAccessToken();
  }, []);

  const clearError = useCallback(() => setError(""), []);
  const value = useMemo(() => ({
    connected, loading, connecting, error,
    isGoogleDriveAvailable: !isExpoGo,
    connectDrive, disconnectDrive, getDriveToken, clearError,
  }), [connected, loading, connecting, error, connectDrive, disconnectDrive, getDriveToken, clearError]);

  return <GoogleDriveContext.Provider value={value}>{children}</GoogleDriveContext.Provider>;
}

export function useGoogleDrive(): GoogleDriveContextValue {
  const value = useContext(GoogleDriveContext);
  if (!value) throw new Error("useGoogleDrive must be used inside GoogleDriveProvider.");
  return value;
}
