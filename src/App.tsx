import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Entregas = lazy(() => import('./pages/Entregas'))
const Inventario = lazy(() => import('./pages/Inventario'))
const Trabajadores = lazy(() => import('./pages/Trabajadores'))
const Reportes = lazy(() => import('./pages/Reportes'))
const Ordenes = lazy(() => import('./pages/Ordenes'))

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="w-10 h-10 border-3 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-gray-500">Cargando...</p>
      </div>
    </div>
  )
}

function ProtectedRoute({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const { user, usuario, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-10 h-10 border-3 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-500">Cargando...</p>
        </div>
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />

  if (roles && usuario && !roles.includes(usuario.rol)) {
    return <Navigate to="/" replace />
  }

  return <Layout>{children}</Layout>
}

function AppRoutes() {
  const { user } = useAuth()

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />

        <Route path="/" element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        } />

        <Route path="/entregas" element={
          <ProtectedRoute>
            <Entregas />
          </ProtectedRoute>
        } />

        <Route path="/entregas/nueva" element={
          <ProtectedRoute>
            <Entregas />
          </ProtectedRoute>
        } />

        <Route path="/inventario" element={
          <ProtectedRoute>
            <Inventario />
          </ProtectedRoute>
        } />

        <Route path="/trabajadores" element={
          <ProtectedRoute roles={['admin', 'supervisor']}>
            <Trabajadores />
          </ProtectedRoute>
        } />

        <Route path="/reportes" element={
          <ProtectedRoute roles={['admin', 'supervisor']}>
            <Reportes />
          </ProtectedRoute>
        } />

        <Route path="/ordenes" element={
          <ProtectedRoute roles={['admin', 'supervisor']}>
            <Ordenes />
          </ProtectedRoute>
        } />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
