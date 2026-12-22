import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { PaymentResultPage } from './components/PaymentResultPage'
import { AuthProvider } from './context/AuthContext'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      {window.location.pathname === '/payment/result' ? <PaymentResultPage /> : <App />}
    </AuthProvider>
  </StrictMode>,
)
