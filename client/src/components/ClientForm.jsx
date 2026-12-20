import { useState } from 'react';
import { getErrorMessage } from '../services/api';

function ClientForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    name: initial?.name ?? '',
    email: initial?.email ?? '',
    phone: initial?.phone ?? '',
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
      <h2>{initial ? 'Edit client' : 'Add client'}</h2>
      {error && <p className="error">{error}</p>}

      <div className="form-grid">
        <label className="field">
          Name
          <input name="name" value={form.name} onChange={handleChange} maxLength={100} required />
        </label>
        <label className="field">
          Email
          <input name="email" type="email" value={form.email} onChange={handleChange} required />
        </label>
        <label className="field">
          Phone (optional)
          <input name="phone" value={form.phone} onChange={handleChange} />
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

export default ClientForm;