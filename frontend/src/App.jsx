import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'

import { AuthProvider, useAuth } from './context/AuthContext'
import ErrorBoundary  from './components/ErrorBoundary'

import AuthPage       from './pages/AuthPage'
import UploadPage     from './pages/UploadPage'
import ProcessingPage from './pages/ProcessingPage'
import ChatPage       from './pages/ChatPage'

function AnimatedRoutes() {
  const location = useLocation()
  const { loading, user } = useAuth()
  if (loading) return null

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname + (user ? "/account" : "/guest")}>

        <Route path="/auth" element={user ? <Navigate to="/" replace /> : <AuthPage />} />
        <Route path="/" element={<UploadPage />} />
        <Route path="/processing" element={<ProcessingPage />} />
        <Route path="/chat" element={<ChatPage />} />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </AnimatePresence>
  )
}

// ─── App Root ─────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <ErrorBoundary>
      {/* AuthProvider sabse upar — saare components ko user access milta hai */}
      <AuthProvider>
        <BrowserRouter>
          <AnimatedRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  )
}
