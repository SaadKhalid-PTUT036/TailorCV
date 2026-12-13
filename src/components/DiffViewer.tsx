import { diffWords } from 'diff'

interface Props {
  id: string
  original: string
  suggested: string
  accepted: boolean | null
  saving: boolean
  onAccept: () => void
  onReject: () => void
}

export default function DiffViewer({ original, suggested, accepted, saving, onAccept, onReject }: Props) {
  const parts = diffWords(original, suggested)

  const borderColor =
    accepted === true ? 'border-green-300' :
    accepted === false ? 'border-red-300' :
    'border-gray-200'

  const bgColor =
    accepted === true ? 'bg-green-50/50' :
    accepted === false ? 'bg-red-50/50' :
    'bg-white'

  return (
    <div className={`rounded-2xl border-2 ${borderColor} ${bgColor} overflow-hidden transition-colors`}>
      {/* Status banner */}
      {accepted !== null && (
        <div className={`px-5 py-2 text-sm font-semibold flex items-center gap-2 ${
          accepted ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
        }`}>
          {accepted ? '✓ Accepted' : '✗ Rejected'}
        </div>
      )}

      <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
        {/* Original */}
        <div>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Original</p>
          <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-700 leading-relaxed">
            {original}
          </div>
        </div>

        {/* Suggested with inline diff */}
        <div>
          <p className="text-xs font-bold text-pink uppercase tracking-wider mb-2">AI Suggestion</p>
          <div className="bg-white rounded-xl p-4 text-sm leading-relaxed border border-gray-100">
            {parts.map((part, i) => {
              if (part.added) {
                return (
                  <span key={i} className="bg-green-100 text-green-800 rounded px-0.5">
                    {part.value}
                  </span>
                )
              }
              if (part.removed) {
                return (
                  <span key={i} className="bg-red-100 text-red-700 line-through opacity-60">
                    {part.value}
                  </span>
                )
              }
              return <span key={i} className="text-gray-700">{part.value}</span>
            })}
          </div>
        </div>
      </div>

      {/* Action buttons */}
      {accepted === null && (
        <div className="px-5 pb-4 flex gap-3">
          <button
            onClick={onAccept}
            disabled={saving}
            className="flex-1 py-2.5 rounded-xl bg-green-600 text-white font-semibold text-sm hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {saving ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : '✓ Accept'}
          </button>
          <button
            onClick={onReject}
            disabled={saving}
            className="flex-1 py-2.5 rounded-xl bg-red-50 text-red-600 border border-red-200 font-semibold text-sm hover:bg-red-100 transition-colors disabled:opacity-50"
          >
            ✗ Reject
          </button>
        </div>
      )}
    </div>
  )
}
