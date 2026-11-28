import { useState, useEffect, useCallback } from 'react';
import { Users, AlertTriangle, Clock, TrendingUp, Shield, Check, X, Eye, ChevronDown } from 'lucide-react';
import { LoadingSpinner } from '../components/ui/index';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { formatDate, formatRelative } from '../utils/dateUtils';
import toast from 'react-hot-toast';

export default function AdminPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [credits, setCredits] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && !user.is_admin) { navigate('/dashboard'); }
  }, [user, navigate]);

  const fetchData = useCallback(async (tab) => {
    setLoading(true);
    try {
      if (tab === 'overview') {
        const res = await api.get('/admin/stats');
        setStats(res.data);
      } else if (tab === 'users') {
        const res = await api.get('/admin/users');
        setUsers(res.data || []);
      } else if (tab === 'reports') {
        const res = await api.get('/admin/reports');
        setReports(res.data || []);
      } else if (tab === 'credits') {
        const res = await api.get('/admin/time-credits');
        setCredits(res.data || []);
      }
    } catch {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(activeTab); }, [activeTab, fetchData]);

  const handleToggleUser = async (userId, isActive) => {
    try {
      await api.put(`/admin/users/${userId}/${isActive ? 'deactivate' : 'activate'}`);
      toast.success(`User ${isActive ? 'deactivated' : 'activated'}`);
      fetchData('users');
    } catch {
      toast.error('Failed to update user status');
    }
  };

  const handleResolveReport = async (reportId) => {
    try {
      await api.put(`/admin/reports/${reportId}/resolve`);
      toast.success('Report resolved');
      fetchData('reports');
    } catch {
      toast.error('Failed to resolve report');
    }
  };

  const tabs = [
    { key: 'overview', label: 'Overview', icon: TrendingUp },
    { key: 'users', label: 'Users', icon: Users },
    { key: 'reports', label: 'Reports', icon: AlertTriangle },
    { key: 'credits', label: 'Time Credits', icon: Clock },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center">
          <Shield className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Admin Dashboard</h1>
          <p className="text-gray-500 text-sm">Manage the SkillSwap AI platform</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-xl w-fit mb-6">
        {tabs.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.key ? 'bg-white text-primary-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}>
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>
      ) : (
        <>
          {/* OVERVIEW */}
          {activeTab === 'overview' && stats && (
            <div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {[
                  { label: 'Total Users', value: stats.total_users, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
                  { label: 'Active Exchanges', value: stats.active_exchanges, icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50' },
                  { label: 'Sessions Completed', value: stats.total_sessions, icon: Clock, color: 'text-primary-600', bg: 'bg-primary-50' },
                  { label: 'Open Reports', value: stats.open_reports, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
                ].map(card => (
                  <div key={card.label} className="bg-white border border-lavender-200 rounded-2xl p-5">
                    <div className={`w-10 h-10 ${card.bg} rounded-xl flex items-center justify-center mb-3`}>
                      <card.icon className={`w-5 h-5 ${card.color}`} />
                    </div>
                    <p className="text-2xl font-bold text-navy-800">{card.value ?? '—'}</p>
                    <p className="text-xs text-gray-500 mt-1">{card.label}</p>
                  </div>
                ))}
              </div>

              {stats.recent_registrations && (
                <div className="bg-white border border-lavender-200 rounded-2xl p-5">
                  <h3 className="text-base font-semibold text-navy-800 mb-4">Recent Registrations</h3>
                  <div className="space-y-3">
                    {stats.recent_registrations.map(u => (
                      <div key={u.id} className="flex items-center justify-between py-2 border-b border-lavender-50 last:border-0">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center text-xs font-bold text-primary-700">
                            {u.full_name?.charAt(0)?.toUpperCase() || 'U'}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-navy-800">{u.full_name}</p>
                            <p className="text-xs text-gray-500">{u.email}</p>
                          </div>
                        </div>
                        <span className="text-xs text-gray-400">{formatRelative(u.created_at)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* USERS */}
          {activeTab === 'users' && (
            <div className="bg-white border border-lavender-200 rounded-2xl overflow-hidden">
              <div className="p-5 border-b border-lavender-100">
                <h3 className="text-base font-semibold text-navy-800">All Users ({users.length})</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-lavender-100">
                    <tr>
                      {['User', 'Email', 'Joined', 'Credits', 'Status', 'Actions'].map(h => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-lavender-50">
                    {users.map(u => (
                      <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 bg-primary-100 rounded-lg flex items-center justify-center text-xs font-bold text-primary-700 shrink-0">
                              {u.full_name?.charAt(0)?.toUpperCase() || 'U'}
                            </div>
                            <span className="text-sm font-medium text-navy-800">{u.full_name}</span>
                            {u.is_admin && <span className="px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded text-xs">Admin</span>}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">{u.email}</td>
                        <td className="px-4 py-3 text-xs text-gray-500">{formatDate(u.created_at)}</td>
                        <td className="px-4 py-3 text-sm text-navy-800 font-medium">{u.time_credits ?? 0}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${u.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {u.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {!u.is_admin && (
                            <button onClick={() => handleToggleUser(u.id, u.is_active)}
                              className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-colors ${
                                u.is_active ? 'bg-red-100 text-red-600 hover:bg-red-200' : 'bg-green-100 text-green-600 hover:bg-green-200'
                              }`}>
                              {u.is_active ? <><X className="w-3 h-3" /> Deactivate</> : <><Check className="w-3 h-3" /> Activate</>}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* REPORTS */}
          {activeTab === 'reports' && (
            <div className="space-y-4">
              {reports.length === 0 ? (
                <div className="bg-white border border-lavender-200 rounded-2xl p-10 text-center">
                  <AlertTriangle className="w-10 h-10 mx-auto mb-2 text-gray-200" />
                  <p className="text-gray-500">No open reports</p>
                </div>
              ) : (
                reports.map(r => (
                  <div key={r.id} className="bg-white border border-lavender-200 rounded-2xl p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${r.status === 'resolved' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {r.status}
                          </span>
                          <span className="text-xs text-gray-400">{formatRelative(r.created_at)}</span>
                        </div>
                        <p className="text-sm text-navy-800"><span className="font-medium">Reporter:</span> {r.reporter?.full_name}</p>
                        <p className="text-sm text-gray-600 mt-1">{r.reason || r.description}</p>
                      </div>
                      {r.status !== 'resolved' && (
                        <button onClick={() => handleResolveReport(r.id)}
                          className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700 transition-colors shrink-0">
                          <Check className="w-3 h-3" /> Resolve
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* CREDITS */}
          {activeTab === 'credits' && (
            <div className="bg-white border border-lavender-200 rounded-2xl overflow-hidden">
              <div className="p-5 border-b border-lavender-100">
                <h3 className="text-base font-semibold text-navy-800">Time Credit Ledger</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-lavender-100">
                    <tr>
                      {['User', 'Credits', 'Last Activity', 'Sessions'].map(h => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-lavender-50">
                    {credits.map(c => (
                      <tr key={c.user_id || c.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 bg-primary-100 rounded-lg flex items-center justify-center text-xs font-bold text-primary-700">
                              {c.full_name?.charAt(0)?.toUpperCase() || 'U'}
                            </div>
                            <span className="text-sm font-medium text-navy-800">{c.full_name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-primary-600 font-bold">{c.time_credits ?? 0}</span>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500">{formatDate(c.last_activity || c.updated_at)}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{c.total_sessions ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
