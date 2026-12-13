import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const features = [
  {
    icon: '📄',
    title: 'Upload or Paste Your CV',
    desc: 'Drop a PDF or paste your CV text. We extract and analyse it instantly.',
  },
  {
    icon: '🎯',
    title: 'Match Score & Skill Gaps',
    desc: 'Get a 0–100 match score, see which keywords you have and which are missing.',
  },
  {
    icon: '✍️',
    title: 'AI Bullet Rewrites',
    desc: 'AI rewrites weak bullets to match the job. Review each change and accept or reject.',
  },
  {
    icon: '📊',
    title: 'Application Tracker',
    desc: 'Save every tailored version. Track status from Saved → Applied → Offer.',
  },
]

const steps = [
  { num: '01', title: 'Paste your CV', desc: 'Upload a PDF or paste your existing CV text.' },
  { num: '02', title: 'Add the job posting', desc: 'Paste the job description with the role and company.' },
  { num: '03', title: 'Review AI suggestions', desc: 'See your match score, skill gaps, and rewritten bullets.' },
  { num: '04', title: 'Save & track', desc: 'Save your tailored CV and update your application status.' },
]

export default function Landing() {
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <nav className="bg-navy sticky top-0 z-50 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <span className="text-2xl font-extrabold text-white">
            Tailor<span className="text-pink">CV</span>
          </span>
          <div className="flex items-center gap-3">
            {user ? (
              <Link to="/dashboard" className="btn-primary py-2 text-sm">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="text-gray-300 hover:text-white text-sm font-semibold transition-colors">
                  Log in
                </Link>
                <Link to="/signup" className="btn-primary py-2 text-sm">
                  Get started free
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="bg-navy text-white py-24 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-4 py-2 text-sm font-medium mb-6">
            <span className="w-2 h-2 bg-pink rounded-full animate-pulse" />
            AI-powered · Free to try
          </div>
          <h1 className="text-5xl sm:text-6xl font-extrabold mb-6 leading-tight">
            Tailor your CV to<br />
            <span className="text-pink">every job posting</span>
          </h1>
          <p className="text-xl text-gray-300 mb-10 max-w-2xl mx-auto">
            Paste your CV and a job description. Get a match score, see missing keywords, and
            accept AI-rewritten bullets — all in under 2 minutes.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/signup" className="btn-primary text-lg px-8 py-4">
              Start tailoring for free →
            </Link>
            <Link to="/new?demo=true" className="btn-secondary text-lg px-8 py-4 border-white text-white hover:bg-white hover:text-navy">
              Try the demo
            </Link>
          </div>
          <p className="mt-4 text-gray-400 text-sm">No credit card required · Takes 2 minutes</p>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-extrabold text-navy text-center mb-4">
            Everything you need to land the interview
          </h2>
          <p className="text-gray-500 text-center mb-14 max-w-xl mx-auto">
            Designed for fresh graduates in Pakistan and beyond — speak the language recruiters are looking for.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map(f => (
              <div key={f.title} className="card p-6 hover:shadow-md transition-shadow">
                <div className="text-4xl mb-4">{f.icon}</div>
                <h3 className="font-bold text-navy text-lg mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 px-4 bg-gray-50">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-extrabold text-navy text-center mb-14">How it works</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map(step => (
              <div key={step.num} className="text-center">
                <div className="w-14 h-14 bg-pink rounded-2xl flex items-center justify-center text-white font-extrabold text-lg mx-auto mb-4 shadow-lg shadow-pink/30">
                  {step.num}
                </div>
                <h3 className="font-bold text-navy mb-2">{step.title}</h3>
                <p className="text-gray-500 text-sm">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Demo section */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-4xl mx-auto">
          <div className="card overflow-hidden">
            <div className="bg-navy p-6 flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm font-medium mb-1">Sample match analysis</p>
                <h3 className="text-white text-xl font-bold">Software Engineer @ TechCorp Pakistan</h3>
              </div>
              <div className="text-right">
                <div className="text-5xl font-extrabold text-pink">72</div>
                <div className="text-gray-400 text-sm">match score</div>
              </div>
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div>
                <p className="text-xs font-bold text-green-600 uppercase tracking-wider mb-3">✓ Found skills</p>
                <div className="flex flex-wrap gap-2">
                  {['React', 'JavaScript', 'REST APIs', 'Git', 'Agile'].map(s => (
                    <span key={s} className="badge bg-green-50 text-green-700">{s}</span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-red-500 uppercase tracking-wider mb-3">✗ Missing skills</p>
                <div className="flex flex-wrap gap-2">
                  {['TypeScript', 'Docker', 'AWS', 'CI/CD'].map(s => (
                    <span key={s} className="badge bg-red-50 text-red-600">{s}</span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-pink uppercase tracking-wider mb-3">+ Add these keywords</p>
                <div className="flex flex-wrap gap-2">
                  {['unit testing', 'microservices', 'code review'].map(s => (
                    <span key={s} className="badge bg-pink/10 text-pink">{s}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-navy text-white text-center">
        <h2 className="text-4xl font-extrabold mb-4">Ready to tailor your CV?</h2>
        <p className="text-gray-300 mb-8 text-lg">Join thousands of job seekers getting more interviews.</p>
        <Link to="/signup" className="btn-primary text-lg px-10 py-4">
          Create your free account →
        </Link>
      </section>

      {/* Footer */}
      <footer className="bg-navy border-t border-white/10 text-gray-400 text-center py-6 text-sm">
        © {new Date().getFullYear()} TailorCV · Made for job seekers
      </footer>
    </div>
  )
}
