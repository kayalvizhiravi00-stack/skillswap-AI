import { useState, useRef, useCallback } from 'react';
import { Send, Bot, Trash2, AlertCircle, Zap } from 'lucide-react';
import { LoadingSpinner } from '../components/ui/index';
import api from '../services/api';
import { formatTime } from '../utils/dateUtils';
import toast from 'react-hot-toast';

const SUGGESTIONS = [
  'How do I become a better Python developer?',
  'Suggest a 4-week plan to learn UI/UX design',
  'What are the best resources to learn Spanish?',
  'How can I improve my teaching skills?',
  'Create a study schedule for learning guitar',
];

export default function AssistantPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [geminiConfigured, setGeminiConfigured] = useState(true);
  const messagesEndRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  }, []);

  const sendMessage = useCallback(async (text) => {
    const userText = text || input.trim();
    if (!userText) return;
    setInput('');

    const userMsg = { role: 'user', content: userText, time: new Date().toISOString() };
    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setLoading(true);
    scrollToBottom();

    try {
      const res = await api.post('/ai/chat', {
        message: userText,
        messages: messages.map(m => ({ role: m.role, content: m.content })),
      });

      if (res.data.configured === false) {
        setGeminiConfigured(false);
      }

      const assistantMsg = {
        role: 'assistant',
        content: res.data.response || res.data.message || 'I had trouble generating a response.',
        time: new Date().toISOString(),
        configured: res.data.configured,
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (err) {
      const errMsg = {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        time: new Date().toISOString(),
        isError: true,
      };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  }, [input, messages, scrollToBottom]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const clearConversation = () => {
    setMessages([]);
    setGeminiConfigured(true);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">AI Learning Assistant</h1>
          <p className="text-gray-500 mt-1">Get personalized learning advice and study plans</p>
        </div>
        {messages.length > 0 && (
          <button onClick={clearConversation} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-500 hover:text-red-500 border border-gray-200 rounded-xl hover:border-red-200 transition-colors">
            <Trash2 className="w-4 h-4" /> Clear
          </button>
        )}
      </div>

      {!geminiConfigured && (
        <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-amber-800 font-medium text-sm">Gemini AI not configured</p>
            <p className="text-amber-600 text-xs mt-1">The AI assistant is running in fallback mode. To enable full AI features, add your GEMINI_API_KEY to the backend <code>.env</code> file and restart the server.</p>
          </div>
        </div>
      )}

      <div className="bg-white border border-lavender-200 rounded-2xl flex flex-col" style={{ height: 'calc(100vh - 280px)', minHeight: '400px' }}>
        {/* Messages area */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center mb-4">
                <Bot className="w-8 h-8 text-primary-600" />
              </div>
              <h3 className="text-lg font-semibold text-navy-800 mb-1">SkillSwap AI Assistant</h3>
              <p className="text-gray-500 text-sm mb-6 max-w-xs">Ask me anything about learning, skill development, study plans, or resources.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
                {SUGGESTIONS.map((s, i) => (
                  <button key={i} onClick={() => sendMessage(s)}
                    className="text-left px-3 py-2.5 bg-primary-50 hover:bg-primary-100 border border-primary-100 hover:border-primary-300 rounded-xl text-sm text-primary-700 transition-all">
                    <Zap className="w-3 h-3 inline mr-1.5 text-primary-500" />
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} gap-3`}>
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 bg-primary-100 rounded-xl flex items-center justify-center shrink-0 mt-1">
                    <Bot className="w-4 h-4 text-primary-600" />
                  </div>
                )}
                <div className={`max-w-xs sm:max-w-md lg:max-w-2xl ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
                  <div className={`px-4 py-3 rounded-2xl text-sm ${
                    msg.role === 'user'
                      ? 'bg-primary-600 text-white rounded-br-sm'
                      : msg.isError
                      ? 'bg-red-50 text-red-700 border border-red-200 rounded-bl-sm'
                      : 'bg-gray-50 text-navy-800 border border-lavender-100 rounded-bl-sm'
                  }`}>
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  </div>
                  <span className="text-xs text-gray-400 mt-1 px-1">{formatTime(msg.time)}</span>
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-start gap-3">
              <div className="w-8 h-8 bg-primary-100 rounded-xl flex items-center justify-center shrink-0 mt-1">
                <Bot className="w-4 h-4 text-primary-600" />
              </div>
              <div className="bg-gray-50 border border-lavender-100 rounded-2xl rounded-bl-sm px-5 py-4">
                <div className="flex gap-1 items-center">
                  <span className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div className="p-4 border-t border-lavender-200">
          <div className="flex items-end gap-3">
            <textarea
              rows={1}
              className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary-300 max-h-32"
              placeholder="Ask me anything about learning..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading}
            />
            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              className="w-11 h-11 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white rounded-2xl flex items-center justify-center transition-colors shrink-0"
            >
              {loading ? <LoadingSpinner size="sm" /> : <Send className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-2 text-center">AI responses are for guidance only. Always verify important information.</p>
        </div>
      </div>
    </div>
  );
}
