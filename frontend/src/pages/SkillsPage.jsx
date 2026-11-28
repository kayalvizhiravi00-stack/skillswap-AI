import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Search, BookOpen, GraduationCap, Star } from 'lucide-react';
import { Card, Button, Badge, Input, Select, EmptyState, LoadingSpinner } from '../components/ui/index';
import api from '../services/api';
import { proficiencyColor, levelLabel, PROFICIENCY_LEVELS, SKILL_CATEGORIES } from '../utils/skillUtils';
import toast from 'react-hot-toast';

const LEVELS = Object.keys(PROFICIENCY_LEVELS);

export default function SkillsPage() {
  const [activeTab, setActiveTab] = useState('teaching');
  const [teachingSkills, setTeachingSkills] = useState([]);
  const [learningSkills, setLearningSkills] = useState([]);
  const [allSkills, setAllSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [form, setForm] = useState({ skill_id: '', custom_name: '', category: '', proficiency_level: 'beginner' });

  const fetchData = useCallback(async () => {
    try {
      const [teachRes, learnRes, skillsRes] = await Promise.all([
        api.get('/users/me/teaching-skills'),
        api.get('/users/me/learning-skills'),
        api.get('/skills'),
      ]);
      setTeachingSkills(teachRes.data || []);
      setLearningSkills(learnRes.data || []);
      setAllSkills(skillsRes.data || []);
    } catch (err) {
      toast.error('Failed to load skills');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAddSkill = async (e) => {
    e.preventDefault();
    try {
      let skillId = form.skill_id;
      if (!skillId && form.custom_name) {
        const res = await api.post('/skills', { name: form.custom_name, category: form.category || 'Other' });
        skillId = res.data.id;
      }
      if (!skillId) { toast.error('Select or enter a skill name'); return; }

      const endpoint = activeTab === 'teaching' ? '/users/me/teaching-skills' : '/users/me/learning-skills';
      await api.post(endpoint, { skill_id: skillId, proficiency_level: form.proficiency_level });
      toast.success('Skill added!');
      setShowAddModal(false);
      setForm({ skill_id: '', custom_name: '', category: '', proficiency_level: 'beginner' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to add skill');
    }
  };

  const handleRemove = async (id, type) => {
    try {
      const endpoint = type === 'teaching' ? `/users/me/teaching-skills/${id}` : `/users/me/learning-skills/${id}`;
      await api.delete(endpoint);
      toast.success('Skill removed');
      fetchData();
    } catch {
      toast.error('Failed to remove skill');
    }
  };

  const filteredSkills = allSkills.filter(s =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const SkillCard = ({ skill, type }) => (
    <div className="flex items-center justify-between p-4 bg-white border border-lavender-200 rounded-xl hover:shadow-sm transition-shadow">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
          <span className="text-lg">{type === 'teaching' ? '📚' : '🎯'}</span>
        </div>
        <div>
          <p className="font-semibold text-navy-800">{skill.skill?.name || skill.name}</p>
          <p className="text-xs text-gray-500">{skill.skill?.category || skill.category}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${proficiencyColor(skill.proficiency_level)}`}>
          {levelLabel(skill.proficiency_level)}
        </span>
        <button onClick={() => handleRemove(skill.id, type)} className="text-red-400 hover:text-red-600 transition-colors">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  if (loading) return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>;

  const currentSkills = activeTab === 'teaching' ? teachingSkills : learningSkills;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-navy-800">My Skills</h1>
        <p className="text-gray-500 mt-1">Manage the skills you teach and want to learn</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-xl w-fit mb-6">
        {[
          { key: 'teaching', label: 'Teaching', icon: BookOpen, count: teachingSkills.length },
          { key: 'learning', label: 'Learning', icon: GraduationCap, count: learningSkills.length },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.key ? 'bg-white text-primary-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
            <span className={`px-1.5 py-0.5 rounded-full text-xs ${
              activeTab === tab.key ? 'bg-primary-100 text-primary-700' : 'bg-gray-200 text-gray-600'
            }`}>{tab.count}</span>
          </button>
        ))}
      </div>

      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-navy-700">
          {activeTab === 'teaching' ? 'Skills I Can Teach' : 'Skills I Want to Learn'}
        </h2>
        <Button onClick={() => setShowAddModal(true)} size="sm" icon={Plus}>
          Add Skill
        </Button>
      </div>

      {currentSkills.length === 0 ? (
        <EmptyState
          icon={activeTab === 'teaching' ? BookOpen : GraduationCap}
          title={`No ${activeTab} skills yet`}
          description={`Add skills you ${activeTab === 'teaching' ? 'can teach others' : 'want to learn from others'}`}
          action={{ label: 'Add Skill', onClick: () => setShowAddModal(true) }}
        />
      ) : (
        <div className="space-y-3">
          {currentSkills.map(skill => (
            <SkillCard key={skill.id} skill={skill} type={activeTab} />
          ))}
        </div>
      )}

      {/* Add Skill Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="p-6">
              <h3 className="text-lg font-bold text-navy-800 mb-4">
                Add {activeTab === 'teaching' ? 'Teaching' : 'Learning'} Skill
              </h3>
              <form onSubmit={handleAddSkill} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-navy-700 mb-1">Search Existing Skills</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                      placeholder="Search skills..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                    />
                  </div>
                  {searchQuery && (
                    <div className="mt-1 border border-gray-200 rounded-lg max-h-40 overflow-y-auto">
                      {filteredSkills.slice(0, 10).map(s => (
                        <button
                          key={s.id}
                          type="button"
                          className="w-full text-left px-3 py-2 text-sm hover:bg-primary-50 transition-colors"
                          onClick={() => { setForm(f => ({ ...f, skill_id: s.id, custom_name: '' })); setSearchQuery(s.name); }}
                        >
                          <span className="font-medium">{s.name}</span>
                          <span className="text-gray-400 ml-2 text-xs">{s.category}</span>
                        </button>
                      ))}
                      {filteredSkills.length === 0 && (
                        <p className="px-3 py-2 text-sm text-gray-500">No matches — add as custom skill below</p>
                      )}
                    </div>
                  )}
                </div>

                {!form.skill_id && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-navy-700 mb-1">Or Enter Custom Skill Name</label>
                      <input
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                        placeholder="e.g. Adobe Illustrator"
                        value={form.custom_name}
                        onChange={e => setForm(f => ({ ...f, custom_name: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-navy-700 mb-1">Category</label>
                      <select
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                        value={form.category}
                        onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                      >
                        <option value="">Select category</option>
                        {SKILL_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-sm font-medium text-navy-700 mb-1">Proficiency Level</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                    value={form.proficiency_level}
                    onChange={e => setForm(f => ({ ...f, proficiency_level: e.target.value }))}
                  >
                    {LEVELS.map(l => <option key={l} value={l}>{levelLabel(l)}</option>)}
                  </select>
                </div>

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => { setShowAddModal(false); setSearchQuery(''); setForm({ skill_id: '', custom_name: '', category: '', proficiency_level: 'beginner' }); }}
                    className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
                    Cancel
                  </button>
                  <button type="submit" className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700">
                    Add Skill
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
