const palette = {
  primary: '#1E5A9C',
  primaryDark: '#164675',

  secondary: '#F5A623',
  secondaryHover: '#E99A16',
  secondarySelected: '#D9910F',

  background: '#F5F7FA',
  surface: '#FFFFFF',

  text: '#243447',
  textSecondary: '#667085',

  border: '#E2E8F0',

  success: '#2E7D32',
  danger: '#D32F2F',
} as const

export const colors = {
  primary: palette.primary,
  primaryDark: palette.primaryDark,

  secondary: palette.secondary,

  sidebar: palette.secondary,
  sidebarHover: palette.secondaryHover,
  sidebarSelected: palette.secondarySelected,
  sidebarSubmenu: palette.secondaryHover,

  header: palette.primary,

  background: palette.background,
  surface: palette.surface,

  text: palette.text,
  textSecondary: palette.textSecondary,
  textOnPrimary: palette.surface,

  border: palette.border,

  success: palette.success,
  warning: palette.secondary,
  danger: palette.danger,
} as const