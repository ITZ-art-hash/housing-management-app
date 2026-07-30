import { useEffect, useState } from 'react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts'
import {
  getAvgPriceByRange, getOccupancyByBedrooms, getConditionPriceCorrelation, getTopDemandedFeatures,
} from '../api/analytics.js'
import { apiErrorMessage } from '../api/errors.js'
import ChartPanel from '../components/ChartPanel.jsx'

const STATUS_COLORS = { AVAILABLE: '#6b46c1', RENTED: '#9f7aea', SOLD: '#d6bcfa' }

const pivotOccupancy = (rows) => {
  const byBedrooms = new Map()
  for (const row of rows) {
    const entry = byBedrooms.get(row.bedrooms) ?? { bedrooms: row.bedrooms }
    entry[row.status] = row.propertyCount
    byBedrooms.set(row.bedrooms, entry)
  }
  return [...byBedrooms.values()].sort((a, b) => a.bedrooms - b.bedrooms)
}

export default function AnalyticsDashboard() {
  const [avgPriceByRange, setAvgPriceByRange] = useState(null)
  const [occupancyByBedrooms, setOccupancyByBedrooms] = useState(null)
  const [conditionCorrelation, setConditionCorrelation] = useState(null)
  const [topFeatures, setTopFeatures] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    getAvgPriceByRange().then(setAvgPriceByRange).catch((err) => setError(apiErrorMessage(err)))
    getOccupancyByBedrooms().then((rows) => setOccupancyByBedrooms(pivotOccupancy(rows))).catch((err) => setError(apiErrorMessage(err)))
    getConditionPriceCorrelation().then(setConditionCorrelation).catch((err) => setError(apiErrorMessage(err)))
    getTopDemandedFeatures().then(setTopFeatures).catch((err) => setError(apiErrorMessage(err)))
  }, [])

  return (
    <div className="card">
      <div className="page-header">
        <h1>Analytics</h1>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="grid-cards analytics-grid">
        <ChartPanel title="Average price by range">
          {avgPriceByRange && (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={avgPriceByRange}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="priceRange" tick={{ fontSize: 11 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="avgPrice" fill="#2b6cb0" name="Avg price" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartPanel>

        <ChartPanel title="Occupancy by bedrooms">
          {occupancyByBedrooms && (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={occupancyByBedrooms}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="bedrooms" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                {Object.entries(STATUS_COLORS).map(([status, color]) => (
                  <Bar key={status} dataKey={status} stackId="occupancy" fill={color} name={status} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartPanel>

        <ChartPanel title="Condition vs. price correlation">
          {conditionCorrelation && (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={conditionCorrelation}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="conditionStatus" tick={{ fontSize: 11 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="avgPrice" fill="#276749" name="Avg price" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartPanel>

        <ChartPanel title="Top demanded features">
          {topFeatures && (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={topFeatures} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" allowDecimals={false} />
                <YAxis type="category" dataKey="feature" tick={{ fontSize: 11 }} width={150} />
                <Tooltip formatter={(value, _name, item) => [`${value} (${item.payload.value})`, 'Tenants']} />
                <Bar dataKey="tenantCount" fill="#c53030" name="Tenants" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartPanel>
      </div>
    </div>
  )
}
