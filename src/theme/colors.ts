/** Shared BudgetNest sage-green and earthy-neutral semantic palette. */
export type ThemeColors = {
  primary: string;
  primaryLight: string;
  primaryDark: string;
  onPrimary: string;
  primaryText: string;
  primarySoft: string;
  secondary: string;
  background: string;
  surface: string;
  surfaceElevated: string;
  text: string;
  textMuted: string;
  border: string;
  disabled: string;
  income: string;
  expense: string;
  success: string;
  successSoft: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  overlay: string;
};

export const colors: Record<"light" | "dark", ThemeColors> = {
  light: {
    primary: "#355C4A",
    primaryLight: "#789B82",
    primaryDark: "#244536",
    onPrimary: "#FFFFFF",
    primaryText: "#355C4A",
    primarySoft: "#DCE8DC",
    secondary: "#789B82",
    background: "#F8F6EF",
    surface: "#FFFFFF",
    surfaceElevated: "#EDE5D8",
    text: "#26352D",
    textMuted: "#66756B",
    border: "#D6D8D2",
    disabled: "#89938B",
    income: "#355C4A",
    expense: "#C7795A",
    success: "#355C4A",
    successSoft: "#DCE8DC",
    dangerSoft: "#F3E3DC",
    warning: "#806022",
    warningSoft: "#F3E8C9",
    overlay: "rgba(18, 22, 28, 0.48)",
  },
  dark: {
    primary: "#A8C6AE",
    primaryLight: "#C6D9C9",
    primaryDark: "#789B82",
    onPrimary: "#15221B",
    primaryText: "#A8C6AE",
    primarySoft: "#31483A",
    secondary: "#B7C3BA",
    background: "#15221B",
    surface: "#202F27",
    surfaceElevated: "#293A31",
    text: "#F4F6F2",
    textMuted: "#B7C3BA",
    border: "#3B4A41",
    disabled: "#718078",
    income: "#A8C6AE",
    expense: "#DFA08E",
    success: "#A8C6AE",
    successSoft: "#31483A",
    dangerSoft: "#4A312B",
    warning: "#E2C47A",
    warningSoft: "#4B4028",
    overlay: "rgba(0, 0, 0, 0.68)",
  },
} as const;