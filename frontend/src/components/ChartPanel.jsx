export default function ChartPanel({ title, children }) {
  return (
    <div className="card chart-panel">
      <h3>{title}</h3>
      {children}
    </div>
  )
}
