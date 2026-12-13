import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { db } from '../lib/db'
import type { ApplicationWithDetails, ApplicationStatus, Rewrite } from '../types/database'
import ScoreBadge from '../components/ScoreBadge'
import StatusBadge from '../components/StatusBadge'
import { exportToPDF, exportToText } from '../lib/export'

const STATUS_OPTIONS: ApplicationStatus[] = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected']

export default function ApplicationDetail() {
  const { applicationId } = useParams()
  const navigate = useNavigate()

  const [app, setApp] = useState<ApplicationWithDetails | null>(null)
  const [rewrites, setRewrites] = useState<Rewrite[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notes, setNotes] = useState('')
  const [savingNotes, setSavingNotes] = useState(false)
  const [notesSaved, setNotesSaved] = useState(false)
  const [savingStatus, setSavingStatus] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(false)

  useEffect(() => {
    if (applicationId) fetchApp(applicationId)
  }, [applicationId])

  const fetchApp = async (id: string) => {
    setLoading(true)
    const { data, error } = await db
      .from('applications')
      .select('*, job:jobs(*), cv:cvs(*)')
      .eq('id', id)
      .single()

    if (error || !data) {
      setError('Application not found.')
      setLoading(false)
      return
    }

    const { data: rewriteData } = await db
      .from('rewrites')
      .select('*')
      .eq('application_id', id)

    setApp(data as ApplicationWithDetails)
    setRewrites(rewriteData || [])
    setNotes(data.notes || '')
    setLoading(false)
  }

  const handleStatusChange = async (newStatus: ApplicationStatus) => {
    if (!app) return
    setSavingStatus(true)
    const { error } = await db
      .from('applications')
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq('id', app.id)
    if (!error) setApp({ ...app, status: newStatus })
    setSavingStatus(false)
  }

  const saveNotes = async () => {
    if (!app) return
    setSavingNotes(true)
    await db.from('applications').update({ notes }).eq('id', app.id)
    setSavingNotes(false)
    setNotesSaved(true)
    setTimeout(() => setNotesSaved(false), 2000)
  }

  const handleDelete = async () => {
    if (!app) return
    await db.from('rewrites').delete().eq('application_id', app.id)
    await db.from('applications').delete().eq('id', app.id)
    navigate('/dashboard')
  }

  const getTailoredCV = () => {
    if (!app?.cv) return ''
    let text = app.cv.extracted_text
    rewrites.filter(r => r.accepted).forEach(r => {
      text = text.replace(r.original_text, r.suggested_text)
    })
    return text
  }

  const handleExportPDF = async () => {
    setExporting(true)
    const tailoredCV = getTailoredCV()
    await exportToPDF(tailoredCV, app?.job?.title || 'Tailored CV', app?.job?.company || '')
    setExporting(false)
  }

  const handleExportText = () => {
    exportToText(getTailoredCV(), app?.job?.title || 'cv')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 border-4 border-pink border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (error || !app) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] px-4">
        <div className="card p-10 text-center max-w-sm w-full">
          <div className="text-4xl mb-3">❌</div>
          <p className="text-gray-600 mb-4">{error || 'Application not found.'}</p>
          <Link to="/dashboard" className="btn-primary justify-center">← Back to Dashboard</Link>
        </div>
      </div>
    )
  }

  const tailoredCV = getTailoredCV()
  const acceptedCount = rewrites.filter(r => r.accepted).length

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-gray-500 mb-6">
        <Link to="/dashboard" className="hover:text-pink transition-colors">Dashboard</Link>
        <span>/</span>
        <span className="text-navy font-medium truncate">{app.job?.company} — {app.job?.title}</span>
      </nav>

      {/* Header card */}
      <div className="card p-6 mb-6 bg-navy text-white">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-start gap-4">
            <ScoreBadge score={app.match_score} size="lg" />
            <div>
              <h1 className="text-2xl font-extrabold">{app.job?.title}</h1>
              <p className="text-gray-300">{app.job?.company}</p>
              <p className="text-gray-400 text-sm mt-1">
                Saved {new Date(app.created_at).toLocaleDateString('en-PK', {
                  year: 'numeric', month: 'long', day: 'numeric'
                })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={app.status}
              onChange={e => handleStatusChange(e.target.value as ApplicationStatus)}
              disabled={savingStatus}
              className="text-sm bg-white/10 border border-white/20 text-white rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-pink font-medium"
            >
              {STATUS_OPTIONS.map(s => (
                <option key={s} value={s} className="text-navy">{s}</option>
              ))}
            </select>
            {savingStatus && (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Notes + stats */}
        <div className="space-y-6">
          {/* Stats */}
          <div className="card p-5">
            <h3 className="font-bold text-navy mb-4">Session Summary</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Match score</span>
                <span className="font-bold text-navy">{app.match_score ?? 'N/A'}/100</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Rewrites reviewed</span>
                <span className="font-bold text-navy">{rewrites.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Rewrites accepted</span>
                <span className="font-bold text-green-600">{acceptedCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Status</span>
                <StatusBadge status={app.status} />
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="card p-5">
            <h3 className="font-bold text-navy mb-3">Notes</h3>
            <textarea
              rows={5}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Add notes about this application... (interview date, contact, next steps)"
              className="input-field resize-none text-sm"
            />
            <button
              onClick={saveNotes}
              disabled={savingNotes}
              className="btn-primary w-full justify-center mt-3 py-2 text-sm"
            >
              {savingNotes ? 'Saving…' : notesSaved ? '✓ Saved!' : 'Save Notes'}
            </button>
          </div>

          {/* Export */}
          <div className="card p-5">
            <h3 className="font-bold text-navy mb-3">Export Tailored CV</h3>
            <p className="text-xs text-gray-500 mb-4">
              Exports your CV with the {acceptedCount} accepted rewrite{acceptedCount !== 1 ? 's' : ''} applied.
            </p>
            <div className="space-y-2">
              <button
                onClick={handleExportPDF}
                disabled={exporting}
                className="btn-primary w-full justify-center py-2.5 text-sm"
              >
                {exporting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Generating…
                  </>
                ) : '📥 Download as PDF'}
              </button>
              <button
                onClick={handleExportText}
                className="btn-secondary w-full justify-center py-2.5 text-sm"
              >
                📋 Copy as Plain Text
              </button>
            </div>
          </div>

          {/* Delete */}
          <div className="card p-5 border-red-100">
            <h3 className="font-bold text-red-500 mb-2">Danger Zone</h3>
            {!deleteConfirm ? (
              <button
                onClick={() => setDeleteConfirm(true)}
                className="text-sm text-red-500 hover:underline font-medium"
              >
                Delete this application
              </button>
            ) : (
              <div>
                <p className="text-sm text-gray-600 mb-3">This permanently deletes the application and all rewrites.</p>
                <div className="flex gap-2">
                  <button onClick={handleDelete} className="flex-1 py-2 bg-red-500 text-white rounded-lg text-sm font-semibold hover:bg-red-600">
                    Yes, delete
                  </button>
                  <button onClick={() => setDeleteConfirm(false)} className="flex-1 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm font-semibold hover:bg-gray-200">
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Tailored CV text */}
        <div className="lg:col-span-2 space-y-6">
          {/* Rewrites summary */}
          {rewrites.length > 0 && (
            <div className="card p-5">
              <h3 className="font-bold text-navy mb-4">Applied Rewrites ({acceptedCount} accepted)</h3>
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {rewrites.map(r => (
                  <div
                    key={r.id}
                    className={`rounded-xl p-3 text-sm ${r.accepted ? 'bg-green-50 border border-green-100' : 'bg-gray-50 border border-gray-100 opacity-60'}`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs font-bold ${r.accepted ? 'text-green-600' : 'text-gray-400'}`}>
                        {r.accepted ? '✓ Accepted' : '✗ Rejected'}
                      </span>
                    </div>
                    {r.accepted ? (
                      <p className="text-gray-700 leading-relaxed">{r.suggested_text}</p>
                    ) : (
                      <p className="text-gray-400 line-through leading-relaxed">{r.suggested_text}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Final CV text */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-navy">Tailored CV Text</h3>
              <button
                onClick={handleExportText}
                className="text-sm text-pink font-semibold hover:underline"
              >
                Copy text
              </button>
            </div>
            <pre className="bg-gray-50 rounded-xl p-5 text-xs text-gray-700 font-mono whitespace-pre-wrap leading-relaxed max-h-[600px] overflow-y-auto">
              {tailoredCV}
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}
