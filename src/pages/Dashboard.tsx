import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { db } from '../lib/db'
import { useAuth } from '../contexts/AuthContext'
import type { ApplicationWithDetails, ApplicationStatus } from '../types/database'
import ScoreBadge from '../components/ScoreBadge'

const STATUS_OPTIONS: ApplicationStatus[] = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected']
const ALL = 'All'

export default function Dashboard() {
  const { user } = useAuth()
  const [applications, setApplications] = useState<ApplicationWithDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>(ALL)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchApplications()
  }, [user])

  const fetchApplications = async () => {
    if (!user) return
    setLoading(true)
    const { data, error } = await db
      .from('applications')
      .select('*, job:jobs(*), cv:cvs(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      setError(error.message)
    } else {
      setApplications((data as ApplicationWithDetails[]) || [])
    }
    setLoading(false)
  }

  const handleStatusChange = async (appId: string, newStatus: ApplicationStatus) => {
    const { error } = await db
      .from('applications')
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq('id', appId)

    if (!error) {
      setApplications(prev =>
        prev.map(a => (a.id === appId ? { ...a, status: newStatus } : a))
      )
    }
  }

  const filtered = filter === ALL
    ? applications
    : applications.filter(a => a.status === filter)

  const counts = STATUS_OPTIONS.reduce((acc, s) => {
    acc[s] = applications.filter(a => a.status === s).length
    return acc
  }, {} as Record<string, number>)

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-pink border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-500">Loading your applications…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-navy">Your Applications</h1>
          <p className="text-gray-500 mt-1">{applications.length} total application{applications.length !== 1 ? 's' : ''}</p>
        </div>
        <Link to="/new" className="btn-primary">
          + New Tailoring Session
        </Link>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 mb-6 text-sm">
          {error}
        </div>
      )}

      {/* Stats bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-8">
        {STATUS_OPTIONS.map(s => (
          <div
            key={s}
            onClick={() => setFilter(filter === s ? ALL : s)}
            className={`card p-4 cursor-pointer transition-all hover:shadow-md ${
              filter === s ? 'border-pink ring-2 ring-pink/30' : ''
            }`}
          >
            <div className="text-2xl font-extrabold text-navy">{counts[s] || 0}</div>
            <div className="text-sm text-gray-500 mt-1">{s}</div>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => setFilter(ALL)}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
            filter === ALL ? 'bg-navy text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-navy'
          }`}
        >
          All ({applications.length})
        </button>
        {STATUS_OPTIONS.map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              filter === s ? 'bg-navy text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-navy'
            }`}
          >
            {s} ({counts[s] || 0})
          </button>
        ))}
      </div>

      {/* Empty state */}
      {applications.length === 0 ? (
        <div className="card p-16 text-center">
          <div className="text-6xl mb-4">📋</div>
          <h2 className="text-2xl font-bold text-navy mb-2">No applications yet</h2>
          <p className="text-gray-500 mb-8 max-w-sm mx-auto">
            Start your first tailoring session — paste your CV and a job description to get a match score in seconds.
          </p>
          <Link to="/new" className="btn-primary">
            Start your first session →
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="text-4xl mb-3">🔍</div>
          <p className="text-gray-500">No applications with status "{filter}"</p>
          <button onClick={() => setFilter(ALL)} className="btn-ghost mt-3 text-pink">
            Clear filter
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(app => (
            <div key={app.id} className="card p-5 hover:shadow-md transition-shadow">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                {/* Score */}
                <ScoreBadge score={app.match_score} size="lg" />

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <Link
                    to={`/applications/${app.id}`}
                    className="font-bold text-navy text-lg hover:text-pink transition-colors truncate block"
                  >
                    {app.job?.title || 'Untitled role'}
                  </Link>
                  <p className="text-gray-500 text-sm">{app.job?.company}</p>
                  <p className="text-gray-400 text-xs mt-1">
                    {new Date(app.created_at).toLocaleDateString('en-PK', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                </div>

                {/* Status + actions */}
                <div className="flex items-center gap-3 flex-shrink-0">
                  <select
                    value={app.status}
                    onChange={e => handleStatusChange(app.id, e.target.value as ApplicationStatus)}
                    className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-pink text-navy font-medium"
                  >
                    {STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <Link
                    to={`/applications/${app.id}`}
                    className="text-sm text-pink font-semibold hover:underline whitespace-nowrap"
                  >
                    View →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
