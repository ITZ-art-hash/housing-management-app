// Backend timestamps arrive ISO-8601 with offset already converted to this
// browser's zone (X-Timezone header). Display date only — no time-of-day.
export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString() : '—'
