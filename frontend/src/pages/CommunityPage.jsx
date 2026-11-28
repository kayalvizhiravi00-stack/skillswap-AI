import { useState, useEffect, useCallback } from 'react';
import { Plus, Heart, MessageCircle, Search, Tag, ChevronDown, Flag, X } from 'lucide-react';
import { LoadingSpinner, EmptyState } from '../components/ui/index';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { formatRelative } from '../utils/dateUtils';
import toast from 'react-hot-toast';

const CATEGORIES = ['General', 'Tips & Tricks', 'Success Story', 'Question', 'Resource', 'Introduction'];

export default function CommunityPage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [activePost, setActivePost] = useState(null);
  const [form, setForm] = useState({ title: '', content: '', category: 'General', tags: '' });
  const [submitting, setSubmitting] = useState(false);
  const [comment, setComment] = useState('');
  const [commenting, setCommenting] = useState(false);

  const fetchPosts = useCallback(async () => {
    try {
      const params = {};
      if (search) params.search = search;
      if (category) params.category = category;
      const res = await api.get('/community/posts', { params });
      setPosts(res.data || []);
    } catch {
      toast.error('Failed to load posts');
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => { fetchPosts(); }, [fetchPosts]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = { ...form, tags: form.tags.split(',').map(t => t.trim()).filter(Boolean) };
      await api.post('/community/posts', payload);
      toast.success('Post created!');
      setShowCreate(false);
      setForm({ title: '', content: '', category: 'General', tags: '' });
      fetchPosts();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create post');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (postId) => {
    try {
      await api.post(`/community/posts/${postId}/like`);
      setPosts(prev => prev.map(p => {
        if (p.id !== postId) return p;
        const liked = p.liked_by_me;
        return { ...p, liked_by_me: !liked, likes_count: liked ? p.likes_count - 1 : p.likes_count + 1 };
      }));
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to like post');
    }
  };

  const handleComment = async (postId) => {
    if (!comment.trim()) return;
    setCommenting(true);
    try {
      const res = await api.post(`/community/posts/${postId}/comments`, { content: comment });
      setComment('');
      setActivePost(prev => prev ? { ...prev, comments: [...(prev.comments || []), res.data] } : prev);
      toast.success('Comment added!');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to add comment');
    } finally {
      setCommenting(false);
    }
  };

  const handleReport = async (postId) => {
    try {
      await api.post(`/community/posts/${postId}/report`);
      toast.success('Post reported. Thank you.');
    } catch {
      toast.error('Failed to report post');
    }
  };

  const openPost = async (post) => {
    try {
      const res = await api.get(`/community/posts/${post.id}`);
      setActivePost(res.data);
    } catch {
      setActivePost(post);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Community</h1>
          <p className="text-gray-500 mt-1">Share knowledge, tips and connect with learners</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 transition-colors">
          <Plus className="w-4 h-4" /> New Post
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
            placeholder="Search posts..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-300 bg-white"
          value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {posts.length === 0 ? (
        <EmptyState
          icon={MessageCircle}
          title="No posts yet"
          description="Be the first to share something with the community!"
          action={{ label: 'Create Post', onClick: () => setShowCreate(true) }}
        />
      ) : (
        <div className="space-y-4">
          {posts.map(post => (
            <div key={post.id} className="bg-white border border-lavender-200 rounded-2xl p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center font-bold text-primary-700 shrink-0">
                    {post.author?.full_name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-medium text-navy-800 text-sm">{post.author?.full_name}</span>
                      <span className="px-2 py-0.5 bg-primary-50 text-primary-700 rounded-full text-xs">{post.category}</span>
                      <span className="text-xs text-gray-400">{formatRelative(post.created_at)}</span>
                    </div>
                    <h3 className="font-semibold text-navy-800 hover:text-primary-600 cursor-pointer transition-colors" onClick={() => openPost(post)}>
                      {post.title}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1 line-clamp-2">{post.content}</p>
                    {post.tags?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {post.tags.map((tag, i) => (
                          <span key={i} className="flex items-center gap-1 px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs">
                            <Tag className="w-2.5 h-2.5" />{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <button onClick={() => handleReport(post.id)} className="text-gray-300 hover:text-red-400 transition-colors shrink-0">
                  <Flag className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-4 mt-4 pt-3 border-t border-lavender-100">
                <button onClick={() => handleLike(post.id)}
                  className={`flex items-center gap-1.5 text-sm transition-colors ${post.liked_by_me ? 'text-red-500' : 'text-gray-500 hover:text-red-400'}`}>
                  <Heart className={`w-4 h-4 ${post.liked_by_me ? 'fill-current' : ''}`} />
                  <span>{post.likes_count || 0}</span>
                </button>
                <button onClick={() => openPost(post)} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-primary-600 transition-colors">
                  <MessageCircle className="w-4 h-4" />
                  <span>{post.comments_count || 0} comments</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Post Detail Modal */}
      {activePost && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-lavender-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-primary-100 flex items-center justify-center font-bold text-primary-700 text-sm">
                  {activePost.author?.full_name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div>
                  <span className="font-medium text-navy-800 text-sm">{activePost.author?.full_name}</span>
                  <p className="text-xs text-gray-400">{formatRelative(activePost.created_at)}</p>
                </div>
              </div>
              <button onClick={() => setActivePost(null)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <span className="px-2 py-0.5 bg-primary-50 text-primary-700 rounded-full text-xs mb-2 inline-block">{activePost.category}</span>
              <h2 className="text-xl font-bold text-navy-800 mb-2">{activePost.title}</h2>
              <p className="text-gray-700 text-sm whitespace-pre-wrap mb-4">{activePost.content}</p>

              <div className="border-t border-lavender-100 pt-4">
                <h3 className="text-sm font-semibold text-navy-800 mb-3">Comments ({(activePost.comments || []).length})</h3>
                <div className="space-y-3 mb-4">
                  {(activePost.comments || []).map(c => (
                    <div key={c.id} className="flex gap-2">
                      <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-600 shrink-0">
                        {c.author?.full_name?.charAt(0)?.toUpperCase() || 'U'}
                      </div>
                      <div className="flex-1 bg-gray-50 rounded-xl p-3">
                        <span className="text-xs font-medium text-navy-800">{c.author?.full_name}</span>
                        <p className="text-sm text-gray-700 mt-0.5">{c.content}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                    placeholder="Add a comment..." value={comment} onChange={e => setComment(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleComment(activePost.id)} />
                  <button onClick={() => handleComment(activePost.id)} disabled={commenting || !comment.trim()}
                    className="px-4 py-2 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 disabled:opacity-60">
                    {commenting ? '...' : 'Post'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Post Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            <div className="p-6">
              <h3 className="text-lg font-bold text-navy-800 mb-4">Create Post</h3>
              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-navy-700 mb-1">Title *</label>
                  <input required placeholder="Post title..." className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                    value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-700 mb-1">Category</label>
                  <select className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                    value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-700 mb-1">Content *</label>
                  <textarea required rows={5} placeholder="Share your thoughts, tips, or questions..." className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300 resize-none"
                    value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-navy-700 mb-1">Tags (comma-separated)</label>
                  <input placeholder="python, beginner, tips" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                    value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowCreate(false)} className="flex-1 px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                  <button type="submit" disabled={submitting} className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 disabled:opacity-60 flex items-center justify-center gap-2">
                    {submitting ? <LoadingSpinner size="sm" /> : null} Publish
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
