import { useState, useEffect, useCallback } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis } from 'recharts';
import { TrendingUp, Clock, Star, Target, ChevronRight, AlertCircle } from 'lucide-react';
import { LoadingSpinner } from '../components/ui/index';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAnalytics = useCallback(async () => {
    try {
      const res = await api.get('/ai/progress-analysis');
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load analytics. Complete some sessions first.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAnalytics(); }, [fetchAnalytics]);

  if (loading) return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>;

  if (error) return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-navy-800">Analytics</h1>
        <p className="text-gray-500 mt-1">Your learning progress and insights</p>
      </div>
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-6 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
        <div>
          <p className="text-blue-800 font-medium">Not enough data yet</p>
          <p className="text-blue-600 text-sm mt-1">{error}</p>
          <p className="text-blue-600 text-sm mt-2">Complete skill exchange sessions and assessments to unlock your analytics dashboard.</p>
        </div>
      </div>
    </div>
  );

  const summary = data?.summary || {};
  const weeklyActivity = data?.weekly_activity || [];
  const monthlyProgress = data?.monthly_progress || [];
  const skillBreakdown = data?.skill_breakdown || [];
  const recommendations = data?.recommendations || [];

  const statCards = [
    { label: 'Total Sessions', value: summary.total_sessions ?? '—', icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50', change: summary.sessions_this_month ? `+${summary.sessions_this_month} this month` : null },
    { label: 'Skills Learned', value: summary.skills_learned ?? '—', icon: Star, color: 'text-green-600', bg: 'bg-green-50', change: null },
    { label: 'Hours Exchanged', value: summary.hours_exchanged ?? '—', icon: TrendingUp, color: 'text-primary-600', bg: 'bg-primary-50', change: null },
    { label: 'Avg Assessment Score', value: summary.avg_assessment_score ? `${summary.avg_assessment_score}%` : '—', icon: Target, color: 'text-yellow-600', bg: 'bg-yellow-50', change: null },
  ];

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-navy-800">Analytics</h1>
        <p className="text-gray-500 mt-1">Your learning progress and insights</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map(card => (
          <div key={card.label} className="bg-white border border-lavender-200 rounded-2xl p-5">
            <div className={`w-10 h-10 ${card.bg} rounded-xl flex items-center justify-center mb-3`}>
              <card.icon className={`w-5 h-5 ${card.color}`} />
            </div>
            <p className="text-2xl font-bold text-navy-800">{card.value}</p>
            <p className="text-xs text-gray-500 mt-1">{card.label}</p>
            {card.change && <p className="text-xs text-green-600 font-medium mt-1">{card.change}</p>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Weekly Activity Bar Chart */}
        {weeklyActivity.length > 0 && (
          <div className="bg-white border border-lavender-200 rounded-2xl p-5">
            <h3 className="text-base font-semibold text-navy-800 mb-4">Weekly Activity</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={weeklyActivity} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#6b7280' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} />
                <Bar dataKey="sessions" fill="#7C3AED" radius={[4, 4, 0, 0]} name="Sessions" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Monthly Progress Line Chart */}
        {monthlyProgress.length > 0 && (
          <div className="bg-white border border-lavender-200 rounded-2xl p-5">
            <h3 className="text-base font-semibold text-navy-800 mb-4">Monthly Progress</h3>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={monthlyProgress} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} />
                <Line type="monotone" dataKey="score" stroke="#7C3AED" strokeWidth={2} dot={{ fill: '#7C3AED', r: 4 }} name="Avg Score %" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Skill Breakdown Radar */}
      {skillBreakdown.length > 0 && (
        <div className="bg-white border border-lavender-200 rounded-2xl p-5 mb-6">
          <h3 className="text-base font-semibold text-navy-800 mb-4">Skill Category Breakdown</h3>
          <div className="flex flex-col lg:flex-row items-center gap-6">
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={skillBreakdown}>
                <PolarGrid stroke="#e5e7eb" />
                <PolarAngleAxis dataKey="category" tick={{ fontSize: 11, fill: '#6b7280' }} />
                <Radar name="Score" dataKey="score" stroke="#7C3AED" fill="#7C3AED" fillOpacity={0.2} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e5e7eb' }} />
              </RadarChart>
            </ResponsiveContainer>
            <div className="space-y-2 min-w-48">
              {skillBreakdown.map(s => (
                <div key={s.category} className="flex items-center justify-between gap-4 text-sm">
                  <span className="text-gray-600">{s.category}</span>
                  <span className={`font-semibold ${s.score >= 70 ? 'text-green-600' : s.score >= 40 ? 'text-yellow-600' : 'text-red-500'}`}>{s.score}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div className="bg-white border border-lavender-200 rounded-2xl p-5">
          <h3 className="text-base font-semibold text-navy-800 mb-4">AI Recommendations</h3>
          <div className="space-y-3">
            {recommendations.map((rec, i) => (
              <div key={i} className="flex items-start gap-3 p-3 bg-primary-50 rounded-xl">
                <ChevronRight className="w-4 h-4 text-primary-500 shrink-0 mt-0.5" />
                <p className="text-sm text-navy-700">{rec}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
