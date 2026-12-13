interface Props {
  score: number | null
  size?: 'sm' | 'lg'
}

export default function ScoreBadge({ score, size = 'sm' }: Props) {
  if (score === null || score === undefined) {
    return (
      <div className={`flex-shrink-0 rounded-2xl bg-gray-100 flex items-center justify-center ${
        size === 'lg' ? 'w-16 h-16' : 'w-12 h-12'
      }`}>
        <span className="text-gray-400 text-xs font-bold">N/A</span>
      </div>
    )
  }

  const color =
    score >= 75 ? 'bg-green-50 text-green-700 border-green-200' :
    score >= 50 ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
    'bg-red-50 text-red-600 border-red-200'

  return (
    <div className={`flex-shrink-0 rounded-2xl border-2 flex flex-col items-center justify-center ${color} ${
      size === 'lg' ? 'w-16 h-16' : 'w-12 h-12'
    }`}>
      <span className={`font-extrabold leading-none ${size === 'lg' ? 'text-2xl' : 'text-lg'}`}>
        {score}
      </span>
      {size === 'lg' && <span className="text-xs opacity-70 font-medium">/ 100</span>}
    </div>
  )
}
