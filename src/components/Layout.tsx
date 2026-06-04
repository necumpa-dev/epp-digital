import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Package, Users, ClipboardList,
  FileText, ShoppingCart, LogOut, Menu, X, HardHat, Bell,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'supervisor', 'almacenero'] },
  { to: '/entregas', label: 'Entregas', icon: ClipboardList, roles: ['admin', 'supervisor', 'almacenero'] },
  { to: '/inventario', label: 'Inventario', icon: Package, roles: ['admin', 'supervisor', 'almacenero'] },
  { to: '/trabajadores', label: 'Trabajadores', icon: Users, roles: ['admin', 'supervisor'] },
  { to: '/reportes', label: 'Reportes', icon: FileText, roles: ['admin', 'supervisor'] },
  { to: '/ordenes', label: 'Reposición', icon: ShoppingCart, roles: ['admin', 'supervisor'] },
]

export default function Layout({ children }: { children: React.ReactNode }) {
  const { usuario, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const items = navItems.filter((i) => i.roles.includes(usuario?.rol ?? ''))

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  const rolColor: Record<string, string> = {
    admin: 'bg-red-100 text-red-700',
    supervisor: 'bg-blue-100 text-blue-700',
    almacenero: 'bg-green-100 text-green-700',
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Overlay móvil */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 bg-gray-900 transform transition-transform duration-200 lg:relative lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-700">
            <div className="w-9 h-9 bg-orange-500 rounded-lg flex items-center justify-center">
              <HardHat size={20} className="text-white" />
            </div>
            <div>
              <p className="text-white font-bold text-sm leading-none">EPP Digital</p>
              <p className="text-gray-400 text-xs">Protección Personal</p>
            </div>
            <button
              className="ml-auto lg:hidden text-gray-400 hover:text-white"
              onClick={() => setSidebarOpen(false)}
            >
              <X size={20} />
            </button>
          </div>

          {/* Nav */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {items.map((item) => {
              const active = location.pathname === item.to ||
                (item.to !== '/' && location.pathname.startsWith(item.to))
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-orange-500 text-white'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800'
                  }`}
                >
                  <item.icon size={18} />
                  {item.label}
                </Link>
              )
            })}
          </nav>

          {/* User */}
          <div className="px-4 py-4 border-t border-gray-700">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                {usuario?.nombre?.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-white text-sm font-medium truncate">{usuario?.nombre}</p>
                <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${rolColor[usuario?.rol ?? ''] ?? ''}`}>
                  {usuario?.rol}
                </span>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-2 px-3 py-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg text-sm transition-colors"
            >
              <LogOut size={16} />
              Cerrar sesión
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3 sticky top-0 z-10">
          <button
            className="lg:hidden text-gray-500 hover:text-gray-700"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={22} />
          </button>
          <h1 className="text-gray-800 font-semibold text-lg flex-1">
            {items.find((i) => location.pathname === i.to || (i.to !== '/' && location.pathname.startsWith(i.to)))?.label ?? 'EPP Digital'}
          </h1>
          <button className="relative text-gray-500 hover:text-gray-700 p-1.5 rounded-lg hover:bg-gray-100">
            <Bell size={20} />
          </button>
        </header>

        {/* Content */}
        <main className="flex-1 p-4 md:p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
