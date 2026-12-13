import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { db } from '../lib/db'
import { useAuth } from '../contexts/AuthContext'
import type { AnalysisResult, RewritePair } from '../types/database'
import DiffViewer from '../components/DiffViewer'

interface SessionData {
  analysis: AnalysisResult
  cvText: string
  jobTitle: string
  jobCompany: string
  jobDescription: string
  applicationId: string | null
  cvId: string | null
  jobId: string | null
}

interface RewriteState extends RewritePair {
  id: string
  accepted: boolean | null
  saved: boolean
}

export default function Results() {
  const { applicationId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [session, setSession] = useState<SessionData | null>(null)
  const [rewrites, setRewrites] = useState<RewriteState[]>([])
  const [loadingRewrites, setLoadingRewrites] = useState(false)
  const [savingRewrite, setSavingRewrite] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [currentScore, setCurrentScore] = useState<number | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const raw = sessionStorage.getItem('tailorcv_analysis')
    if (raw) {
      const data: SessionData = JSON.parse(raw)
      setSession(data)
      setCurrentScore(data.analysis.score)
    } else if (applicationId && applicationId !== 'demo') {
      loadFromDB(applicationId)
    } else {
      navigate('/new')
    }
  }, [applicationId])

  const loadFromDB = async (appId: string) => {
    const { data, error } = await db
      .from('applications')
      .select('*, job:jobs(*), cv:cvs(*)')
      .eq('id', appId)
      .single()

    if (error || !data) { navigate('/dashboard'); return }

    setCurrentScore(data.match_score)
    if (data.cv && data.job) {
      setSession({
        analysis: { score: data.match_score ?? 0, found_skills: [], missing_skills: [], keyword_suggestions: [] },
        cvText: data.cv.extracted_text,
        jobTitle: data.job.title,
        jobCompany: data.job.company,
        jobDescription: data.job.description,
        applicationId: appId,
        cvId: data.cv_id,
        jobId: data.job_id,
      })
    }
  }

  const fetchRewrites = async () => {
    if (!session) return
    setLoadingRewrites(true)
    setError('')

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
      const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

      const response = await fetch(`${supabaseUrl}/functions/v1/rewrite-bullets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify({
          cv_text: session.cvText,
          job_text: session.jobDescription,
        }),
      })

      if (!response.ok) {
        const errBody = await response.text()
        throw new Error(`Rewrite failed: ${errBody}`)
      }

      const data = await response.json()
      const pairs: RewritePair[] = data.rewrites || []

      setRewrites(pairs.map((p, i) => ({
        ...p,
        id: `rewrite-${i}`,
        accepted: null,
        saved: false,
      })))
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to fetch rewrites. Please try again.')
    }
    setLoadingRewrites(false)
  }

  const handleDecision = async (rewriteId: string, accept: boolean) => {
    setSavingRewrite(rewriteId)
    const rewrite = rewrites.find(r => r.id === rewriteId)
    if (!rewrite || !session?.applicationId) {
      setRewrites(prev => prev.map(r =>
        r.id === rewriteId ? { ...r, accepted: accept } : r
      ))
      setSavingRewrite(null)
      return
    }

    if (user && session.applicationId && session.applicationId !== 'demo') {
      const { error } = await db.from('rewrites').insert({
        application_id: session.applicationId,
        original_text: rewrite.original_text,
        suggested_text: rewrite.suggested_text,
        accepted: accept,
      })
      if (error) { setError(error.message); setSavingRewrite(null); return }
    }

    setRewrites(prev => prev.map(r =>
      r.id === rewriteId ? { ...r, accepted: accept, saved: true } : r
    ))

    // Adjust score slightly when accepting rewrites
    if (accept && currentScore !== null && session) {
      const acceptedCount = rewrites.filter(r => r.accepted === true).length + 1
      const bonus = Math.min(acceptedCount * 2, 15)
      const newScore = Math.min(100, session.analysis.score + bonus)
      setCurrentScore(newScore)

      if (user && session.applicationId && session.applicationId !== 'demo') {
        await db
          .from('applications')
          .update({ match_score: newScore })
          .eq('id', session.applicationId)
      }
    }

    setSavingRewrite(null)
  }

  const handleSaveAndView = () => {
    sessionStorage.removeItem('tailorcv_analysis')
    if (session?.applicationId && session.applicationId !== 'demo') {
      navigate(`/applications/${session.applicationId}`)
    } else {
      setSaved(true)
    }
  }

  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 border-4 border-pink border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const { analysis } = session
  const scoreColor = currentScore !== null && currentScore >= 75 ? 'text-green-400' :
    currentScore !== null && currentScore >= 50 ? 'text-yellow-400' : 'text-red-400'

  if (saved) {
    return (
      <div className="flex items-center justify-center min-h-[70vh] px-4">
        <div className="card p-12 text-center max-w-md w-full">
          <div className="text-6xl mb-4">✅</div>
          <h2 className="text-2xl font-extrabold text-navy mb-2">Session complete!</h2>
          <p className="text-gray-500 mb-6">Sign up to save your applications and track your progress.</p>
          <div className="flex flex-col gap-3">
            <Link to="/signup" className="btn-primary justify-center">Create free account →</Link>
            <Link to="/" className="btn-ghost justify-center">Back to home</Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      {/* Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500 mb-1">{session.jobCompany}</p>
          <h1 className="text-3xl font-extrabold text-navy">{session.jobTitle}</h1>
        </div>
        <button onClick={handleSaveAndView} className="btn-primary flex-shrink-0">
          {user ? 'Save & View Application →' : 'Sign up to save →'}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 mb-6 text-sm">
          {error}
        </div>
      )}

      {/* Match Score hero */}
      <div className="card p-8 mb-6 bg-navy text-white">
        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="relative flex-shrink-0">
            <svg className="w-32 h-32 -rotate-90" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3" />
              <circle
                cx="18" cy="18" r="15.9"
                fill="none"
                stroke={currentScore !== null && currentScore >= 75 ? '#22c55e' : currentScore !== null && currentScore >= 50 ? '#eab308' : '#ef4444'}
                strokeWidth="3"
                strokeDasharray={`${currentScore ?? 0}, 100`}
                strokeLinecap="round"
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-4xl font-extrabold ${scoreColor}`}>{currentScore ?? '—'}</span>
              <span className="text-xs text-gray-400">/ 100</span>
            </div>
          </div>
          <div className="flex-1">
            <h2 className="text-2xl font-extrabold mb-2">Match Score</h2>
            <p className="text-gray-300 text-sm mb-3">
              {currentScore !== null && currentScore >= 75
                ? '🎯 Strong match! Your CV is well-aligned with this role.'
                : currentScore !== null && currentScore >= 50
                ? '⚡ Good start. Accepting bullet rewrites will push your score higher.'
                : '🔧 Needs work. Use the keyword suggestions and bullet rewrites below.'}
            </p>
            {currentScore !== null && analysis && currentScore !== analysis.score && (
              <div className="inline-flex items-center gap-2 bg-green-500/20 text-green-300 rounded-full px-3 py-1 text-sm font-semibold">
                ↑ Improved from {analysis.score} after accepting rewrites
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Skill gap report */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="card p-5">
          <p className="text-xs font-bold text-green-600 uppercase tracking-wider mb-3">
            ✓ Found in your CV ({analysis.found_skills.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {analysis.found_skills.length === 0
              ? <span className="text-gray-400 text-sm">None detected</span>
              : analysis.found_skills.map(s => (
                <span key={s} className="badge bg-green-50 text-green-700">{s}</span>
              ))}
          </div>
        </div>

        <div className="card p-5">
          <p className="text-xs font-bold text-red-500 uppercase tracking-wider mb-3">
            ✗ Missing from your CV ({analysis.missing_skills.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {analysis.missing_skills.length === 0
              ? <span className="text-gray-400 text-sm">Great! No critical gaps found.</span>
              : analysis.missing_skills.map(s => (
                <span key={s} className="badge bg-red-50 text-red-600">{s}</span>
              ))}
          </div>
        </div>

        <div className="card p-5">
          <p className="text-xs font-bold text-pink uppercase tracking-wider mb-3">
            + Suggested keywords ({analysis.keyword_suggestions.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {analysis.keyword_suggestions.length === 0
              ? <span className="text-gray-400 text-sm">No additional suggestions.</span>
              : analysis.keyword_suggestions.map(s => (
                <span key={s} className="badge bg-pink/10 text-pink">{s}</span>
              ))}
          </div>
        </div>
      </div>

      {/* Bullet rewrites section */}
      <div className="card p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-navy">AI Bullet Rewrites</h2>
            <p className="text-gray-500 text-sm mt-1">
              Accept or reject each rewrite. The AI only rephrases — it never invents facts or experience.
            </p>
          </div>
          {rewrites.length === 0 && (
            <button
              onClick={fetchRewrites}
              disabled={loadingRewrites}
              className="btn-primary flex-shrink-0"
            >
              {loadingRewrites ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Generating…
                </>
              ) : '✍️ Generate Rewrites'}
            </button>
          )}
        </div>

        {rewrites.length === 0 && !loadingRewrites && (
          <div className="text-center py-10 text-gray-400">
            <div className="text-4xl mb-3">✍️</div>
            <p>Click "Generate Rewrites" to get AI-improved bullet points that match this job.</p>
          </div>
        )}

        {loadingRewrites && (
          <div className="text-center py-10">
            <div className="w-8 h-8 border-4 border-pink border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-gray-500">Generating rewrites…</p>
          </div>
        )}

        <div className="space-y-6">
          {rewrites.map(rewrite => (
            <DiffViewer
              key={rewrite.id}
              id={rewrite.id}
              original={rewrite.original_text}
              suggested={rewrite.suggested_text}
              accepted={rewrite.accepted}
              saving={savingRewrite === rewrite.id}
              onAccept={() => handleDecision(rewrite.id, true)}
              onReject={() => handleDecision(rewrite.id, false)}
            />
          ))}
        </div>

        {rewrites.length > 0 && (
          <div className="mt-6 pt-6 border-t border-gray-100 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              {rewrites.filter(r => r.accepted === true).length} accepted ·{' '}
              {rewrites.filter(r => r.accepted === false).length} rejected ·{' '}
              {rewrites.filter(r => r.accepted === null).length} pending
            </p>
            <button onClick={handleSaveAndView} className="btn-primary">
              Save Application →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
