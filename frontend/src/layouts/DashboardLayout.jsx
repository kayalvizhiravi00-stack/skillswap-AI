import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  LayoutDashboard, Users, BookOpen, ArrowLeftRight, MessageCircle,
  Calendar, ClipboardList, Map, Globe, BarChart2, Bot, Shield,
  LogOut, Menu, X, Zap, Bell
} from 'lucide-react'
import { Avatar } from '../components/ui/index'

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/matches', icon: Users, label: 'AI Matches' },
  { to: '/skills', icon: BookOpen, label: 'My Skills' },
  { to: '/exchange', icon: ArrowLeftRight, label: 'Exchange' },
  { to: '/chat', icon: MessageCircle, label: 'Messages' },
  { to: '/sessions', icon: Calendar, label: 'Sessions' },
  { to: '/assessment', icon: ClipboardList, label: 'Assessment' },
  { to: '/roadmap', icon: Map, label: 'Roadmap' },
  { to: '/community', icon: Globe, label: 'Community' },
  { to: '/analytics', icon: BarChart2, label: 'Analytics' },
  { to: '/assistant', icon: Bot, label: 'AI Assistant' },
]

export default function DashboardLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-2 px-4 py-6 border-b border-gray-100">
        <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center">
          <Zap className="w-4 h-4 text-white" />
        </div>
        <span className="font-bold text-navy-800 text-lg">SkillSwap AI</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'active' : ''}`
            }
            onClick={() => setSidebarOpen(false)}
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
        {user?.is_admin && (
          <NavLink
            to="/admin"
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={() => setSidebarOpen(false)}
          >
            <Shield className="w-4 h-4 flex-shrink-0" />
            <span>Admin</span>
          </NavLink>
        )}
      </nav>

      {/* User section */}
      <div className="px-3 py-4 border-t border-gray-100">
        <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 cursor-pointer" onClick={() => { navigate('/profile'); setSidebarOpen(false) }}>
          <Avatar src={user?.profile_image} name={user?.full_name} size="sm" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-navy-800 truncate">{user?.full_name}</p>
            <p className="text-xs text-gray-500 truncate">{user?.time_credits} credits</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="mt-2 w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex h-screen bg-primary-50/30 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-gray-100 flex-shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-64 bg-white flex flex-col shadow-xl">
            <button className="absolute top-4 right-4 p-1 text-gray-500" onClick={() => setSidebarOpen(false)}>
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-100 px-4 lg:px-6 py-3 flex items-center gap-4 flex-shrink-0">
          <button className="lg:hidden p-2 text-gray-600 hover:text-primary-600 rounded-lg" onClick={() => setSidebarOpen(true)}>
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-3">
            <Link to="/chat" className="p-2 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-colors">
              <Bell className="w-5 h-5" />
            </Link>
            <Avatar src={user?.profile_image} name={user?.full_name} size="sm" className="cursor-pointer" onClick={() => navigate('/profile')} />
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
