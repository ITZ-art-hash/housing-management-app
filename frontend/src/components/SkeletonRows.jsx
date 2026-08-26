// Animated shimmer placeholder rows shown in a <table> while data is loading (initial load
// or while a page/filter change is in flight), instead of a plain "Loading…" line.
export function SkeletonTableRows({ columns, rows = 5 }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="skeleton-row">
          {Array.from({ length: columns }).map((_, c) => (
            <td key={c}><span className="skeleton-block" /></td>
          ))}
        </tr>
      ))}
    </>
  )
}

// Card-list equivalent for the mobile/tablet breakpoint, where tables swap to record cards.
export function SkeletonCardList({ count = 5 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="record-card skeleton-card">
          <div className="record-card-header">
            <span className="skeleton-block skeleton-title" />
          </div>
          <div className="skeleton-block skeleton-line" />
          <div className="skeleton-block skeleton-line" />
          <div className="skeleton-block skeleton-line short" />
        </div>
      ))}
    </>
  )
}
