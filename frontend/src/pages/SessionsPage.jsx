import { useState, useEffect, useCallback } from 'react';
import { Plus, Calendar, Clock, Check, X, Video, User, ChevronDown } from 'lucide-react';
import { LoadingSpinner, EmptyState } from '../components/ui/index';
import api from '../services/api';
import { formatDateTime, formatRelative, isFuture } from '../utils/dateUtils';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-700',
  accepted: 'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-gray-100 text-gray-700',
};

export default function SessionsPage() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [showSchedule, setShowSchedule] = useState(false);
  const [partners, setPartners] = useState([]);
  const [skills, setSkills] = useState([]);
  const [form, setForm] = useState({ partner_id: '', skill_id: '', scheduled_at: '', duration_minutes: 60, meeting_link: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [sessRes, matchRes, skillRes] = await Promise.all([
        api.get('/sessions'),
        api.get('/exchange-requests/accepted'),
        api.get('/users/me/teaching-skills'),
      ]);
      setSessions(sessRes.data || []);
      const partnerList = (matchRes.data || []).map(r => r.sender || r.receiver).filter(Boolean);
      setPartners(partnerList);
      setSkills(skillRes.data || []);
    } catch {
      toast.error('Failed to load sessions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSchedule = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/sessions', form);
      toast.success('Session scheduled!');
      setShowSchedule(false);
      setForm({ partner_id: '', skill_id: '', scheduled_at: '', duration_minutes: 60, meeting_link: '', notes: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to schedule session');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAction = async (id, action) => {
    try {
      await api.put(`/sessions/${id}/${action}`);
      toast.success(`Session ${action}ed`);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || `Failed to ${action} session`);
    }
  };

  const filteredSessions = sessions.filter(s => {
    if (activeTab === 'upcoming') return ['pending', 'accepted'].includes(s.status) && isFuture(s.scheduled_at);
    if (activeTab === 'completed') return s.status === 'completed';
    return true;
  });

  const SessionCard = ({ session }) => (
    <div className="bg-white border border-lavender-200 rounded-2xl p-5 hover:shadow-md transition-shadow">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-primary-50 rounded-xl flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5 text-primary-600" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-navy-800">{session.skill?.name || 'Skill Session'}</h3>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[session.status] || 'bg-gray-100 text-gray-700'}`}>
                {session.status}
              </span>
            </div>
            <div className="flex items-center gap-4 mt-1 text-sm text-gray-500 flex-wrap">
              <span className="flex items-center gap-1">
                <User className="w-3 h-3" />
                {session.partner?.full_name || session.teacher?.full_name || session.learner?.full_name || 'Partner'}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {session.duration_minutes || 60} min
              </span>
            </div>
            <p className="text-sm font-medium text-primary-600 mt-1">{formatDateTime(session.scheduled_at)}</p>
            {session.notes && <p className="text-xs text-gray-400 mt-1 max-w-sm truncate">{session.notes}</p>}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {session.meeting_link && (
            <a href={session.meeting_link} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-medium hover:bg-blue-100 transition-colors">
              <Video className="w-3 h-3" /> Join
            </a>
          )}
          {session.status === 'pending' && (
            <>
              <button onClick={() => handleAction(session.id, 'accept')}
                className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700 transition-colors">
                <Check className="w-3 h-3" /> Accept
              </button>
              <button onClick={() => handleAction(session.id, 'cancel')}
                className="flex items-center gap-1 px-3 py-1.5 bg-red-100 text-red-600 rounded-lg text-xs font-medium hover:bg-red-200 transition-colors">
                <X className="w-3 h-3" /> Cancel
              </button>
            </>
          )}
          {session.status === 'accepted' && (
            <button onClick={() => handleAction(session.id, 'complete')}
              className="flex items-center gap-1 px-3 py-1.5 bg-primary-600 text-white rounded-lg text-xs font-medium hover:bg-primary-700 transition-colors">
              <Check className="w-3 h-3" /> Mark Complete
            </button>
          )}
        </div>
      </div>
    </div>
  );

  if (loading) return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Sessions</h1>
          <p className="text-gray-500 mt-1">Schedule and manage your skill exchange sessions</p>
        </div>
        <button onClick={() => setShowSchedule(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 transition-colors">
          <Plus className="w-4 h-4" /> Schedule Session
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-xl w-fit mb-6">
        {['upcoming', 'completed', 'all'].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all ${
              activeTab === tab ? 'bg-white text-primary-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}>
            {tab}
          </button>
        ))}
      </div>

      {filteredSessions.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={`No ${activeTab} sessions`}
          description={activeTab === 'upcoming' ? 'Schedule a session with one of your exchange partners to start learning!' : 'No sessions found.'}
          action={activeTab === 'upcoming' ? { label: 'Schedule Session', onClick: () => setShowSchedule(true) } : undefined}
        />
      ) : (
        <div className="space-y-4">
          {filteredSessions.map(s => <SessionCard key={s.id} session={s} />)}
        </div>
      )}

      {/* Schedule Modal */}
      {showSchedule && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h3 className="text-lg font-bold text-navy-800 mb-4">Schedule a Session</h3>
              <form onSubmit={handleSchedule} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-navy-700 mb-1">Partner *</label>
                  <select required className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                    value={form.partner_id} onChange={e => setForm(f => ({ ...f, partner_id: e.target.value }))}>
                    <option value="">Select a partner</option>
                    {partners.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-700 mb-1">Skill *</label>
                  <select required className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                    value={form.skill_id} onChange={e => setForm(f => ({ ...f, skill_id: e.target.value }))}>
                    <option value="">Select a skill</option>
                    {skills.map(s => <option key={s.id} value={s.skill_id || s.id}>{s.skill?.name || s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-700 mb-1">Date & Time *</label>
                  <input required type="datetime-local" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                    value={form.scheduled_at} onChange={e => setForm(f => ({ ...f, scheduled_at: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-700 mb-1">Duration (minutes)</label>
                  <select className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                    value={form.duration_minutes} onChange={e => setForm(f => ({ ...f, duration_minutes: Number(e.target.value) }))}>
                    {[30, 45, 60, 90, 120].map(d => <option key={d} value={d}>{d} minutes</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-700 mb-1">Meeting Link</label>
                  <input type="url" placeholder="https://meet.google.com/..." className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                    value={form.meeting_link} onChange={e => setForm(f => ({ ...f, meeting_link: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-700 mb-1">Notes</label>
                  <textarea rows={2} placeholder="What you plan to cover..." className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300 resize-none"
                    value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowSchedule(false)} className="flex-1 px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                  <button type="submit" disabled={submitting} className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 disabled:opacity-60 flex items-center justify-center gap-2">
                    {submitting ? <LoadingSpinner size="sm" /> : null} Schedule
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
