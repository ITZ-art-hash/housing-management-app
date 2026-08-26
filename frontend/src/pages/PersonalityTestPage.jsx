import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getMyTenantProfile, saveMyTenantProfile } from '../api/tenants.js'
import { apiErrorMessage } from '../api/errors.js'
import Toast from '../components/Toast.jsx'

// A short Big Five ("OCEAN") personality quiz used to compute a roommate/flatmate
// psychological-compatibility score. Two statements per trait, each answered on a 1-5
// Likert scale; the average is rescaled to a 0-100 trait score consumed by the backend's
// RoommateScoringEngine "personality" category.
const TRAITS = [
  {
    key: 'openness',
    label: 'Openness',
    blurb: 'Curiosity, creativity, and comfort with new experiences.',
    questions: [
      'I enjoy trying new foods, places, or activities I haven’t experienced before.',
      'I like discussing new ideas, even ones that challenge how I normally think.',
    ],
  },
  {
    key: 'conscientiousness',
    label: 'Conscientiousness',
    blurb: 'Organization, reliability, and follow-through on shared responsibilities.',
    questions: [
      'I keep my living space tidy and follow through on chores without reminders.',
      'I plan ahead (bills, groceries, chores) rather than dealing with things last-minute.',
    ],
  },
  {
    key: 'extraversion',
    label: 'Extraversion',
    blurb: 'Sociability and energy around other people at home.',
    questions: [
      'I enjoy having friends over or socializing in shared spaces.',
      'I feel energized, not drained, by spending time around roommates.',
    ],
  },
  {
    key: 'agreeableness',
    label: 'Agreeableness',
    blurb: 'Cooperativeness and consideration in shared living situations.',
    questions: [
      'I go out of my way to accommodate a roommate’s preferences.',
      'I stay calm and look for compromise when a household disagreement comes up.',
    ],
  },
  {
    key: 'neuroticism',
    label: 'Emotional sensitivity',
    blurb: 'How much everyday friction or stress affects your mood at home.',
    questions: [
      'Small household annoyances (noise, mess) tend to stick with me and affect my mood.',
      'I get anxious or on-edge when things at home feel unpredictable.',
    ],
  },
]

const LIKERT = [
  { value: 1, label: 'Strongly disagree' },
  { value: 2, label: 'Disagree' },
  { value: 3, label: 'Neutral' },
  { value: 4, label: 'Agree' },
  { value: 5, label: 'Strongly agree' },
]

const allQuestions = TRAITS.flatMap((trait) =>
  trait.questions.map((text, i) => ({ traitKey: trait.key, questionId: `${trait.key}-${i}`, text })))

const scoreLabel = (score) => {
  if (score >= 80) return 'Very high'
  if (score >= 60) return 'High'
  if (score >= 40) return 'Moderate'
  if (score >= 20) return 'Low'
  return 'Very low'
}

export default function PersonalityTestPage() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [needsProfile, setNeedsProfile] = useState(false)
  const [loading, setLoading] = useState(true)
  const [answers, setAnswers] = useState({})
  const [results, setResults] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    getMyTenantProfile()
      .then((p) => setProfile(p))
      .catch((err) => {
        if (err?.response?.status === 404) setNeedsProfile(true)
      })
      .finally(() => setLoading(false))
  }, [])

  const answeredCount = Object.keys(answers).length
  const isComplete = answeredCount === allQuestions.length

  const selectAnswer = (questionId, value) => {
    setAnswers((a) => ({ ...a, [questionId]: value }))
  }

  const computeResults = () => {
    const scores = {}
    TRAITS.forEach((trait) => {
      const values = trait.questions.map((_, i) => answers[`${trait.key}-${i}`])
      const avg = values.reduce((sum, v) => sum + v, 0) / values.length
      scores[trait.key] = Math.round(((avg - 1) / 4) * 100)
    })
    setResults(scores)
  }

  const saveResults = async () => {
    if (!profile) return
    setSaving(true)
    setError(null)
    try {
      const payload = {
        ...profile,
        personalityOpenness: results.openness,
        personalityConscientiousness: results.conscientiousness,
        personalityExtraversion: results.extraversion,
        personalityAgreeableness: results.agreeableness,
        personalityNeuroticism: results.neuroticism,
      }
      const updated = await saveMyTenantProfile(payload)
      setProfile(updated)
      setSaved(true)
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to save your personality results'))
    } finally {
      setSaving(false)
    }
  }

  const retake = () => {
    setAnswers({})
    setResults(null)
    setSaved(false)
  }

  if (loading) return <p className="muted center">Loading…</p>

  if (needsProfile) {
    return (
      <div className="card">
        <h1>Personality &amp; Psychology Compatibility Test</h1>
        <p className="muted">Set up your tenant profile first so we can attach your results to it.</p>
        <Link to="/tenant-profile"><button>Set up tenant profile</button></Link>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="page-header">
        <h1>Personality &amp; Psychology Compatibility Test</h1>
      </div>
      <p className="muted profile-intro">
        Answer a few short statements about how you live day-to-day. We use your results (alongside
        budget, cleanliness, and schedule preferences) to improve your roommate compatibility score.
      </p>

      {saved && <Toast message="Personality results saved to your profile." type="success" onClose={() => setSaved(false)} />}
      {error && <p className="error">{error}</p>}

      {!results && (
        <>
          {TRAITS.map((trait) => (
            <div key={trait.key} className="card profile-section personality-trait-block">
              <h3>{trait.label}</h3>
              <p className="muted">{trait.blurb}</p>
              {trait.questions.map((text, i) => {
                const questionId = `${trait.key}-${i}`
                return (
                  <div key={questionId} className="personality-question">
                    <p>{text}</p>
                    <div className="personality-likert" role="radiogroup" aria-label={text}>
                      {LIKERT.map((opt) => (
                        <label key={opt.value} className="personality-likert-option">
                          <input
                            type="radio"
                            name={questionId}
                            checked={answers[questionId] === opt.value}
                            onChange={() => selectAnswer(questionId, opt.value)}
                          />
                          <span>{opt.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          ))}

          <div className="form-actions">
            <button type="button" disabled={!isComplete} onClick={computeResults}>
              {isComplete ? 'See my results' : `Answer all questions (${answeredCount}/${allQuestions.length})`}
            </button>
          </div>
        </>
      )}

      {results && (
        <div className="card profile-section personality-results">
          <h3>Your results</h3>
          <div className="score-bars">
            {TRAITS.map((trait) => (
              <div key={trait.key} className="score-bar-row personality-score-row">
                <span className="score-bar-label">{trait.label}</span>
                <div className="score-bar">
                  <div className="score-bar-fill" style={{ width: `${results[trait.key]}%` }} />
                </div>
                <span className="score-bar-value">{results[trait.key]}/100</span>
              </div>
            ))}
          </div>
          <ul className="personality-results-summary">
            {TRAITS.map((trait) => (
              <li key={trait.key}>
                <strong>{trait.label}:</strong> {scoreLabel(results[trait.key])} ({results[trait.key]}/100)
              </li>
            ))}
          </ul>

          <div className="form-actions">
            <button type="button" onClick={saveResults} disabled={saving}>
              {saving ? 'Saving…' : 'Save to my profile'}
            </button>
            <button type="button" className="secondary" onClick={retake} disabled={saving}>Retake test</button>
            <button type="button" className="secondary" onClick={() => navigate('/roommates')} disabled={saving}>
              View roommate matches
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
