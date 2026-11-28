import { useState, useEffect, useCallback, useRef } from 'react';
import { User, Mail, MapPin, Clock, Edit3, Check, X, Camera, Award, BookOpen, GraduationCap, Link } from 'lucide-react';
import { Card, Button, Badge, LoadingSpinner, Avatar } from '../components/ui/index';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { proficiencyColor, levelLabel } from '../utils/skillUtils';
import { formatDate } from '../utils/dateUtils';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [teachingSkills, setTeachingSkills] = useState([]);
  const [learningSkills, setLearningSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({});
  const fileInputRef = useRef();

  const fetchData = useCallback(async () => {
    try {
      const [profileRes, teachRes, learnRes] = await Promise.all([
        api.get('/users/me'),
        api.get('/users/me/teaching-skills'),
        api.get('/users/me/learning-skills'),
      ]);
      setProfile(profileRes.data);
      setForm({
        full_name: profileRes.data.full_name || '',
        bio: profileRes.data.bio || '',
        location: profileRes.data.location || '',
        website: profileRes.data.website || '',
        availability: profileRes.data.availability || '',
      });
      setTeachingSkills(teachRes.data || []);
      setLearningSkills(learnRes.data || []);
    } catch {
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put('/users/me', form);
      await fetchData();
      if (refreshUser) await refreshUser();
      setEditing(false);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      await api.post('/users/me/avatar', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      await fetchData();
      if (refreshUser) await refreshUser();
      toast.success('Avatar updated!');
    } catch {
      toast.error('Failed to upload avatar');
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>;
  if (!profile) return null;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-navy-800">My Profile</h1>
        <p className="text-gray-500 mt-1">Manage your personal information and preferences</p>
      </div>

      {/* Profile Header Card */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-2xl p-6 mb-6 text-white">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className="relative">
            <div className="w-24 h-24 rounded-2xl bg-white/20 flex items-center justify-center overflow-hidden">
              {profile.avatar_url ? (
                <img src={profile.avatar_url} alt={profile.full_name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-4xl font-bold text-white">
                  {profile.full_name?.charAt(0)?.toUpperCase() || 'U'}
                </span>
              )}
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-2 -right-2 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-lg text-primary-600 hover:bg-primary-50 transition-colors"
            >
              <Camera className="w-4 h-4" />
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
          </div>

          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-2xl font-bold">{profile.full_name}</h2>
            <p className="text-primary-200 mt-1">{profile.email}</p>
            {profile.bio && <p className="text-primary-100 mt-2 text-sm max-w-lg">{profile.bio}</p>}
            <div className="flex flex-wrap gap-4 mt-3 justify-center sm:justify-start text-sm text-primary-200">
              {profile.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{profile.location}</span>}
              <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{profile.time_credits || 0} credits</span>
              <span className="flex items-center gap-1"><Award className="w-3 h-3" />Member since {formatDate(profile.created_at)}</span>
            </div>
          </div>

          <button
            onClick={() => setEditing(!editing)}
            className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-xl text-sm font-medium transition-colors"
          >
            <Edit3 className="w-4 h-4" />
            Edit Profile
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Edit Form / Info */}
        <div className="lg:col-span-2 space-y-6">
          {editing ? (
            <div className="bg-white rounded-2xl border border-lavender-200 p-6">
              <h3 className="text-lg font-semibold text-navy-800 mb-4">Edit Information</h3>
              <div className="space-y-4">
                {[
                  { key: 'full_name', label: 'Full Name', placeholder: 'Your full name' },
                  { key: 'bio', label: 'Bio', placeholder: 'Tell others about yourself...', multiline: true },
                  { key: 'location', label: 'Location', placeholder: 'City, Country' },
                  { key: 'website', label: 'Website', placeholder: 'https://yoursite.com' },
                  { key: 'availability', label: 'Availability', placeholder: 'e.g. Weekends, 2-3 hours/week' },
                ].map(field => (
                  <div key={field.key}>
                    <label className="block text-sm font-medium text-navy-700 mb-1">{field.label}</label>
                    {field.multiline ? (
                      <textarea
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300 resize-none"
                        placeholder={field.placeholder}
                        value={form[field.key]}
                        onChange={e => setForm(f => ({ ...f, [field.key]: e.target.value }))}
                      />
                    ) : (
                      <input
                        type="text"
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                        placeholder={field.placeholder}
                        value={form[field.key]}
                        onChange={e => setForm(f => ({ ...f, [field.key]: e.target.value }))}
                      />
                    )}
                  </div>
                ))}
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setEditing(false)} className="flex-1 px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-2">
                  <X className="w-4 h-4" /> Cancel
                </button>
                <button onClick={handleSave} disabled={saving} className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 disabled:opacity-60 flex items-center justify-center gap-2">
                  {saving ? <LoadingSpinner size="sm" /> : <Check className="w-4 h-4" />} Save Changes
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-lavender-200 p-6">
              <h3 className="text-lg font-semibold text-navy-800 mb-4">About Me</h3>
              <div className="space-y-3 text-sm">
                {profile.bio && <p className="text-gray-700">{profile.bio}</p>}
                {profile.location && (
                  <div className="flex items-center gap-2 text-gray-600">
                    <MapPin className="w-4 h-4 text-primary-500" />
                    <span>{profile.location}</span>
                  </div>
                )}
                {profile.website && (
                  <div className="flex items-center gap-2 text-gray-600">
                    <Link className="w-4 h-4 text-primary-500" />
                    <a href={profile.website} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">{profile.website}</a>
                  </div>
                )}
                {profile.availability && (
                  <div className="flex items-center gap-2 text-gray-600">
                    <Clock className="w-4 h-4 text-primary-500" />
                    <span>{profile.availability}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Teaching Skills */}
          <div className="bg-white rounded-2xl border border-lavender-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <BookOpen className="w-5 h-5 text-primary-600" />
              <h3 className="text-lg font-semibold text-navy-800">I Can Teach ({teachingSkills.length})</h3>
            </div>
            {teachingSkills.length === 0 ? (
              <p className="text-gray-500 text-sm">No teaching skills added yet. <a href="/skills" className="text-primary-600 hover:underline">Add skills →</a></p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {teachingSkills.map(s => (
                  <span key={s.id} className={`px-3 py-1 rounded-full text-sm font-medium ${proficiencyColor(s.proficiency_level)}`}>
                    {s.skill?.name} · {levelLabel(s.proficiency_level)}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Learning Skills */}
          <div className="bg-white rounded-2xl border border-lavender-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <GraduationCap className="w-5 h-5 text-blue-600" />
              <h3 className="text-lg font-semibold text-navy-800">I Want to Learn ({learningSkills.length})</h3>
            </div>
            {learningSkills.length === 0 ? (
              <p className="text-gray-500 text-sm">No learning goals added yet. <a href="/skills" className="text-primary-600 hover:underline">Add goals →</a></p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {learningSkills.map(s => (
                  <span key={s.id} className="px-3 py-1 rounded-full text-sm font-medium bg-blue-50 text-blue-700">
                    {s.skill?.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Stats sidebar */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-lavender-200 p-5">
            <h3 className="text-base font-semibold text-navy-800 mb-4">Stats</h3>
            <div className="space-y-3">
              {[
                { label: 'Time Credits', value: profile.time_credits || 0, icon: Clock, color: 'text-primary-600', bg: 'bg-primary-50' },
                { label: 'Rating', value: profile.rating ? `${profile.rating.toFixed(1)} ⭐` : 'No ratings yet', icon: Award, color: 'text-yellow-600', bg: 'bg-yellow-50' },
                { label: 'Skills Teaching', value: teachingSkills.length, icon: BookOpen, color: 'text-green-600', bg: 'bg-green-50' },
                { label: 'Skills Learning', value: learningSkills.length, icon: GraduationCap, color: 'text-blue-600', bg: 'bg-blue-50' },
              ].map(stat => (
                <div key={stat.label} className="flex items-center gap-3">
                  <div className={`w-9 h-9 ${stat.bg} rounded-lg flex items-center justify-center`}>
                    <stat.icon className={`w-4 h-4 ${stat.color}`} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">{stat.label}</p>
                    <p className="text-sm font-semibold text-navy-800">{stat.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-lavender-200 p-5">
            <h3 className="text-base font-semibold text-navy-800 mb-3">Account</h3>
            <div className="space-y-2 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-gray-400" />
                <span>{profile.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-gray-400" />
                <span>Joined {formatDate(profile.created_at)}</span>
              </div>
              {profile.is_admin && (
                <span className="inline-flex px-2 py-0.5 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">Admin</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
