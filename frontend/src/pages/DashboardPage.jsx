import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import { Users, BookOpen, ArrowLeftRight, Zap, Calendar, Bell, ArrowRight, RefreshCw } from 'lucide-react'
import { Avatar, Card, Badge, LoadingSpinner } from '../components/ui/index'
import toast from 'react-hot-toast'

function StatCard({ icon: Icon, label, value, color = 'purple' }) {
  const colors = { purple: 'bg-primary-50 text-primary-600', blue: 'bg-blue-50 text-blue-600', green: 'bg-green-50 text-green-600', yellow: 'bg-yellow-50 text-yellow-600' }
  return (
    <Card className="flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colors[color]}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="text-2xl font-bold text-navy-800">{value}</p>
        <p className="text-sm text-gray-500">{label}</p>
      </div>
    </Card>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [matches, setMatches] = useState([])
  const [sessions, setSessions] = useState([])
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/users/me/stats'),
      api.get('/matches'),
      api.get('/sessions'),
      api.get('/users/me/notifications'),
    ]).then(([s, m, sess, n]) => {
      setStats(s.data)
      setMatches(m.data.slice(0, 3))
      setSessions(sess.data.filter(s => s.status === 'accepted' || s.status === 'proposed').slice(0, 3))
      setNotifications(n.data.filter(n => !n.is_read).slice(0, 5))
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner text="Loading your dashboard..." />

  const compatColor = score => score >= 75 ? 'green' : score >= 50 ? 'yellow' : 'red'

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Hello, {user?.full_name?.split(' ')[0]} 👋</h1>
          <p className="text-gray-500 text-sm mt-1">Your Skills. Their Knowledge. Endless Possibilities.</p>
        </div>
        <div className="flex items-center gap-2 bg-primary-50 px-4 py-2 rounded-xl">
          <Zap className="w-4 h-4 text-primary-600" />
          <span className="text-sm font-semibold text-primary-700">{user?.time_credits || 0} credits</span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={BookOpen} label="Teaching Skills" value={stats?.teaching_skills ?? 0} color="purple" />
        <StatCard icon={BookOpen} label="Learning Skills" value={stats?.learning_skills ?? 0} color="blue" />
        <StatCard icon={Users} label="AI Matches" value={stats?.matches ?? 0} color="green" />
        <StatCard icon={Zap} label="Time Credits" value={stats?.time_credits ?? 0} color="yellow" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Matches */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-navy-800">Your AI Matches</h2>
            <Link to="/matches" className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {matches.length === 0 ? (
            <Card className="text-center py-8">
              <Users className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 text-sm mb-4">No matches yet. Add your skills to get started!</p>
              <Link to="/matches" className="btn-primary btn-sm">Find Matches</Link>
            </Card>
          ) : (
            <div className="space-y-3">
              {matches.map(m => (
                <Card key={m.id} className="card-hover">
                  <div className="flex items-start gap-4">
                    <Avatar src={m.matched_user?.profile_image} name={m.matched_user?.full_name} size="md" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold text-navy-800 text-sm">{m.matched_user?.full_name}</p>
                        <Badge variant={compatColor(m.compatibility_score)}>{m.compatibility_score}% match</Badge>
                      </div>
                      <p className="text-xs text-gray-500 mb-2 line-clamp-1">{m.explanation}</p>
                      <div className="flex flex-wrap gap-1">
                        {m.matched_user?.teaching_skills?.slice(0, 3).map(s => (
                          <span key={s} className="badge-purple text-xs">{s}</span>
                        ))}
                      </div>
                    </div>
                    <Link to="/exchange" className="btn-primary btn-sm flex-shrink-0">Connect</Link>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {/* Upcoming Sessions */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-navy-800">Upcoming Sessions</h2>
              <Link to="/sessions" className="text-sm text-primary-600 flex items-center gap-1">View <ArrowRight className="w-3 h-3" /></Link>
            </div>
            {sessions.length === 0 ? (
              <Card className="text-center py-6">
                <Calendar className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-xs text-gray-500">No upcoming sessions</p>
              </Card>
            ) : sessions.map(s => (
              <Card key={s.id} className="mb-2">
                <p className="font-medium text-sm text-navy-800">{s.title}</p>
                <p className="text-xs text-gray-500 mt-1">{new Date(s.scheduled_at).toLocaleDateString()}</p>
                <Badge variant={s.status === 'accepted' ? 'green' : 'yellow'} className="mt-2">{s.status}</Badge>
              </Card>
            ))}
          </div>

          {/* Notifications */}
          {notifications.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Bell className="w-4 h-4 text-primary-600" />
                <h2 className="font-semibold text-navy-800 text-sm">Notifications</h2>
              </div>
              <div className="space-y-2">
                {notifications.map(n => (
                  <div key={n.id} className="bg-primary-50 rounded-xl px-4 py-3">
                    <p className="text-xs font-semibold text-primary-700">{n.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{n.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div>
            <h2 className="font-semibold text-navy-800 text-sm mb-3">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Find Matches', to: '/matches', icon: Users },
                { label: 'Take Quiz', to: '/assessment', icon: BookOpen },
                { label: 'Create Roadmap', to: '/roadmap', icon: ArrowLeftRight },
                { label: 'AI Assistant', to: '/assistant', icon: Zap },
              ].map(({ label, to, icon: Icon }) => (
                <Link key={to} to={to} className="flex flex-col items-center gap-2 p-4 bg-gray-50 rounded-xl hover:bg-primary-50 hover:text-primary-700 transition-colors text-gray-600 text-xs font-medium text-center">
                  <Icon className="w-5 h-5" />
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
