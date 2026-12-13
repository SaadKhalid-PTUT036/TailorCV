import { useState, useRef, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { db } from '../lib/db'
import { useAuth } from '../contexts/AuthContext'
import { extractTextFromPDF } from '../lib/pdfExtract'
import { DEMO_CV, DEMO_JOB_TITLE, DEMO_JOB_COMPANY, DEMO_JOB_DESCRIPTION } from '../lib/demo'

type Step = 'cv' | 'job' | 'analyzing'

export default function NewSession() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const isDemo = searchParams.get('demo') === 'true'

  const [step, setStep] = useState<Step>('cv')
  const [cvText, setCvText] = useState('')
  const [cvFilePath, setCvFilePath] = useState<string | null>(null)
  const [cvId, setCvId] = useState<string | null>(null)
  const [jobTitle, setJobTitle] = useState('')
  const [jobCompany, setJobCompany] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [extracting, setExtracting] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [error, setError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [inputMode, setInputMode] = useState<'upload' | 'paste'>('upload')

  // Pre-fill demo data
  useEffect(() => {
    if (isDemo) {
      setCvText(DEMO_CV)
      setJobTitle(DEMO_JOB_TITLE)
      setJobCompany(DEMO_JOB_COMPANY)
      setJobDescription(DEMO_JOB_DESCRIPTION)
      setInputMode('paste')
    }
  }, [isDemo])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.type !== 'application/pdf') {
      setError('Please upload a PDF file.')
      return
    }
    setError('')
    setExtracting(true)
    try {
      const text = await extractTextFromPDF(file)
      if (!text.trim()) {
        setError('Could not extract text from this PDF. Try pasting your CV instead.')
        setExtracting(false)
        return
      }
      setCvText(text)

      // Upload PDF to Supabase Storage if user is logged in
      if (user) {
        const path = `${user.id}/${Date.now()}_${file.name}`
        const { error: uploadError } = await db.storage
          .from('cvs')
          .upload(path, file)
        if (!uploadError) setCvFilePath(path)
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      setError(`PDF extraction failed: ${msg}. Try the "Paste Text" tab instead.`)
    }
    setExtracting(false)
  }

  const saveCVAndProceed = async () => {
    if (!cvText.trim()) {
      setError('Please add your CV content first.')
      return
    }
    setError('')

    if (user) {
      // Save CV to DB
      const { data, error } = await db
        .from('cvs')
        .insert({ user_id: user.id, file_path: cvFilePath, extracted_text: cvText })
        .select()
        .single()
      if (error) { setError(error.message); return }
      setCvId(data.id)
    }
    setStep('job')
  }

  const runAnalysis = async () => {
    if (!jobTitle.trim() || !jobCompany.trim() || !jobDescription.trim()) {
      setError('Please fill in all job details.')
      return
    }
    setError('')
    setAnalyzing(true)
    setStep('analyzing')

    try {
      let jobId: string | null = null
      let applicationId: string | null = null

      if (user) {
        // Save job
        const { data: jobData, error: jobErr } = await db
          .from('jobs')
          .insert({ user_id: user.id, title: jobTitle, company: jobCompany, description: jobDescription })
          .select()
          .single()
        if (jobErr) throw new Error(jobErr.message)
        jobId = jobData.id

        // Create application record
        const { data: appData, error: appErr } = await db
          .from('applications')
          .insert({ user_id: user.id, cv_id: cvId!, job_id: jobId, status: 'Saved' })
          .select()
          .single()
        if (appErr) throw new Error(appErr.message)
        applicationId = appData.id
      }

      // Call the Edge Function for analysis
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
      const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

      const response = await fetch(`${supabaseUrl}/functions/v1/analyze-match`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify({ cv_text: cvText, job_text: jobDescription }),
      })

      if (!response.ok) {
        const errBody = await response.text()
        throw new Error(`Analysis failed: ${errBody}`)
      }

      const analysis = await response.json()

      if (user && applicationId) {
        // Update match score
        await db
          .from('applications')
          .update({ match_score: analysis.score })
          .eq('id', applicationId)
      }

      // Store results in sessionStorage for the results page
      sessionStorage.setItem('tailorcv_analysis', JSON.stringify({
        analysis,
        cvText,
        jobTitle,
        jobCompany,
        jobDescription,
        applicationId,
        cvId,
        jobId,
      }))

      navigate(applicationId ? `/results/${applicationId}` : '/results/demo')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Analysis failed. Please try again.')
      setStep('job')
    }
    setAnalyzing(false)
  }

  if (step === 'analyzing') {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4">
        <div className="text-center card p-16 max-w-md w-full">
          <div className="relative w-20 h-20 mx-auto mb-6">
            <div className="w-20 h-20 border-4 border-pink/20 rounded-full" />
            <div className="absolute inset-0 w-20 h-20 border-4 border-pink border-t-transparent rounded-full animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center text-2xl">🤖</div>
          </div>
          <h2 className="text-2xl font-extrabold text-navy mb-3">Analysing your CV…</h2>
          <p className="text-gray-500">
            Our AI is matching your skills to the job description and generating improvement suggestions.
          </p>
          <div className="mt-6 space-y-2 text-sm text-gray-400">
            <p>⚡ Scoring keyword match</p>
            <p>🔍 Identifying skill gaps</p>
            <p>✍️ Preparing bullet rewrites</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-navy mb-2">
          {isDemo ? '🎮 Demo Session' : 'New Tailoring Session'}
        </h1>
        <p className="text-gray-500">
          {isDemo
            ? 'Pre-filled with sample data so you can explore without an account.'
            : 'Upload or paste your CV, then add the job you\'re applying for.'}
        </p>
      </div>

      {/* Progress steps */}
      <div className="flex items-center gap-3 mb-10">
        {['cv', 'job'].map((s, i) => (
          <div key={s} className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
              step === s ? 'bg-pink text-white' :
              (s === 'job' && step === 'job') || (s === 'cv' && step !== 'cv') ? 'bg-green-500 text-white' :
              'bg-gray-200 text-gray-500'
            }`}>
              {(s === 'cv' && step !== 'cv') ? '✓' : i + 1}
            </div>
            <span className={`text-sm font-semibold ${step === s ? 'text-navy' : 'text-gray-400'}`}>
              {s === 'cv' ? 'Your CV' : 'Job Details'}
            </span>
            {i === 0 && <div className="w-12 h-0.5 bg-gray-200 mx-1" />}
          </div>
        ))}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 mb-6 text-sm">
          {error}
        </div>
      )}

      {/* Step 1: CV Input */}
      {step === 'cv' && (
        <div className="card p-8 space-y-6">
          <div>
            <h2 className="text-xl font-bold text-navy mb-1">Your CV</h2>
            <p className="text-gray-500 text-sm">Upload a PDF or paste your CV text below.</p>
          </div>

          {/* Mode toggle */}
          <div className="flex gap-2 p-1 bg-gray-100 rounded-xl w-fit">
            {(['upload', 'paste'] as const).map(m => (
              <button
                key={m}
                onClick={() => setInputMode(m)}
                className={`px-5 py-2 rounded-lg text-sm font-semibold transition-colors capitalize ${
                  inputMode === m ? 'bg-white text-navy shadow-sm' : 'text-gray-500 hover:text-navy'
                }`}
              >
                {m === 'upload' ? '📎 Upload PDF' : '📝 Paste Text'}
              </button>
            ))}
          </div>

          {inputMode === 'upload' ? (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                onChange={handleFileUpload}
                className="hidden"
              />
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-300 hover:border-pink rounded-2xl p-12 text-center cursor-pointer transition-colors group"
              >
                {extracting ? (
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-3 border-pink border-t-transparent rounded-full animate-spin" />
                    <p className="text-gray-500">Extracting text from PDF…</p>
                  </div>
                ) : cvText ? (
                  <div className="flex flex-col items-center gap-3">
                    <div className="text-4xl">✅</div>
                    <p className="text-green-700 font-semibold">PDF uploaded successfully!</p>
                    <p className="text-gray-500 text-sm">{cvText.length} characters extracted</p>
                    <p className="text-pink text-sm group-hover:underline">Click to replace</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <div className="text-4xl">📄</div>
                    <p className="text-navy font-semibold">Drop your CV here or click to browse</p>
                    <p className="text-gray-400 text-sm">PDF files only · Max 10MB</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div>
              <label className="label">Paste your CV text</label>
              <textarea
                rows={16}
                value={cvText}
                onChange={e => setCvText(e.target.value)}
                className="input-field resize-none font-mono text-sm"
                placeholder="Paste your CV content here..."
              />
              <p className="text-xs text-gray-400 mt-1">{cvText.length} characters</p>
            </div>
          )}

          <div className="flex justify-end">
            <button
              onClick={saveCVAndProceed}
              disabled={!cvText.trim() || extracting}
              className="btn-primary"
            >
              Continue to Job Details →
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Job Input */}
      {step === 'job' && (
        <div className="card p-8 space-y-6">
          <div>
            <h2 className="text-xl font-bold text-navy mb-1">Job Details</h2>
            <p className="text-gray-500 text-sm">Paste the full job posting for the most accurate analysis.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label" htmlFor="jobTitle">Job Title *</label>
              <input
                id="jobTitle"
                type="text"
                value={jobTitle}
                onChange={e => setJobTitle(e.target.value)}
                className="input-field"
                placeholder="e.g. Software Engineer"
              />
            </div>
            <div>
              <label className="label" htmlFor="jobCompany">Company *</label>
              <input
                id="jobCompany"
                type="text"
                value={jobCompany}
                onChange={e => setJobCompany(e.target.value)}
                className="input-field"
                placeholder="e.g. Systems Limited"
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="jobDesc">Job Description *</label>
            <textarea
              id="jobDesc"
              rows={16}
              value={jobDescription}
              onChange={e => setJobDescription(e.target.value)}
              className="input-field resize-none text-sm"
              placeholder="Paste the full job description here…"
            />
            <p className="text-xs text-gray-400 mt-1">{jobDescription.length} characters · More detail = better analysis</p>
          </div>

          <div className="flex items-center justify-between">
            <button onClick={() => setStep('cv')} className="btn-ghost">
              ← Back
            </button>
            <button
              onClick={runAnalysis}
              disabled={!jobTitle.trim() || !jobCompany.trim() || !jobDescription.trim() || analyzing}
              className="btn-primary"
            >
              {analyzing ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Analysing…
                </>
              ) : '🚀 Analyse Match'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
