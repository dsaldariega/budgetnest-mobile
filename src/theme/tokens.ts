export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
  page: 20,
  screenTop: 18,
  screenBottom: 32,
  section: 16,
  card: 16,
  cardGap: 12,
  control: 12,
  form: { padding: 20, fieldTop: 16, labelGap: 8, actionTop: 24 },
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  card: 16,
  xl: 20,
  pill: 999,
} as const;

export const typography = {
  screenTitle: 27,
  sectionTitle: 17,
  body: 15,
  bodySmall: 13,
  caption: 12,
  label: 13,
} as const;

export const lineHeight = {
  chip: 20,
  body: 20,
  relaxed: 22,
  screenTitle: 34,
} as const;

export const controlSize = {
  minHeight: 48,
  buttonHeight: 50,
  iconButton: 44,
  chipHeight: 44,
  searchHeight: 48,
} as const;

export const motion = {
  press: 120,
  state: 180,
  overlay: 240,
} as const;
