import { useState, useEffect, useCallback, useRef } from 'react';
import { Send, MessageCircle, Search, MoreVertical, Wifi, WifiOff } from 'lucide-react';
import { LoadingSpinner, EmptyState } from '../components/ui/index';
import { useAuth } from '../context/AuthContext';
import { useWebSocket, ReadyState } from '../hooks/useWebSocket';
import api from '../services/api';
import { formatRelative, formatTime } from '../utils/dateUtils';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function ChatPage() {
  const { user } = useAuth();
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  const token = localStorage.getItem('skillswap_token');
  const wsUrl = activeConv
    ? `ws://localhost:8000/api/ws/chat/${activeConv.id}?token=${token}`
    : null;

  const { sendMessage: wsSend, lastMessage, readyState } = useWebSocket(wsUrl, {
    onMessage: (data) => {
      if (data?.type === 'message') {
        setMessages(prev => [...prev, data.message]);
      }
    },
  });

  const fetchConversations = useCallback(async () => {
    try {
      const res = await api.get('/conversations');
      setConversations(res.data || []);
    } catch {
      toast.error('Failed to load conversations');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMessages = useCallback(async (convId) => {
    setMessagesLoading(true);
    try {
      const res = await api.get(`/conversations/${convId}/messages`);
      setMessages(res.data || []);
    } catch {
      toast.error('Failed to load messages');
    } finally {
      setMessagesLoading(false);
    }
  }, []);

  useEffect(() => { fetchConversations(); }, [fetchConversations]);

  useEffect(() => {
    if (conversationId) {
      const conv = conversations.find(c => String(c.id) === conversationId);
      if (conv) { setActiveConv(conv); fetchMessages(conv.id); }
    }
  }, [conversationId, conversations, fetchMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const selectConv = (conv) => {
    setActiveConv(conv);
    navigate(`/chat/${conv.id}`);
    fetchMessages(conv.id);
  };

  const handleSend = async () => {
    if (!input.trim() || !activeConv) return;
    const text = input.trim();
    setInput('');
    setSending(true);

    // Optimistic update
    const optimistic = { id: Date.now(), content: text, sender_id: user.id, sender: user, created_at: new Date().toISOString() };
    setMessages(prev => [...prev, optimistic]);

    const sent = wsSend({ type: 'message', content: text });
    if (!sent) {
      try {
        await api.post(`/conversations/${activeConv.id}/messages`, { content: text });
      } catch {
        toast.error('Failed to send message');
        setMessages(prev => prev.filter(m => m.id !== optimistic.id));
      }
    }
    setSending(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const getOtherUser = (conv) => {
    return conv.participants?.find(p => p.id !== user?.id) || {};
  };

  const isConnected = readyState === ReadyState.OPEN;

  if (loading) return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-white rounded-2xl border border-lavender-200 overflow-hidden m-6">
      {/* Conversation List */}
      <div className="w-80 border-r border-lavender-200 flex flex-col shrink-0">
        <div className="p-4 border-b border-lavender-100">
          <h2 className="text-lg font-bold text-navy-800 mb-3">Messages</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
              placeholder="Search conversations..." />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="p-6 text-center text-gray-500 text-sm">
              <MessageCircle className="w-10 h-10 mx-auto mb-2 text-gray-300" />
              <p>No conversations yet.</p>
              <p className="mt-1">Accept an exchange request to start chatting!</p>
            </div>
          ) : (
            conversations.map(conv => {
              const other = getOtherUser(conv);
              const isActive = activeConv?.id === conv.id;
              return (
                <button key={conv.id} onClick={() => selectConv(conv)}
                  className={`w-full flex items-center gap-3 p-4 hover:bg-primary-50 transition-colors text-left border-b border-lavender-50 ${isActive ? 'bg-primary-50 border-l-2 border-l-primary-500' : ''}`}>
                  <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center font-bold text-primary-700 shrink-0">
                    {other?.full_name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between items-baseline">
                      <span className="font-medium text-navy-800 text-sm truncate">{other?.full_name || 'Unknown'}</span>
                      <span className="text-xs text-gray-400 shrink-0 ml-1">{formatTime(conv.last_message_at)}</span>
                    </div>
                    <p className="text-xs text-gray-500 truncate mt-0.5">{conv.last_message || 'Start the conversation'}</p>
                  </div>
                  {conv.unread_count > 0 && (
                    <span className="w-5 h-5 bg-primary-600 rounded-full text-white text-xs flex items-center justify-center shrink-0">
                      {conv.unread_count}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Message Panel */}
      {activeConv ? (
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-lavender-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center font-bold text-primary-700">
                {getOtherUser(activeConv)?.full_name?.charAt(0)?.toUpperCase() || '?'}
              </div>
              <div>
                <h3 className="font-semibold text-navy-800">{getOtherUser(activeConv)?.full_name}</h3>
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  {isConnected ? <Wifi className="w-3 h-3 text-green-500" /> : <WifiOff className="w-3 h-3 text-gray-400" />}
                  {isConnected ? 'Live' : 'Connecting...'}
                </div>
              </div>
            </div>
            <button className="text-gray-400 hover:text-gray-600"><MoreVertical className="w-5 h-5" /></button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messagesLoading ? (
              <div className="flex items-center justify-center h-32"><LoadingSpinner /></div>
            ) : messages.length === 0 ? (
              <div className="flex items-center justify-center h-full text-center text-gray-500">
                <div>
                  <MessageCircle className="w-12 h-12 mx-auto mb-2 text-gray-200" />
                  <p className="text-sm">No messages yet. Say hello! 👋</p>
                </div>
              </div>
            ) : (
              messages.map((msg, i) => {
                const isMe = msg.sender_id === user?.id;
                return (
                  <div key={msg.id || i} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-xs lg:max-w-md px-4 py-2.5 rounded-2xl text-sm ${
                      isMe ? 'bg-primary-600 text-white rounded-br-sm' : 'bg-gray-100 text-navy-800 rounded-bl-sm'
                    }`}>
                      <p>{msg.content}</p>
                      <p className={`text-xs mt-1 ${isMe ? 'text-primary-200' : 'text-gray-400'}`}>
                        {formatTime(msg.created_at)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t border-lavender-200">
            <div className="flex items-end gap-3">
              <textarea
                rows={1}
                className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary-300 max-h-32"
                placeholder="Type a message..."
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || sending}
                className="w-11 h-11 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white rounded-2xl flex items-center justify-center transition-colors shrink-0"
              >
                {sending ? <LoadingSpinner size="sm" /> : <Send className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-center">
          <div>
            <MessageCircle className="w-16 h-16 mx-auto mb-4 text-gray-200" />
            <h3 className="text-lg font-semibold text-navy-800 mb-1">Select a conversation</h3>
            <p className="text-gray-500 text-sm">Choose a conversation from the list to start chatting</p>
          </div>
        </div>
      )}
    </div>
  );
}
