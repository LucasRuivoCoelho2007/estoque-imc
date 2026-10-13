import type { ThemeConfig } from 'antd'
import { colors } from './colors'

export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: colors.primary,
    colorText: colors.text,
    colorBgLayout: colors.background,
    colorBgContainer: colors.surface,
    colorBorder: colors.border,
    fontWeightStrong: 900,
  },
  components: {
    Menu: {
      itemColor: colors.textOnPrimary,
      itemHoverColor: colors.textOnPrimary,
      itemSelectedColor: colors.textOnPrimary,
      itemHoverBg: colors.sidebarHover,
      itemSelectedBg: colors.sidebarSelected,
      subMenuItemBg: colors.sidebarSubmenu,
      itemActiveBg: colors.sidebarSelected,
      activeBarWidth: 0,
      fontSize: 15,
      fontFamily: 'Verdana, Geneva, sans-serif',
    },
  },
}
