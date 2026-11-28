import { useState, useEffect, useCallback } from 'react';
import { Check, X, Clock, ArrowRight, ArrowLeft, MessageCircle, Users } from 'lucide-react';
import { LoadingSpinner, EmptyState, Badge } from '../components/ui/index';
import api from '../services/api';
import { formatRelative, formatDate } from '../utils/dateUtils';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-700',
  accepted: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  cancelled: 'bg-gray-100 text-gray-700',
};

export default function ExchangePage() {
  const [activeTab, setActiveTab] = useState('received');
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [accepted, setAccepted] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchData = useCallback(async () => {
    try {
      const [recvRes, sentRes, accRes] = await Promise.all([
        api.get('/exchange-requests'),
        api.get('/exchange-requests/sent'),
        api.get('/exchange-requests/accepted'),
      ]);
      setReceived(recvRes.data || []);
      setSent(sentRes.data || []);
      setAccepted(accRes.data || []);
    } catch {
      toast.error('Failed to load exchange requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAction = async (id, action) => {
    try {
      await api.put(`/exchange-requests/${id}/${action}`);
      toast.success(`Request ${action}ed`);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || `Failed to ${action} request`);
    }
  };

  const RequestCard = ({ req, type }) => {
    const other = type === 'received' ? req.sender : req.receiver;
    return (
      <div className="bg-white border border-lavender-200 rounded-2xl p-5 hover:shadow-md transition-shadow">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center text-xl font-bold text-primary-700">
              {other?.full_name?.charAt(0)?.toUpperCase() || '?'}
            </div>
            <div>
              <h3 className="font-semibold text-navy-800">{other?.full_name || 'Unknown User'}</h3>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                {type === 'received' ? (
                  <>
                    <span className="text-xs text-gray-500">Wants to learn</span>
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">{req.skill_requested?.name || req.skill_requested_name}</span>
                    <span className="text-xs text-gray-500">· Offers</span>
                    <span className="px-2 py-0.5 bg-green-50 text-green-700 rounded-full text-xs font-medium">{req.skill_offered?.name || req.skill_offered_name}</span>
                  </>
                ) : (
                  <>
                    <span className="text-xs text-gray-500">You requested</span>
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">{req.skill_requested?.name || req.skill_requested_name}</span>
                    <span className="text-xs text-gray-500">· In exchange for</span>
                    <span className="px-2 py-0.5 bg-green-50 text-green-700 rounded-full text-xs font-medium">{req.skill_offered?.name || req.skill_offered_name}</span>
                  </>
                )}
              </div>
              {req.message && (
                <p className="text-xs text-gray-500 mt-1 max-w-sm truncate">"{req.message}"</p>
              )}
              <p className="text-xs text-gray-400 mt-1">{formatRelative(req.created_at)}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[req.status] || 'bg-gray-100 text-gray-700'}`}>
              {req.status}
            </span>
            {type === 'received' && req.status === 'pending' && (
              <div className="flex gap-2">
                <button onClick={() => handleAction(req.id, 'accept')}
                  className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700 transition-colors">
                  <Check className="w-3 h-3" /> Accept
                </button>
                <button onClick={() => handleAction(req.id, 'reject')}
                  className="flex items-center gap-1 px-3 py-1.5 bg-red-100 text-red-600 rounded-lg text-xs font-medium hover:bg-red-200 transition-colors">
                  <X className="w-3 h-3" /> Decline
                </button>
              </div>
            )}
            {type === 'sent' && req.status === 'pending' && (
              <button onClick={() => handleAction(req.id, 'cancel')}
                className="flex items-center gap-1 px-3 py-1.5 bg-gray-100 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-200 transition-colors">
                <X className="w-3 h-3" /> Cancel
              </button>
            )}
            {req.status === 'accepted' && (
              <button onClick={() => navigate('/chat')}
                className="flex items-center gap-1 px-3 py-1.5 bg-primary-600 text-white rounded-lg text-xs font-medium hover:bg-primary-700 transition-colors">
                <MessageCircle className="w-3 h-3" /> Chat
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (loading) return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>;

  const tabs = [
    { key: 'received', label: 'Received', icon: ArrowLeft, data: received },
    { key: 'sent', label: 'Sent', icon: ArrowRight, data: sent },
    { key: 'accepted', label: 'Active Exchanges', icon: Users, data: accepted },
  ];

  const currentData = tabs.find(t => t.key === activeTab)?.data || [];

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-navy-800">Skill Exchanges</h1>
        <p className="text-gray-500 mt-1">Manage your skill exchange requests and active partnerships</p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-xl w-fit mb-6">
        {tabs.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.key ? 'bg-white text-primary-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}>
            <tab.icon className="w-4 h-4" />
            {tab.label}
            {tab.data.length > 0 && (
              <span className={`px-1.5 py-0.5 rounded-full text-xs ${
                activeTab === tab.key ? 'bg-primary-100 text-primary-700' : 'bg-gray-200 text-gray-600'
              }`}>{tab.data.length}</span>
            )}
          </button>
        ))}
      </div>

      {currentData.length === 0 ? (
        <EmptyState
          icon={Users}
          title={`No ${activeTab} requests`}
          description={activeTab === 'received'
            ? 'When someone wants to exchange skills with you, their request will appear here.'
            : activeTab === 'sent'
            ? 'Find matches and send exchange requests to start learning!'
            : 'Accept exchange requests to start active skill swaps.'}
          action={activeTab !== 'received' ? { label: 'Find Matches', onClick: () => navigate('/matches') } : undefined}
        />
      ) : (
        <div className="space-y-4">
          {currentData.map(req => (
            <RequestCard key={req.id} req={req} type={activeTab === 'accepted' ? 'accepted' : activeTab} />
          ))}
        </div>
      )}
    </div>
  );
}
