import { ConfigProvider } from 'antd'
import { AppLayout } from './components/AppLayout/AppLayout'
import { antdTheme } from './theme/antdTheme'

function App() {
  return (
    <ConfigProvider theme={antdTheme}>
      <AppLayout />
    </ConfigProvider>
  )
}

export default App