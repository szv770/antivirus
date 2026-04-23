export default function Loading() {
  return (
    <div className="flex flex-col h-full">
      <div
        className="h-11 flex items-center gap-2 px-4 flex-shrink-0"
        style={{ borderBottom: '0.5px solid var(--border)', background: 'var(--bg-2)' }}
      >
        <div className="h-5 w-16 rounded" style={{ background: 'var(--bg-3)' }} />
        <div className="h-6 w-44 rounded" style={{ background: 'var(--bg-3)' }} />
        <div className="h-6 w-24 rounded" style={{ background: 'var(--bg-3)' }} />
        <div className="flex-1" />
        <div className="h-6 w-24 rounded" style={{ background: 'var(--bg-3)' }} />
        <div className="h-6 w-24 rounded" style={{ background: 'var(--bg-3)' }} />
      </div>
      <div
        className="h-8 flex items-center flex-shrink-0"
        style={{ borderBottom: '0.5px solid var(--border)', background: 'var(--bg-2)' }}
      >
        {[32, 72, 148, 148, 72, 72].map((w, i) => (
          <div key={i} className="px-3 flex-shrink-0" style={{ width: w }}>
            <div className="h-2.5 rounded w-3/4" style={{ background: 'var(--bg-3)' }} />
          </div>
        ))}
      </div>
      {Array.from({ length: 12 }).map((_, i) => (
        <div
          key={i}
          className="h-9 flex items-center flex-shrink-0"
          style={{ borderBottom: '0.5px solid var(--border)', opacity: 1 - i * 0.06 }}
        >
          {[32, 72, 148, 148, 72, 72].map((w, j) => (
            <div key={j} className="px-3 flex-shrink-0" style={{ width: w }}>
              <div className="h-2.5 rounded" style={{ background: 'var(--bg-3)', width: j === 0 ? 14 : '70%' }} />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
