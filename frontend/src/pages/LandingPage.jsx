import { Link, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import {
  Zap, ArrowRight, Users, Brain, BookOpen, MessageSquare, Globe,
  Star, ChevronRight, CheckCircle, Twitter, Github, Linkedin
} from 'lucide-react'

const SKILLS = [
  'Python', 'React.js', 'Photoshop', 'Java', 'Figma', 'Spanish', 'Guitar',
  'Canva', 'SEO', 'JavaScript', 'UI Design', 'Photography', 'Excel', 'French',
  'Machine Learning', 'Video Editing', 'Public Speaking', 'Kotlin',
]

const STEPS = [
  { step: '01', title: 'Create Your Profile', desc: 'Sign up and tell us about yourself in minutes.' },
  { step: '02', title: 'Add Skills You Teach', desc: 'List the skills you can share with others.' },
  { step: '03', title: 'Pick Skills to Learn', desc: 'Choose the skills you want to acquire.' },
  { step: '04', title: 'Get AI Matches', desc: 'Our AI finds your perfect skill exchange partners.' },
  { step: '05', title: 'Exchange Knowledge', desc: 'Connect, teach, and learn — for free.' },
]

const FEATURES = [
  { icon: Brain, title: 'AI Smart Matching', desc: 'Our semantic matching engine uses Sentence Transformers to find ideal exchange partners based on your skills and goals.' },
  { icon: BookOpen, title: 'Personalised Learning', desc: 'AI-generated weekly learning roadmaps tailored to your current level and target proficiency.' },
  { icon: CheckCircle, title: 'Skill Assessment', desc: 'Take AI-powered quizzes to verify your skill level and get personalised improvement tips.' },
  { icon: MessageSquare, title: 'Learning Assistant', desc: 'Chat with our AI learning assistant powered by Gemini to get instant help on any topic.' },
  { icon: Globe, title: 'Community', desc: 'Join a global community of learners. Share experiences, ask questions, and grow together.' },
]

const TESTIMONIALS = [
  {
    name: 'Alex Johnson', role: 'Software Developer', text: "I traded Python lessons for Photoshop sessions — found my match in days! The AI pairing is incredibly accurate.",
    rating: 5, label: '[Demonstration Content]',
  },
  {
    name: 'Priya Sharma', role: 'UI/UX Designer', text: "As a designer learning React, SkillSwap AI paired me with a developer who wanted design feedback. Perfect exchange!",
    rating: 5, label: '[Demonstration Content]',
  },
  {
    name: 'Carlos Mendez', role: 'Marketing Manager', text: "I taught SEO and learned Excel from an accountant. The scheduling and session system made it seamless.",
    rating: 5, label: '[Demonstration Content]',
  },
]

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <nav className={`fixed top-0 w-full z-40 transition-all duration-200 ${scrolled ? 'bg-white/95 backdrop-blur shadow-sm' : 'bg-transparent'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-navy-800 text-lg">SkillSwap AI</span>
            </div>
            <div className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-600">
              <a href="#how-it-works" className="hover:text-primary-600 transition-colors">How It Works</a>
              <a href="#features" className="hover:text-primary-600 transition-colors">Features</a>
              <a href="#skills" className="hover:text-primary-600 transition-colors">Explore Skills</a>
              <a href="#about" className="hover:text-primary-600 transition-colors">About</a>
            </div>
            <div className="flex items-center gap-3">
              <Link to="/login" className="text-sm font-medium text-gray-600 hover:text-primary-600 transition-colors hidden sm:block">Login</Link>
              <Link to="/register" className="btn-primary btn-sm">Get Started</Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-24 pb-16 px-4 bg-gradient-to-br from-primary-50 via-white to-blue-50">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-primary-100 text-primary-700 rounded-full px-4 py-1.5 text-sm font-medium mb-6">
            <Zap className="w-3.5 h-3.5" /> AI-Powered Skill Exchange
          </div>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-navy-800 leading-tight mb-6">
            Learn Anything.<br />
            <span className="text-primary-600">Teach Everything.</span>
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-10">
            Exchange your skills, connect with learners and grow together without spending money.
            Our AI finds your perfect match.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => navigate('/register')} className="btn-primary text-base px-8 py-3">
              Start Swapping <ArrowRight className="w-5 h-5" />
            </button>
            <a href="#skills" className="btn-secondary text-base px-8 py-3">
              Explore Skills
            </a>
          </div>
          <p className="mt-6 text-sm text-gray-400">Free forever · No credit card required · 10,000+ skills available</p>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-navy-800 mb-3">How It Works</h2>
            <p className="text-gray-500">Get started in 5 simple steps</p>
          </div>
          <div className="grid md:grid-cols-5 gap-6">
            {STEPS.map((s, i) => (
              <div key={i} className="text-center group">
                <div className="w-14 h-14 bg-primary-100 text-primary-700 rounded-2xl flex items-center justify-center text-xl font-bold mx-auto mb-4 group-hover:bg-primary-600 group-hover:text-white transition-colors duration-200">
                  {s.step}
                </div>
                <h3 className="font-semibold text-navy-800 mb-2 text-sm">{s.title}</h3>
                <p className="text-xs text-gray-500">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-4 bg-primary-50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-navy-800 mb-3">Platform Features</h2>
            <p className="text-gray-500">Everything you need to exchange skills effectively</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f, i) => (
              <div key={i} className="card card-hover">
                <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center mb-4">
                  <f.icon className="w-6 h-6 text-primary-600" />
                </div>
                <h3 className="font-semibold text-navy-800 mb-2">{f.title}</h3>
                <p className="text-sm text-gray-500">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Skills */}
      <section id="skills" className="py-20 px-4 bg-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-navy-800 mb-3">Popular Skills on SkillSwap AI</h2>
          <p className="text-gray-500 mb-8">Join thousands of learners exchanging these skills right now</p>
          <div className="flex flex-wrap gap-3 justify-center">
            {SKILLS.map(skill => (
              <span key={skill} className="badge-purple text-sm px-4 py-2 cursor-pointer hover:bg-primary-200 transition-colors">
                {skill}
              </span>
            ))}
          </div>
          <div className="mt-8">
            <Link to="/register" className="btn-primary">
              Browse All Skills <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-20 px-4 bg-gradient-to-br from-primary-600 to-primary-800 text-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-3">Why Skill Exchange?</h2>
            <p className="text-primary-200">Learn faster, teach better, grow together</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              ['100% Free', 'No subscription fees, no premium tiers. Just pure knowledge exchange.'],
              ['Learn by Teaching', 'Teaching reinforces your own knowledge and helps you master skills.'],
              ['Mutual Accountability', 'Exchange partnerships create natural motivation to show up.'],
              ['Real Connections', 'Build genuine relationships with learners around the world.'],
              ['AI-Powered Matching', 'Smart algorithms find ideal partners, not just random connections.'],
              ['Flexible Schedule', 'Learn at your own pace with availability-aware scheduling.'],
            ].map(([title, desc], i) => (
              <div key={i} className="bg-white/10 rounded-2xl p-6">
                <CheckCircle className="w-6 h-6 text-primary-300 mb-3" />
                <h3 className="font-semibold mb-2">{title}</h3>
                <p className="text-sm text-primary-200">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-navy-800 mb-3">What Learners Say</h2>
            <p className="text-gray-400 text-sm italic">[Demonstration content — not real user reviews]</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, i) => (
              <div key={i} className="card">
                <div className="flex gap-1 mb-3">
                  {Array.from({ length: t.rating }).map((_, j) => (
                    <Star key={j} className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                  ))}
                </div>
                <p className="text-gray-600 text-sm mb-4 italic">"{t.text}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-primary-100 rounded-full flex items-center justify-center text-primary-700 font-bold text-sm">
                    {t.name[0]}
                  </div>
                  <div>
                    <p className="font-semibold text-navy-800 text-sm">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.role} · {t.label}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4 bg-primary-50 text-center">
        <h2 className="text-3xl font-bold text-navy-800 mb-4">Ready to Start Swapping?</h2>
        <p className="text-gray-500 mb-8 max-w-md mx-auto">Join thousands of learners exchanging skills every day. It's free, forever.</p>
        <Link to="/register" className="btn-primary text-base px-10 py-3">
          Create Free Account <ArrowRight className="w-5 h-5" />
        </Link>
      </section>

      {/* Footer */}
      <footer id="about" className="bg-navy-800 text-white py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-primary-500 rounded-xl flex items-center justify-center"><Zap className="w-4 h-4 text-white" /></div>
                <span className="font-bold">SkillSwap AI</span>
              </div>
              <p className="text-sm text-gray-400">Your Skills. Their Knowledge. Endless Possibilities.</p>
            </div>
            <div>
              <h4 className="font-semibold mb-3 text-sm">Platform</h4>
              <div className="space-y-2 text-sm text-gray-400">
                <Link to="/register" className="block hover:text-white transition-colors">Get Started</Link>
                <Link to="/login" className="block hover:text-white transition-colors">Sign In</Link>
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-3 text-sm">Learn More</h4>
              <div className="space-y-2 text-sm text-gray-400">
                <a href="#how-it-works" className="block hover:text-white transition-colors">How It Works</a>
                <a href="#features" className="block hover:text-white transition-colors">Features</a>
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-3 text-sm">Technology</h4>
              <div className="space-y-2 text-sm text-gray-400">
                <span className="block">FastAPI + React</span>
                <span className="block">Sentence Transformers AI</span>
                <span className="block">Gemini API</span>
              </div>
            </div>
          </div>
          <div className="border-t border-gray-700 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-gray-500">© {new Date().getFullYear()} SkillSwap AI. Built with ❤️ for learners everywhere.</p>
            <div className="flex gap-4">
              <a href="#" className="text-gray-400 hover:text-white"><Twitter className="w-4 h-4" /></a>
              <a href="#" className="text-gray-400 hover:text-white"><Github className="w-4 h-4" /></a>
              <a href="#" className="text-gray-400 hover:text-white"><Linkedin className="w-4 h-4" /></a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
