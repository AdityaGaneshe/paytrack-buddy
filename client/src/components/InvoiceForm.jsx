import { useState } from 'react';
import { getErrorMessage } from '../services/api';
import { toDateInput } from '../utils/format';

const today = () => new Date().toISOString().slice(0, 10);

function InvoiceForm({ initial, clients, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    client: initial?.client?._id ?? '',
    invoiceNumber: initial?.invoiceNumber ?? '',
    amount: initial?.amount ?? '',
    issueDate: initial ? toDateInput(initial.issueDate) : today(),
    dueDate: initial ? toDateInput(initial.dueDate) : '',
    notes: initial?.notes ?? '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSubmit(form);
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <form className="form-card" onSubmit={handleSubmit}>
      <h2>{initial ? 'Edit invoice' : 'Add invoice'}</h2>
      {error && <p className="error">{error}</p>}

      <div className="form-grid">
        <label className="field">
          Client
          <select name="client" value={form.client} onChange={handleChange} required>
            <option value="">Select a client</option>
            {clients.map((client) => (
              <option key={client._id} value={client._id}>
                {client.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Invoice number
          <input
            name="invoiceNumber"
            value={form.invoiceNumber}
            onChange={handleChange}
            placeholder="INV-001"
            required
          />
        </label>
        <label className="field">
          Amount
          <input
            name="amount"
            type="number"
            step="0.01"
            min="0.01"
            value={form.amount}
            onChange={handleChange}
            required
          />
        </label>
        <label className="field">
          Issue date
          <input
            name="issueDate"
            type="date"
            value={form.issueDate}
            onChange={handleChange}
            required
          />
        </label>
        <label className="field">
          Due date
          <input
            name="dueDate"
            type="date"
            min={form.issueDate}
            value={form.dueDate}
            onChange={handleChange}
            required
          />
        </label>
        <label className="field field-wide">
          Notes (optional)
          <textarea
            name="notes"
            rows={2}
            maxLength={300}
            value={form.notes}
            onChange={handleChange}
          />
        </label>
      </div>

      <div className="form-actions">
        <button className="btn btn-primary" type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save'}
        </button>
        <button className="btn" type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export default InvoiceForm;