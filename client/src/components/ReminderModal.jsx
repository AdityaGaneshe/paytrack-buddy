import { useEffect, useState } from 'react';
import { getReminder } from '../services/invoiceService';
import { getErrorMessage } from '../services/api';

function ReminderModal({ invoice, onClose }) {
  const [tone, setTone] = useState('friendly');
  const [reminder, setReminder] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  // Fetch the message again whenever the tone changes
  useEffect(() => {
    let cancelled = false;
    getReminder(invoice._id, tone)
      .then((res) => {
        if (!cancelled) {
          setReminder(res);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [invoice._id, tone]);

  // Close with the Escape key
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reminder.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy. Select the text and copy it manually.');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={`Reminder for ${invoice.invoiceNumber}`}
        onClick={(e) => e.stopPropagation()}
      >
        <h2>Reminder for {invoice.invoiceNumber}</h2>

        <div className="actions">
          <button
            className={`btn btn-small ${tone === 'friendly' ? 'btn-primary' : ''}`}
            onClick={() => {
              setReminder(null);
              setError('');
              setCopied(false);
              setTone('friendly');
            }}
          >
            Friendly
          </button>
          <button
            className={`btn btn-small ${tone === 'firm' ? 'btn-primary' : ''}`}
            onClick={() => {
              setReminder(null);
              setError('');
              setCopied(false);
              setTone('firm');
            }}
          >
            Firm
          </button>
        </div>

        {error && <p className="error">{error}</p>}
        {!reminder && !error && <p className="muted">Loading...</p>}
        {reminder && (
          <>
            <p className="muted">Overdue by {reminder.daysOverdue} day(s)</p>
            <pre className="reminder-text">{reminder.message}</pre>
          </>
        )}

        <div className="form-actions">
          <button className="btn btn-primary" onClick={handleCopy} disabled={!reminder}>
            {copied ? 'Copied!' : 'Copy message'}
          </button>
          <button className="btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default ReminderModal;