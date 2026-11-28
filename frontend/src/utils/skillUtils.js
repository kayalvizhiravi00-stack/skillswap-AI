export const PROFICIENCY_LEVELS = {
  beginner: { label: 'Beginner', color: 'bg-green-100 text-green-700', value: 1 },
  elementary: { label: 'Elementary', color: 'bg-blue-100 text-blue-700', value: 2 },
  intermediate: { label: 'Intermediate', color: 'bg-yellow-100 text-yellow-700', value: 3 },
  advanced: { label: 'Advanced', color: 'bg-orange-100 text-orange-700', value: 4 },
  expert: { label: 'Expert', color: 'bg-purple-100 text-purple-700', value: 5 },
};

export function proficiencyColor(level) {
  return PROFICIENCY_LEVELS[level?.toLowerCase()]?.color || 'bg-gray-100 text-gray-700';
}

export function levelLabel(level) {
  return PROFICIENCY_LEVELS[level?.toLowerCase()]?.label || (level || 'Unknown');
}

export function levelValue(level) {
  return PROFICIENCY_LEVELS[level?.toLowerCase()]?.value || 0;
}

export const SKILL_CATEGORIES = [
  'Programming', 'Design', 'Music', 'Languages', 'Business',
  'Marketing', 'Data Science', 'DevOps', 'Writing', 'Photography',
  'Video', 'Art', 'Finance', 'Health & Fitness', 'Cooking',
  'Education', 'Engineering', 'Science', 'Other'
];

export function getCategoryIcon(category) {
  const icons = {
    'Programming': '💻', 'Design': '🎨', 'Music': '🎵', 'Languages': '🌍',
    'Business': '💼', 'Marketing': '📊', 'Data Science': '📈',
    'DevOps': '⚙️', 'Writing': '✍️', 'Photography': '📷',
    'Video': '🎬', 'Art': '🖌️', 'Finance': '💰', 'Health & Fitness': '🏃',
    'Cooking': '🍳', 'Education': '📚', 'Engineering': '🔧',
    'Science': '🔬', 'Other': '✨'
  };
  return icons[category] || '✨';
}

export function matchScoreColor(score) {
  if (score >= 0.8) return 'text-green-600';
  if (score >= 0.6) return 'text-blue-600';
  if (score >= 0.4) return 'text-yellow-600';
  return 'text-gray-600';
}

export function matchScoreLabel(score) {
  const pct = Math.round(score * 100);
  if (pct >= 80) return `${pct}% — Excellent Match`;
  if (pct >= 60) return `${pct}% — Good Match`;
  if (pct >= 40) return `${pct}% — Fair Match`;
  return `${pct}% — Low Match`;
}

export function formatSkillList(skills) {
  if (!skills || skills.length === 0) return 'None';
  return skills.map(s => s.skill?.name || s.name || s).join(', ');
}
