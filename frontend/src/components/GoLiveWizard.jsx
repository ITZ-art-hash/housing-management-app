import { useState } from 'react'
import Modal from './Modal.jsx'
import { goLiveProperty } from '../api/properties.js'
import { apiErrorMessage } from '../api/errors.js'

const PAYMENT_METHODS = ['UPI', 'CARD', 'NETBANKING']

const formatPrice = (value) =>
  value === null || value === undefined
    ? '—'
    : Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

// Modal flow for publishing a property (simulated payment). {property, onClose, onSuccess}.
// Step 1 (review) calls goLiveProperty with no payment method — if the backend says no payment
// was required, it's already live and we jump straight to success. Otherwise a payment-method
// picker is shown, and submitting it calls goLiveProperty again with the chosen method.
export default function GoLiveWizard({ property, onClose, onSuccess }) {
  const [step, setStep] = useState('review') // 'review' | 'payment' | 'success'
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState('UPI')
  const [result, setResult] = useState(null)

  const handleContinue = async () => {
    setBusy(true)
    setError(null)
    try {
      const res = await goLiveProperty(property.id)
      if (!res.requiredPayment) {
        setResult(res)
        setStep('success')
      } else {
        setStep('payment')
      }
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to start the go-live process'))
    } finally {
      setBusy(false)
    }
  }

  const handlePay = async () => {
    setBusy(true)
    setError(null)
    try {
      const res = await goLiveProperty(property.id, paymentMethod)
      setResult(res)
      setStep('success')
    } catch (err) {
      setError(apiErrorMessage(err, 'Payment failed'))
    } finally {
      setBusy(false)
    }
  }

  const handleFinish = () => {
    onSuccess?.(result)
    onClose()
  }

  return (
    <Modal title="Go Live" onClose={onClose} maxWidth="480px">
      <div className="go-live-wizard">
        {step === 'review' && (
          <>
            <div className="details">
              <dt>Title</dt><dd>{property.title}</dd>
              <dt>Price</dt><dd>{formatPrice(property.price)}/mo</dd>
              <dt>City</dt><dd>{property.city}</dd>
              <dt>Status</dt><dd>{property.status}</dd>
            </div>
            <p className="muted">Publishing makes this property visible to tenants in search results.</p>
            {error && <p className="error">{error}</p>}
            <div className="form-actions">
              <button type="button" onClick={handleContinue} disabled={busy}>
                {busy ? 'Checking…' : 'Continue'}
              </button>
              <button type="button" className="secondary" onClick={onClose} disabled={busy}>Cancel</button>
            </div>
          </>
        )}

        {step === 'payment' && (
          <>
            <p className="muted">Demo payment — no real transaction occurs.</p>
            <label>
              Payment method
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </label>
            {error && <p className="error">{error}</p>}
            <div className="form-actions">
              <button type="button" onClick={handlePay} disabled={busy}>
                {busy ? 'Processing…' : 'Pay & Go Live'}
              </button>
              <button type="button" className="secondary" onClick={onClose} disabled={busy}>Cancel</button>
            </div>
          </>
        )}

        {step === 'success' && (
          <>
            <p className="badge ok">Property is now live!</p>
            {result?.payment && (
              <div className="details">
                <dt>Transaction ID</dt><dd>{result.payment.transactionId}</dd>
                <dt>Amount</dt><dd>{formatPrice(result.payment.amount)}</dd>
                <dt>Method</dt><dd>{result.payment.paymentMethod}</dd>
              </div>
            )}
            <p className="muted">Demo payment — no real transaction occurs.</p>
            <div className="form-actions">
              <button type="button" onClick={handleFinish}>Done</button>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
