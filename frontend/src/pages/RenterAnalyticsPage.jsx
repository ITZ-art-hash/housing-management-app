import { useEffect, useMemo, useState } from 'react'
import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  RadialBarChart, RadialBar, PolarAngleAxis,
} from 'recharts'
import {
  getRenterAnalyticsOverview, getRenterViewsTimeseries, getRenterInquiriesTimeseries, getRenterInquiriesByProperty,
} from '../api/analytics.js'
import { listReceivedInquiries } from '../api/inquiries.js'
import { apiErrorMessage } from '../api/errors.js'
import ChartPanel from '../components/ChartPanel.jsx'

const RANGE_PRESETS = [7, 30, 90]
// No dedicated response-time-distribution endpoint exists on the backend — this gauge is a
// best-effort client-side approximation (average response time across all received inquiries),
// scaled against a reasonable 48-hour ceiling, not a precise backend metric.
const MAX_GAUGE_HOURS = 48

export default function RenterAnalyticsPage() {
  const [rangeDays, setRangeDays] = useState(30)
  const [customDays, setCustomDays] = useState('')
  const [overview, setOverview] = useState(null)
  const [viewsSeries, setViewsSeries] = useState(null)
  const [inquiriesSeries, setInquiriesSeries] = useState(null)
  const [inquiriesByProperty, setInquiriesByProperty] = useState(null)
  const [avgResponseHours, setAvgResponseHours] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    setError(null)
    Promise.all([
      getRenterAnalyticsOverview(rangeDays),
      getRenterViewsTimeseries(rangeDays),
      getRenterInquiriesTimeseries(rangeDays),
      getRenterInquiriesByProperty(rangeDays),
    ])
      .then(([ov, views, inq, byProp]) => {
        setOverview(ov)
        setViewsSeries(views)
        setInquiriesSeries(inq)
        setInquiriesByProperty(byProp)
      })
      .catch((err) => setError(apiErrorMessage(err, 'Failed to load analytics')))
      .finally(() => setLoading(false))
  }, [rangeDays])

  // Response-time gauge is independent of the selected date range — computed once across all
  // received inquiries, per the approximation note above.
  useEffect(() => {
    listReceivedInquiries(0, 200)
      .then((data) => {
        const responded = data.content.filter((i) => i.status === 'RESPONDED' && i.respondedAt && i.createdDate)
        if (responded.length === 0) {
          setAvgResponseHours(null)
          return
        }
        const totalHours = responded.reduce((sum, i) => sum + (new Date(i.respondedAt) - new Date(i.createdDate)) / 3.6e6, 0)
        setAvgResponseHours(totalHours / responded.length)
      })
      .catch(() => {})
  }, [])

  const mergedTimeseries = useMemo(() => {
    if (!viewsSeries || !inquiriesSeries) return []
    const byDate = new Map(viewsSeries.map((v) => [v.date, { date: v.date, views: v.views, inquiries: 0 }]))
    inquiriesSeries.forEach((i) => {
      const existing = byDate.get(i.date) ?? { date: i.date, views: 0, inquiries: 0 }
      existing.inquiries = i.inquiries
      byDate.set(i.date, existing)
    })
    return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date))
  }, [viewsSeries, inquiriesSeries])

  const recommendations = useMemo(() => {
    if (!overview) return []
    const tips = []
    if (overview.responseRatePercent < 70) tips.push('Respond to inquiries within 24 hours — your response rate is below 70%.')
    if (overview.conversionRatePercent < 10) tips.push('Add more photos and a fuller description — your conversion rate is low.')
    if (overview.totalViews < 20) tips.push('Keep pricing competitive with similar listings to attract more views.')
    tips.push('Keep your listing details accurate and up to date to build tenant trust.')
    return tips.slice(0, 4)
  }, [overview])

  const gaugeData = avgResponseHours == null
    ? []
    : [{ name: 'Avg response time', value: Math.min(avgResponseHours, MAX_GAUGE_HOURS), fill: '#6b46c1' }]

  const handleCustomDaysSubmit = (e) => {
    e.preventDefault()
    const n = Number(customDays)
    if (n > 0) setRangeDays(n)
  }

  const handleExport = () => {
    const header = 'date,views,inquiries\n'
    const rows = mergedTimeseries.map((r) => `${r.date},${r.views},${r.inquiries}`).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `renter-analytics-${rangeDays}d.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="card">
      <div className="page-header">
        <h1>Analytics</h1>
        <button type="button" className="secondary" onClick={handleExport} disabled={mergedTimeseries.length === 0}>
          Export report (CSV)
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="row-actions renter-analytics-range">
        {RANGE_PRESETS.map((d) => (
          <button
            key={d}
            type="button"
            className={rangeDays === d ? '' : 'secondary'}
            onClick={() => { setRangeDays(d); setCustomDays('') }}
          >
            {d} days
          </button>
        ))}
        <form onSubmit={handleCustomDaysSubmit} className="renter-analytics-custom-range">
          <input
            type="number"
            min="1"
            value={customDays}
            onChange={(e) => setCustomDays(e.target.value)}
            placeholder="Custom days"
          />
          <button type="submit" className="secondary">Go</button>
        </form>
      </div>

      {loading && !overview && <p className="muted center">Loading analytics…</p>}

      {overview && (
        <section className="kpi-grid">
          <div className="kpi-card"><div className="kpi-label">Total Views</div><div className="kpi-value">{overview.totalViews}</div></div>
          <div className="kpi-card"><div className="kpi-label">Total Inquiries</div><div className="kpi-value">{overview.totalInquiries}</div></div>
          <div className="kpi-card"><div className="kpi-label">Response Rate</div><div className="kpi-value">{overview.responseRatePercent}%</div></div>
          <div className="kpi-card"><div className="kpi-label">Conversion Rate</div><div className="kpi-value">{overview.conversionRatePercent}%</div></div>
        </section>
      )}

      <div className="grid-cards analytics-grid">
        <ChartPanel title="Inquiries by property">
          {inquiriesByProperty && (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={inquiriesByProperty}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="propertyTitle" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="inquiryCount" fill="#6b46c1" name="Inquiries" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
          {inquiriesByProperty && inquiriesByProperty.length === 0 && <p className="muted center">No inquiries in this range.</p>}
        </ChartPanel>

        <ChartPanel title="Views over time">
          {mergedTimeseries.length > 0 && (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={mergedTimeseries}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="views" stroke="#6b46c1" strokeWidth={2} dot={false} name="Views" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartPanel>

        <ChartPanel title="Inquiries over time">
          {mergedTimeseries.length > 0 && (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={mergedTimeseries}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="inquiries" fill="#9f7aea" name="Inquiries" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartPanel>

        <ChartPanel title="Avg. response time (approximate)">
          {avgResponseHours == null ? (
            <p className="muted center">No responded inquiries yet.</p>
          ) : (
            <div className="renter-analytics-gauge">
              <ResponsiveContainer width="100%" height={220}>
                <RadialBarChart
                  innerRadius="70%"
                  outerRadius="100%"
                  data={gaugeData}
                  startAngle={90}
                  endAngle={-270}
                >
                  <PolarAngleAxis type="number" domain={[0, MAX_GAUGE_HOURS]} angleAxisId={0} tick={false} />
                  <RadialBar background dataKey="value" cornerRadius={8} />
                </RadialBarChart>
              </ResponsiveContainer>
              <p className="renter-analytics-gauge-value">{avgResponseHours.toFixed(1)}h <span className="muted">(of {MAX_GAUGE_HOURS}h shown)</span></p>
            </div>
          )}
        </ChartPanel>
      </div>

      <div className="card">
        <h3>Recommendations for improving your listings</h3>
        <ul>
          {recommendations.map((tip, i) => <li key={i}>{tip}</li>)}
        </ul>
      </div>
    </div>
  )
}
