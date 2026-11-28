import { useState, useEffect, useCallback } from 'react';
import { Search, ChevronRight, Trophy, AlertCircle, CheckCircle, XCircle, Clock, RotateCcw } from 'lucide-react';
import { LoadingSpinner, EmptyState } from '../components/ui/index';
import api from '../services/api';
import { proficiencyColor, levelLabel } from '../utils/skillUtils';
import { formatDate } from '../utils/dateUtils';
import toast from 'react-hot-toast';

export default function AssessmentPage() {
  const [step, setStep] = useState('select'); // select | taking | results | history
  const [skills, setSkills] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [selectedLevel, setSelectedLevel] = useState('intermediate');
  const [assessment, setAssessment] = useState(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [results, setResults] = useState(null);
  const [starting, setStarting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [skillsRes, histRes] = await Promise.all([
        api.get('/skills'),
        api.get('/assessments'),
      ]);
      setSkills(skillsRes.data || []);
      setHistory(histRes.data || []);
    } catch {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleStart = async () => {
    if (!selectedSkill) { toast.error('Please select a skill'); return; }
    setStarting(true);
    try {
      const res = await api.post('/assessments/start', { skill_id: selectedSkill.id, level: selectedLevel });
      setAssessment(res.data);
      setCurrentQ(0);
      setAnswers({});
      setStep('taking');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to start assessment');
    } finally {
      setStarting(false);
    }
  };

  const handleAnswer = (questionId, optionIndex) => {
    setAnswers(prev => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleSubmit = async () => {
    if (!assessment) return;
    const unanswered = assessment.questions?.filter(q => answers[q.id] === undefined);
    if (unanswered?.length > 0) {
      toast.error(`Please answer all ${unanswered.length} remaining questions`);
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post(`/assessments/${assessment.id}/submit`, { answers });
      setResults(res.data);
      setStep('results');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to submit assessment');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredSkills = skills.filter(s => s.name.toLowerCase().includes(search.toLowerCase()));
  const questions = assessment?.questions || [];
  const question = questions[currentQ];

  if (loading) return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>;

  // ---- SELECT STEP ----
  if (step === 'select') return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-navy-800">Skill Assessment</h1>
        <p className="text-gray-500 mt-1">Test your knowledge and get certified skill levels</p>
      </div>

      <div className="bg-white border border-lavender-200 rounded-2xl p-6 mb-6">
        <h2 className="text-lg font-semibold text-navy-800 mb-4">Start New Assessment</h2>

        <div className="mb-4">
          <label className="block text-sm font-medium text-navy-700 mb-2">Search & Select Skill</label>
          <div className="relative mb-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
              placeholder="Search skills..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="border border-gray-200 rounded-xl max-h-48 overflow-y-auto">
            {filteredSkills.slice(0, 20).map(skill => (
              <button key={skill.id} onClick={() => { setSelectedSkill(skill); setSearch(skill.name); }}
                className={`w-full flex items-center justify-between px-4 py-2.5 text-sm hover:bg-primary-50 transition-colors border-b border-gray-100 last:border-0 ${selectedSkill?.id === skill.id ? 'bg-primary-50 text-primary-700 font-medium' : 'text-navy-800'}`}>
                <span>{skill.name}</span>
                <span className="text-xs text-gray-400">{skill.category}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-navy-700 mb-2">Difficulty Level</label>
          <div className="grid grid-cols-3 gap-2">
            {['beginner', 'intermediate', 'advanced'].map(lvl => (
              <button key={lvl} onClick={() => setSelectedLevel(lvl)}
                className={`py-2 px-3 rounded-xl text-sm font-medium capitalize transition-all border ${
                  selectedLevel === lvl ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-gray-600 border-gray-200 hover:border-primary-300'
                }`}>{lvl}</button>
            ))}
          </div>
        </div>

        <button onClick={handleStart} disabled={!selectedSkill || starting}
          className="w-full py-3 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 disabled:opacity-60 flex items-center justify-center gap-2 transition-colors">
          {starting ? <LoadingSpinner size="sm" /> : <ChevronRight className="w-5 h-5" />}
          {starting ? 'Starting...' : 'Start Assessment'}
        </button>
      </div>

      {/* History */}
      <div className="bg-white border border-lavender-200 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-navy-800">Past Assessments</h2>
        </div>
        {history.length === 0 ? (
          <p className="text-gray-500 text-sm text-center py-4">No assessments yet. Take your first one above!</p>
        ) : (
          <div className="space-y-3">
            {history.map(a => (
              <div key={a.id} className="flex items-center justify-between p-4 border border-lavender-100 rounded-xl">
                <div>
                  <p className="font-medium text-navy-800">{a.skill?.name}</p>
                  <div className="flex items-center gap-2 mt-0.5 text-sm text-gray-500">
                    <Clock className="w-3 h-3" />
                    <span>{formatDate(a.completed_at || a.created_at)}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${proficiencyColor(a.level)}`}>{levelLabel(a.level)}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`text-2xl font-bold ${a.score >= 70 ? 'text-green-600' : a.score >= 40 ? 'text-yellow-600' : 'text-red-500'}`}>
                    {a.score}%
                  </span>
                  <p className="text-xs text-gray-400">{a.score >= 70 ? 'Passed' : 'Failed'}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  // ---- TAKING STEP ----
  if (step === 'taking') return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-xl font-bold text-navy-800">{selectedSkill?.name} Assessment</h1>
          <span className="text-sm text-gray-500">Question {currentQ + 1} / {questions.length}</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div className="bg-primary-600 h-2 rounded-full transition-all" style={{ width: `${((currentQ + 1) / questions.length) * 100}%` }} />
        </div>
      </div>

      {question && (
        <div className="bg-white border border-lavender-200 rounded-2xl p-6">
          <h2 className="text-base font-semibold text-navy-800 mb-5">{question.question_text}</h2>
          <div className="space-y-3 mb-6">
            {question.options?.map((opt, idx) => (
              <button key={idx} onClick={() => handleAnswer(question.id, idx)}
                className={`w-full flex items-center gap-3 p-4 rounded-xl text-sm text-left transition-all border ${
                  answers[question.id] === idx
                    ? 'bg-primary-50 border-primary-400 text-primary-700 font-medium'
                    : 'bg-white border-gray-200 text-navy-800 hover:border-primary-200 hover:bg-primary-50/50'
                }`}>
                <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                  answers[question.id] === idx ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600'
                }`}>{String.fromCharCode(65 + idx)}</span>
                {opt}
              </button>
            ))}
          </div>
          <div className="flex gap-3">
            {currentQ > 0 && (
              <button onClick={() => setCurrentQ(c => c - 1)} className="px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50">
                Previous
              </button>
            )}
            {currentQ < questions.length - 1 ? (
              <button onClick={() => setCurrentQ(c => c + 1)} disabled={answers[question.id] === undefined}
                className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 disabled:opacity-50">
                Next
              </button>
            ) : (
              <button onClick={handleSubmit} disabled={submitting}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-xl text-sm font-medium hover:bg-green-700 disabled:opacity-60 flex items-center justify-center gap-2">
                {submitting ? <LoadingSpinner size="sm" /> : <Trophy className="w-4 h-4" />} Submit Assessment
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );

  // ---- RESULTS STEP ----
  if (step === 'results' && results) return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="bg-white border border-lavender-200 rounded-2xl p-8 text-center mb-6">
        <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-4 ${results.passed ? 'bg-green-100' : 'bg-red-50'}`}>
          {results.passed ? (
            <Trophy className="w-12 h-12 text-green-600" />
          ) : (
            <AlertCircle className="w-12 h-12 text-red-500" />
          )}
        </div>
        <h2 className="text-2xl font-bold text-navy-800 mb-1">{results.passed ? 'Well done!' : 'Keep practicing!'}</h2>
        <p className="text-5xl font-black text-primary-600 my-3">{results.score}%</p>
        <div className="flex items-center justify-center gap-2 mb-4">
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${proficiencyColor(results.estimated_level)}`}>
            {levelLabel(results.estimated_level)}
          </span>
          <span className="text-gray-500 text-sm">Level Estimated</span>
        </div>
        <p className="text-gray-500 text-sm">{results.message || (results.passed ? 'You passed the assessment!' : 'You need 70% to pass. Try again after more practice.')}</p>
      </div>

      {results.topic_breakdown && (
        <div className="bg-white border border-lavender-200 rounded-2xl p-6 mb-4">
          <h3 className="text-base font-semibold text-navy-800 mb-3">Topic Breakdown</h3>
          <div className="space-y-3">
            {Object.entries(results.topic_breakdown).map(([topic, score]) => (
              <div key={topic}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-700">{topic}</span>
                  <span className={`font-medium ${score >= 70 ? 'text-green-600' : 'text-red-500'}`}>{score}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1.5">
                  <div className={`h-1.5 rounded-full ${score >= 70 ? 'bg-green-500' : 'bg-red-400'}`} style={{ width: `${score}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {results.recommendations?.length > 0 && (
        <div className="bg-white border border-lavender-200 rounded-2xl p-6 mb-6">
          <h3 className="text-base font-semibold text-navy-800 mb-3">Recommendations</h3>
          <ul className="space-y-2">
            {results.recommendations.map((rec, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <ChevronRight className="w-4 h-4 text-primary-500 shrink-0 mt-0.5" />
                {rec}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex gap-3">
        <button onClick={() => { setStep('select'); setAssessment(null); setResults(null); setSearch(''); setSelectedSkill(null); }}
          className="flex-1 flex items-center justify-center gap-2 py-3 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50">
          <RotateCcw className="w-4 h-4" /> New Assessment
        </button>
        <button onClick={() => setStep('select')}
          className="flex-1 py-3 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700">
          View History
        </button>
      </div>
    </div>
  );

  return null;
}
