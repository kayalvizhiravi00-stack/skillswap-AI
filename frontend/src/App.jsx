import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import DashboardLayout from './layouts/DashboardLayout'

// Pages
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import OnboardingPage from './pages/OnboardingPage'
import DashboardPage from './pages/DashboardPage'
import MatchesPage from './pages/MatchesPage'
import ProfilePage from './pages/ProfilePage'
import SkillsPage from './pages/SkillsPage'
import ExchangePage from './pages/ExchangePage'
import ChatPage from './pages/ChatPage'
import SessionsPage from './pages/SessionsPage'
import AssessmentPage from './pages/AssessmentPage'
import RoadmapPage from './pages/RoadmapPage'
import CommunityPage from './pages/CommunityPage'
import AnalyticsPage from './pages/AnalyticsPage'
import AssistantPage from './pages/AssistantPage'
import AdminPage from './pages/AdminPage'

function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full spinner" />
    </div>
  )
  if (!user) return <Navigate to="/login" replace />
  if (adminOnly && !user.is_admin) return <Navigate to="/dashboard" replace />
  return children
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (user) return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

        {/* Onboarding */}
        <Route path="/onboarding" element={<ProtectedRoute><OnboardingPage /></ProtectedRoute>} />

        {/* Protected with dashboard layout */}
        <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<DashboardPage />} />
        </Route>
        <Route path="/matches" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<MatchesPage />} />
        </Route>
        <Route path="/profile" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<ProfilePage />} />
        </Route>
        <Route path="/skills" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<SkillsPage />} />
        </Route>
        <Route path="/exchange" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<ExchangePage />} />
        </Route>
        <Route path="/chat" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<ChatPage />} />
          <Route path=":conversationId" element={<ChatPage />} />
        </Route>
        <Route path="/sessions" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<SessionsPage />} />
        </Route>
        <Route path="/assessment" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<AssessmentPage />} />
        </Route>
        <Route path="/roadmap" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<RoadmapPage />} />
        </Route>
        <Route path="/community" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<CommunityPage />} />
        </Route>
        <Route path="/analytics" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<AnalyticsPage />} />
        </Route>
        <Route path="/assistant" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<AssistantPage />} />
        </Route>
        <Route path="/admin" element={<ProtectedRoute adminOnly><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<AdminPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  )
}
