import { ConfigProvider } from 'antd'
import { AppLayout } from './components/AppLayout/AppLayout'
import { colors } from './theme/colors'

function App() {
  return (
    <ConfigProvider
      theme={{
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

              itemFontSize: 20,
            },
          },
      }}
    >
      <AppLayout />
    </ConfigProvider>
  )
}

export default App