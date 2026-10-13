import { ConfigProvider } from 'antd'
import { antdTheme } from './theme/antdTheme'
import Login from './features/auth/login/Login'

function App() {
  return (
    <ConfigProvider theme={antdTheme}>
      <Login />
    </ConfigProvider>
  )
}

export default App
//<AppLayout />
