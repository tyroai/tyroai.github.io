import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import './index.css'
import App from './App.tsx'
import { MsalProvider } from './lib/forecast/msalContext.jsx'
import { ErrorBoundary } from './components/ErrorBoundary'

// NOTE: <StrictMode> intentionally removed.
// React 19's StrictMode double-mounts components in dev, which races against
// MSAL's single-shot handleRedirectPromise() and leaves the auth state in a
// half-processed condition (first click goes to Microsoft but the redirect
// response is consumed twice — once by the first mount, once by the second
// mount with empty hash — and the account never lands in our state).
// The reference TYRO-WMSAgent app also runs without StrictMode for this reason.
//
// Kök hata sınırı MsalProvider'ın İÇİNDE: "Tekrar dene" yalnızca App'i yeniden
// kuruyor; sağlayıcı yeniden kurulsaydı tek seferlik handleRedirectPromise()
// yukarıdaki yarışa yeniden girerdi.
//
// MotionConfig reducedMotion="user": işletim sisteminde "hareketi azalt" açıksa
// framer-motion'ın konum/ölçek animasyonları atlanır (CSS kuralı JS'e ulaşmıyor).
createRoot(document.getElementById('root')!).render(
  <MotionConfig reducedMotion="user">
    <MsalProvider>
      <ErrorBoundary variant="root">
        <App />
      </ErrorBoundary>
    </MsalProvider>
  </MotionConfig>,
)
