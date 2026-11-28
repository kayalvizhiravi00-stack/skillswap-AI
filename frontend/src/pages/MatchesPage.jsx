import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { Avatar, Card, Badge, LoadingSpinner, EmptyState, Button } from '../components/ui/index'
import { Users, RefreshCw, ExternalLink, Send } from 'lucide-react'
import toast from 'react-hot-toast'

function CompatBar({ score }) {
  const color = score >= 75 ? 'bg-green-500' : score >= 50 ? 'bg-yellow-500' : 'bg-red-400'
  return (
    <div className="mt-2">
      <div className="flex justify-between text-xs text-gray-500 mb-1">
        <span>AI Compatibility</span><span className="font-semibold">{score}%</span>
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${score}%` }} />
      </div>
    </div>
  )
}

export default function MatchesPage() {
  const navigate = useNavigate()
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [filter, setFilter] = useState('all')

  const load = () => {
    setLoading(true)
    api.get('/matches').then(r => setMatches(r.data)).catch(() => toast.error('Failed to load matches')).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const refresh = async () => {
    setRefreshing(true)
    try {
      const r = await api.post('/matches/refresh')
      toast.success(r.data.message)
      load()
    } catch { toast.error('Matching engine error') } finally { setRefreshing(false) }
  }

  const sendRequest = async (match) => {
    try {
      await api.post('/exchange-requests', { receiver_id: match.matched_user.id, message: `Hi! I'd love to exchange skills with you.` })
      toast.success('Exchange request sent!')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to send request')
    }
  }

  const filtered = filter === 'all' ? matches : matches.filter(m => {
    if (filter === 'high') return m.compatibility_score >= 75
    if (filter === 'medium') return m.compatibility_score >= 50 && m.compatibility_score < 75
    return m.compatibility_score < 50
  })

  const compatVariant = score => score >= 75 ? 'green' : score >= 50 ? 'yellow' : 'red'

  if (loading) return <LoadingSpinner text="Running AI matching engine..." />

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">AI Matches</h1>
          <p className="text-gray-500 text-sm mt-1">People who can teach what you want and want what you can teach</p>
        </div>
        <Button variant="secondary" onClick={refresh} loading={refreshing}>
          <RefreshCw className="w-4 h-4" /> Refresh Matches
        </Button>
      </div>

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {['all', 'high', 'medium', 'low'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${filter === f ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            {f === 'all' ? `All (${matches.length})` : f === 'high' ? '75%+ Match' : f === 'medium' ? '50-74%' : 'Below 50%'}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matches found"
          description="Add more teaching and learning skills to your profile to get AI-powered matches."
          action={<Button onClick={() => navigate('/skills')}>Add Skills</Button>}
        />
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map(m => (
            <Card key={m.id} className="card-hover flex flex-col">
              <div className="flex items-start gap-3 mb-4">
                <Avatar src={m.matched_user?.profile_image} name={m.matched_user?.full_name} size="lg" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-navy-800">{m.matched_user?.full_name}</p>
                  <p className="text-xs text-gray-500">{m.matched_user?.location || 'Location not set'}</p>
                  <Badge variant={compatVariant(m.compatibility_score)} className="mt-1">{m.compatibility_score}% compatible</Badge>
                </div>
              </div>

              <CompatBar score={m.compatibility_score} />

              <div className="mt-4 space-y-2">
                {m.matched_user?.teaching_skills?.length > 0 && (
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Can teach:</p>
                    <div className="flex flex-wrap gap-1">
                      {m.matched_user.teaching_skills.slice(0, 4).map(s => <span key={s} className="badge-purple text-xs">{s}</span>)}
                    </div>
                  </div>
                )}
                {m.matched_user?.learning_skills?.length > 0 && (
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Wants to learn:</p>
                    <div className="flex flex-wrap gap-1">
                      {m.matched_user.learning_skills.slice(0, 4).map(s => <span key={s} className="badge-blue text-xs">{s}</span>)}
                    </div>
                  </div>
                )}
              </div>

              {m.explanation && (
                <div className="mt-3 bg-primary-50 rounded-xl p-3">
                  <p className="text-xs text-primary-700">{m.explanation}</p>
                </div>
              )}

              {/* Score breakdown */}
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[
                  ['Skill', m.skill_compatibility],
                  ['Proficiency', m.proficiency_score],
                  ['Availability', m.availability_score],
                ].map(([label, score]) => (
                  <div key={label} className="bg-gray-50 rounded-lg p-2">
                    <p className="text-xs font-semibold text-gray-700">{score?.toFixed(0)}%</p>
                    <p className="text-xs text-gray-400">{label}</p>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
                <Button variant="secondary" size="sm" className="flex-1 justify-center" onClick={() => navigate(`/profile/${m.matched_user?.id}`)}>
                  <ExternalLink className="w-3.5 h-3.5" /> View Profile
                </Button>
                <Button size="sm" className="flex-1 justify-center" onClick={() => sendRequest(m)}>
                  <Send className="w-3.5 h-3.5" /> Request
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
