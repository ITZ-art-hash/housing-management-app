import Modal from './Modal.jsx'

export default function ConfirmDialog({ title, message, confirmLabel = 'Confirm', danger, onConfirm, onCancel }) {
  return (
    <Modal title={title} onClose={onCancel} maxWidth="420px">
      <p>{message}</p>
      <div className="form-actions">
        <button type="button" className={danger ? 'danger' : ''} onClick={onConfirm}>{confirmLabel}</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      </div>
    </Modal>
  )
}
