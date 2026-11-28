import { useState, useEffect, useCallback } from 'react';
import { Map, Plus, Check, ChevronRight, Target, Clock, BookOpen, Trash2 } from 'lucide-react';
import { LoadingSpinner, EmptyState } from '../components/ui/index';
import api from '../services/api';
import { proficiencyColor, levelLabel } from '../utils/skillUtils';
import { formatDate } from '../utils/dateUtils';
import toast from 'react-hot-toast';

export default function RoadmapPage() {
  const [roadmaps, setRoadmaps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [activeRoadmap, setActiveRoadmap] = useState(null);
  const [form, setForm] = useState({ skill_name: '', current_level: 'beginner', target_level: 'intermediate', duration_weeks: 8, learning_goal: '' });

  const fetchRoadmaps = useCallback(async () => {
    try {
      const res = await api.get('/roadmaps');
      setRoadmaps(res.data || []);
      if (res.data?.length > 0 && !activeRoadmap) setActiveRoadmap(res.data[0]);
    } catch {
      toast.error('Failed to load roadmaps');
    } finally {
      setLoading(false);
    }
  }, [activeRoadmap]);

  useEffect(() => { fetchRoadmaps(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await api.post('/roadmaps', form);
      toast.success('Learning roadmap created!');
      setShowCreate(false);
      setForm({ skill_name: '', current_level: 'beginner', target_level: 'intermediate', duration_weeks: 8, learning_goal: '' });
      await fetchRoadmaps();
      setActiveRoadmap(res.data);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create roadmap');
    } finally {
      setCreating(false);
    }
  };

  const handleMilestoneToggle = async (roadmapId, milestoneId, completed) => {
    try {
      await api.put(`/roadmaps/${roadmapId}/milestones/${milestoneId}/${completed ? 'incomplete' : 'complete'}`);
      const updated = roadmaps.map(r => {
        if (r.id !== roadmapId) return r;
        return {
          ...r,
          milestones: r.milestones?.map(m => m.id === milestoneId ? { ...m, completed: !completed } : m)
        };
      });
      setRoadmaps(updated);
      setActiveRoadmap(updated.find(r => r.id === roadmapId) || null);
    } catch {
      toast.error('Failed to update milestone');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this roadmap?')) return;
    try {
      await api.delete(`/roadmaps/${id}`);
      toast.success('Roadmap deleted');
      const remaining = roadmaps.filter(r => r.id !== id);
      setRoadmaps(remaining);
      setActiveRoadmap(remaining[0] || null);
    } catch {
      toast.error('Failed to delete roadmap');
    }
  };

  const getProgress = (roadmap) => {
    const milestones = roadmap.milestones || [];
    if (milestones.length === 0) return 0;
    return Math.round((milestones.filter(m => m.completed).length / milestones.length) * 100);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Learning Roadmaps</h1>
          <p className="text-gray-500 mt-1">AI-generated step-by-step learning plans</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 transition-colors">
          <Plus className="w-4 h-4" /> New Roadmap
        </button>
      </div>

      {roadmaps.length === 0 ? (
        <EmptyState
          icon={Map}
          title="No roadmaps yet"
          description="Create an AI-powered learning roadmap to guide your skill development journey."
          action={{ label: 'Create Roadmap', onClick: () => setShowCreate(true) }}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Roadmap List */}
          <div className="space-y-3">
            {roadmaps.map(r => {
              const progress = getProgress(r);
              return (
                <button key={r.id} onClick={() => setActiveRoadmap(r)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all ${activeRoadmap?.id === r.id ? 'border-primary-400 bg-primary-50 shadow-sm' : 'border-lavender-200 bg-white hover:border-primary-200'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-navy-800 text-sm truncate">{r.skill_name || r.skill?.name}</h3>
                      <div className="flex items-center gap-1 mt-1 text-xs text-gray-500">
                        <Clock className="w-3 h-3" />
                        <span>{r.duration_weeks} weeks</span>
                      </div>
                    </div>
                    <span className={`text-xs font-bold ${progress === 100 ? 'text-green-600' : 'text-primary-600'}`}>{progress}%</span>
                  </div>
                  <div className="mt-2 w-full bg-gray-200 rounded-full h-1.5">
                    <div className={`h-1.5 rounded-full transition-all ${progress === 100 ? 'bg-green-500' : 'bg-primary-500'}`} style={{ width: `${progress}%` }} />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Roadmap Detail */}
          {activeRoadmap && (
            <div className="lg:col-span-2 bg-white border border-lavender-200 rounded-2xl p-6">
              <div className="flex items-start justify-between mb-5">
                <div>
                  <h2 className="text-xl font-bold text-navy-800">{activeRoadmap.skill_name || activeRoadmap.skill?.name}</h2>
                  <div className="flex items-center gap-3 mt-1 text-sm text-gray-500 flex-wrap">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${proficiencyColor(activeRoadmap.current_level)}`}>
                      From: {levelLabel(activeRoadmap.current_level)}
                    </span>
                    <ChevronRight className="w-3 h-3" />
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${proficiencyColor(activeRoadmap.target_level)}`}>
                      To: {levelLabel(activeRoadmap.target_level)}
                    </span>
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {activeRoadmap.duration_weeks} weeks</span>
                    <span className="flex items-center gap-1"><BookOpen className="w-3 h-3" /> {(activeRoadmap.milestones || []).filter(m => m.completed).length}/{(activeRoadmap.milestones || []).length} done</span>
                  </div>
                </div>
                <button onClick={() => handleDelete(activeRoadmap.id)} className="text-red-400 hover:text-red-600 p-1 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {activeRoadmap.learning_goal && (
                <div className="mb-5 p-3 bg-primary-50 rounded-xl border border-primary-100">
                  <div className="flex items-center gap-2 mb-1">
                    <Target className="w-4 h-4 text-primary-600" />
                    <span className="text-xs font-semibold text-primary-700">Goal</span>
                  </div>
                  <p className="text-sm text-primary-800">{activeRoadmap.learning_goal}</p>
                </div>
              )}

              <div className="relative">
                <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-lavender-200" />
                <div className="space-y-4">
                  {(activeRoadmap.milestones || []).map((m, idx) => (
                    <div key={m.id} className={`relative pl-10 ${idx === 0 ? '' : ''}`}>
                      <div className={`absolute left-2 top-1 w-5 h-5 rounded-full border-2 flex items-center justify-center cursor-pointer transition-all ${
                        m.completed ? 'bg-green-500 border-green-500' : 'bg-white border-primary-300 hover:border-primary-500'
                      }`} onClick={() => handleMilestoneToggle(activeRoadmap.id, m.id, m.completed)}>
                        {m.completed && <Check className="w-3 h-3 text-white" />}
                      </div>
                      <div className={`p-4 rounded-xl border transition-all ${m.completed ? 'bg-green-50 border-green-200' : 'bg-white border-lavender-200 hover:border-primary-200'}`}>
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-medium text-gray-400">Week {m.week_number || idx + 1}</span>
                              {m.completed && <span className="text-xs text-green-600 font-medium">✓ Completed</span>}
                            </div>
                            <h3 className={`font-semibold text-sm mt-0.5 ${m.completed ? 'text-green-700 line-through' : 'text-navy-800'}`}>{m.title}</h3>
                            {m.description && <p className="text-xs text-gray-500 mt-1">{m.description}</p>}
                            {m.resources && m.resources.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1">
                                {m.resources.map((r, i) => (
                                  <span key={i} className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded text-xs">{r}</span>
                                ))}
                              </div>
                            )}
                            {m.mini_project && (
                              <div className="mt-2 p-2 bg-purple-50 rounded-lg">
                                <span className="text-xs font-medium text-purple-700">🎯 Project: </span>
                                <span className="text-xs text-purple-600">{m.mini_project}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {getProgress(activeRoadmap) === 100 && (
                <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-2xl text-center">
                  <span className="text-3xl">🏆</span>
                  <h3 className="text-base font-bold text-green-700 mt-1">Roadmap Completed!</h3>
                  <p className="text-sm text-green-600 mt-1">You've completed all milestones. Time to level up!</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Create Roadmap Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="p-6">
              <h3 className="text-lg font-bold text-navy-800 mb-4">Create Learning Roadmap</h3>
              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-navy-700 mb-1">Skill Name *</label>
                  <input required placeholder="e.g. Python, Guitar, UI Design" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                    value={form.skill_name} onChange={e => setForm(f => ({ ...f, skill_name: e.target.value }))} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-navy-700 mb-1">Current Level</label>
                    <select className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                      value={form.current_level} onChange={e => setForm(f => ({ ...f, current_level: e.target.value }))}>
                      {['beginner', 'elementary', 'intermediate', 'advanced'].map(l => <option key={l} value={l}>{levelLabel(l)}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-navy-700 mb-1">Target Level</label>
                    <select className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                      value={form.target_level} onChange={e => setForm(f => ({ ...f, target_level: e.target.value }))}>
                      {['elementary', 'intermediate', 'advanced', 'expert'].map(l => <option key={l} value={l}>{levelLabel(l)}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-700 mb-1">Duration (weeks)</label>
                  <select className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                    value={form.duration_weeks} onChange={e => setForm(f => ({ ...f, duration_weeks: Number(e.target.value) }))}>
                    {[4, 6, 8, 10, 12, 16, 24].map(w => <option key={w} value={w}>{w} weeks</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-700 mb-1">Learning Goal</label>
                  <textarea rows={2} placeholder="What do you want to achieve with this skill?" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300 resize-none"
                    value={form.learning_goal} onChange={e => setForm(f => ({ ...f, learning_goal: e.target.value }))} />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowCreate(false)} className="flex-1 px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                  <button type="submit" disabled={creating} className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 disabled:opacity-60 flex items-center justify-center gap-2">
                    {creating ? <LoadingSpinner size="sm" /> : null} Generate Roadmap
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
