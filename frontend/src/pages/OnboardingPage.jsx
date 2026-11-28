import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import { Zap, ChevronRight, ChevronLeft, Check } from 'lucide-react'
import toast from 'react-hot-toast'

const STEPS = ['Basic Info', 'Languages', 'Teaching Skills', 'Learning Skills', 'Availability']
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const LANGS = ['English', 'Spanish', 'French', 'German', 'Mandarin', 'Hindi', 'Arabic', 'Japanese', 'Portuguese', 'Korean']

export default function OnboardingPage() {
  const { user, refreshUser } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [skills, setSkills] = useState([])
  const [categories, setCategories] = useState([])
  const [skillSearch, setSkillSearch] = useState('')

  // Form state
  const [bio, setBio] = useState('')
  const [location, setLocation] = useState('')
  const [langs, setLangs] = useState([])
  const [teachSkills, setTeachSkills] = useState([])
  const [learnSkills, setLearnSkills] = useState([])
  const [avail, setAvail] = useState([])

  useEffect(() => {
    api.get('/skills').then(r => setSkills(r.data))
    api.get('/skills/categories').then(r => setCategories(r.data))
  }, [])

  const filteredSkills = skills.filter(s => s.name.toLowerCase().includes(skillSearch.toLowerCase())).slice(0, 20)

  const addTeach = (skill) => {
    if (!teachSkills.find(s => s.skill_id === skill.id)) {
      setTeachSkills([...teachSkills, { skill_id: skill.id, skill_name: skill.name, proficiency_level: 'intermediate', description: '' }])
    }
  }
  const addLearn = (skill) => {
    if (!learnSkills.find(s => s.skill_id === skill.id)) {
      setLearnSkills([...learnSkills, { skill_id: skill.id, skill_name: skill.name, current_level: 'beginner', goal_level: 'intermediate' }])
    }
  }
  const toggleDay = (d) => {
    const idx = avail.findIndex(a => a.day_of_week === d)
    if (idx >= 0) setAvail(avail.filter((_, i) => i !== idx))
    else setAvail([...avail, { day_of_week: d, start_time: '09:00', end_time: '17:00', timezone: 'UTC' }])
  }

  const handleFinish = async () => {
    setLoading(true)
    try {
      await api.put('/users/me', { bio, location })
      for (const l of langs) await api.post('/users/me/languages', { language: l, proficiency: 'conversational' }).catch(() => {})
      for (const s of teachSkills) await api.post('/users/me/teaching-skills', { skill_id: s.skill_id, proficiency_level: s.proficiency_level, description: s.description }).catch(() => {})
      for (const s of learnSkills) await api.post('/users/me/learning-skills', { skill_id: s.skill_id, current_level: s.current_level, goal_level: s.goal_level }).catch(() => {})
      if (avail.length > 0) await api.post('/users/me/availability', avail).catch(() => {})
      await refreshUser()
      toast.success('Profile complete! Finding your matches...')
      await api.post('/matches/refresh').catch(() => {})
      navigate('/dashboard')
    } catch (err) {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-white flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-navy-800">SkillSwap AI</span>
          </div>
          <h1 className="text-2xl font-bold text-navy-800">Set up your profile, {user?.full_name?.split(' ')[0]}</h1>
          <p className="text-gray-500 mt-1">Step {step + 1} of {STEPS.length}: {STEPS[step]}</p>
        </div>

        {/* Progress */}
        <div className="flex gap-2 mb-8">
          {STEPS.map((_, i) => (
            <div key={i} className={`flex-1 h-2 rounded-full transition-colors ${i <= step ? 'bg-primary-500' : 'bg-gray-200'}`} />
          ))}
        </div>

        <div className="card shadow-lg">
          {/* Step 0: Basic Info */}
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="font-semibold text-navy-800 mb-4">Tell us about yourself</h2>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
                <textarea value={bio} onChange={e => setBio(e.target.value)} rows={3} className="input-field resize-none" placeholder="I'm a software developer who loves teaching Python and wants to learn design..." />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Location (optional)</label>
                <input type="text" value={location} onChange={e => setLocation(e.target.value)} className="input-field" placeholder="London, UK" />
              </div>
            </div>
          )}

          {/* Step 1: Languages */}
          {step === 1 && (
            <div>
              <h2 className="font-semibold text-navy-800 mb-4">Languages you speak</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {LANGS.map(l => (
                  <button key={l} onClick={() => setLangs(langs.includes(l) ? langs.filter(x => x !== l) : [...langs, l])}
                    className={`flex items-center justify-between px-4 py-2.5 rounded-xl border text-sm font-medium transition-all ${langs.includes(l) ? 'bg-primary-100 border-primary-400 text-primary-700' : 'border-gray-200 text-gray-600 hover:border-primary-200'}`}>
                    {l} {langs.includes(l) && <Check className="w-4 h-4" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 2: Teaching Skills */}
          {step === 2 && (
            <div>
              <h2 className="font-semibold text-navy-800 mb-4">Skills you can teach</h2>
              <input type="text" value={skillSearch} onChange={e => setSkillSearch(e.target.value)} className="input-field mb-3" placeholder="Search skills..." />
              <div className="max-h-48 overflow-y-auto border border-gray-100 rounded-xl mb-4">
                {filteredSkills.map(s => (
                  <button key={s.id} onClick={() => addTeach(s)}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-primary-50 hover:text-primary-700 transition-colors border-b border-gray-50 last:border-0">
                    {s.name} <span className="text-gray-400 text-xs">({s.category_name})</span>
                  </button>
                ))}
              </div>
              {teachSkills.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">Your teaching skills:</p>
                  {teachSkills.map((s, i) => (
                    <div key={i} className="flex items-center gap-2 p-3 bg-primary-50 rounded-xl">
                      <span className="flex-1 text-sm font-medium text-primary-700">{s.skill_name}</span>
                      <select value={s.proficiency_level} onChange={e => setTeachSkills(teachSkills.map((x, j) => j === i ? { ...x, proficiency_level: e.target.value } : x))} className="text-xs border border-primary-200 rounded-lg px-2 py-1 bg-white">
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                      </select>
                      <button onClick={() => setTeachSkills(teachSkills.filter((_, j) => j !== i))} className="text-red-400 hover:text-red-600 text-xs">✕</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 3: Learning Skills */}
          {step === 3 && (
            <div>
              <h2 className="font-semibold text-navy-800 mb-4">Skills you want to learn</h2>
              <input type="text" value={skillSearch} onChange={e => setSkillSearch(e.target.value)} className="input-field mb-3" placeholder="Search skills..." />
              <div className="max-h-48 overflow-y-auto border border-gray-100 rounded-xl mb-4">
                {filteredSkills.map(s => (
                  <button key={s.id} onClick={() => addLearn(s)}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-blue-50 hover:text-blue-700 transition-colors border-b border-gray-50 last:border-0">
                    {s.name} <span className="text-gray-400 text-xs">({s.category_name})</span>
                  </button>
                ))}
              </div>
              {learnSkills.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">Skills to learn:</p>
                  {learnSkills.map((s, i) => (
                    <div key={i} className="flex items-center gap-2 p-3 bg-blue-50 rounded-xl">
                      <span className="flex-1 text-sm font-medium text-blue-700">{s.skill_name}</span>
                      <button onClick={() => setLearnSkills(learnSkills.filter((_, j) => j !== i))} className="text-red-400 text-xs">✕</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 4: Availability */}
          {step === 4 && (
            <div>
              <h2 className="font-semibold text-navy-800 mb-4">Weekly availability</h2>
              <p className="text-sm text-gray-500 mb-4">Select days when you're available for skill exchange sessions.</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
                {DAYS.map((d, i) => {
                  const sel = avail.find(a => a.day_of_week === i)
                  return (
                    <button key={d} onClick={() => toggleDay(i)}
                      className={`flex items-center justify-between px-4 py-2.5 rounded-xl border text-sm font-medium transition-all ${sel ? 'bg-primary-100 border-primary-400 text-primary-700' : 'border-gray-200 text-gray-600'}`}>
                      {d.slice(0, 3)} {sel && <Check className="w-4 h-4" />}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-100">
            <button onClick={() => setStep(step - 1)} disabled={step === 0} className="btn-ghost" >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
            {step < STEPS.length - 1 ? (
              <button onClick={() => setStep(step + 1)} className="btn-primary">
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button onClick={handleFinish} disabled={loading} className="btn-primary">
                {loading && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full spinner" />}
                Complete Setup
              </button>
            )}
          </div>
        </div>

        <button onClick={() => navigate('/dashboard')} className="mt-4 w-full text-center text-sm text-gray-400 hover:text-gray-600">
          Skip for now
        </button>
      </div>
    </div>
  )
}
