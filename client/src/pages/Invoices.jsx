import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import InvoiceForm from '../components/InvoiceForm';
import ReminderModal from '../components/ReminderModal';
import { getClients } from '../services/clientService';
import {
  getInvoices,
  createInvoice,
  updateInvoice,
  markInvoicePaid,
  deleteInvoice,
} from '../services/invoiceService';
import { getErrorMessage } from '../services/api';
import { formatDate, formatMoney } from '../utils/format';

function Invoices() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') || '';
  const clientFilter = searchParams.get('client') || '';

  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [reminderFor, setReminderFor] = useState(null);

  // Filters live in the URL, so they survive a refresh and can be linked to
  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const loadInvoices = useCallback(async () => {
    try {
      const params = {};
      if (status) params.status = status;
      if (clientFilter) params.client = clientFilter;
      setInvoices(await getInvoices(params));
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [status, clientFilter]);

  useEffect(() => {
    const timer = setTimeout(loadInvoices, 0);
    return () => clearTimeout(timer);
  }, [loadInvoices]);

  useEffect(() => {
    getClients()
      .then(setClients)
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  const openAdd = () => {
    if (clients.length === 0) {
      setError('Add a client on the Clients page before creating an invoice.');
      return;
    }
    setError('');
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (invoice) => {
    setEditing(invoice);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  // If this throws, InvoiceForm catches it and shows the message
  const handleSave = async (data) => {
    if (editing) {
      await updateInvoice(editing._id, data);
    } else {
      await createInvoice(data);
    }
    closeForm();
    await loadInvoices();
  };

  const handlePay = async (invoice) => {
    if (!window.confirm(`Mark ${invoice.invoiceNumber} as paid?`)) return;
    try {
      await markInvoicePaid(invoice._id);
      await loadInvoices();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (invoice) => {
    if (!window.confirm(`Delete invoice ${invoice.invoiceNumber}?`)) return;
    try {
      await deleteInvoice(invoice._id);
      await loadInvoices();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const hasFilters = Boolean(status || clientFilter);

  return (
    <div>
      <div className="page-header">
        <h1>Invoices</h1>
        {!formOpen && (
          <button className="btn btn-primary" onClick={openAdd}>
            Add invoice
          </button>
        )}
      </div>

      {error && <p className="error">{error}</p>}

      {formOpen && (
        <InvoiceForm
          key={editing?._id ?? 'new'}
          initial={editing}
          clients={clients}
          onSubmit={handleSave}
          onCancel={closeForm}
        />
      )}

      <div className="filters">
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => updateFilter('status', e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="overdue">Overdue</option>
          <option value="paid">Paid</option>
        </select>
        <select
          aria-label="Filter by client"
          value={clientFilter}
          onChange={(e) => updateFilter('client', e.target.value)}
        >
          <option value="">All clients</option>
          {clients.map((client) => (
            <option key={client._id} value={client._id}>
              {client.name}
            </option>
          ))}
        </select>
        {hasFilters && (
          <button className="btn" onClick={() => setSearchParams({})}>
            Clear filters
          </button>
        )}
      </div>

      {loading ? (
        <p className="muted">Loading...</p>
      ) : (
        <div className="table-wrap">
          {invoices.length === 0 ? (
            <p className="empty">
              {hasFilters ? 'No invoices match these filters.' : 'No invoices yet.'}
            </p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Client</th>
                  <th className="num">Amount</th>
                  <th>Issued</th>
                  <th>Due</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice._id}>
                    <td>{invoice.invoiceNumber}</td>
                    <td>{invoice.client?.name ?? '-'}</td>
                    <td className="num">{formatMoney(invoice.amount)}</td>
                    <td>{formatDate(invoice.issueDate)}</td>
                    <td>{formatDate(invoice.dueDate)}</td>
                    <td>
                      <span className={`badge badge-${invoice.displayStatus}`}>
                        {invoice.displayStatus}
                      </span>
                    </td>
                    <td>
                      <div className="actions">
                        {invoice.displayStatus === 'overdue' && (
                          <button
                            className="btn btn-small"
                            onClick={() => setReminderFor(invoice)}
                          >
                            Reminder
                          </button>
                        )}
                        {invoice.status !== 'paid' && (
                          <button className="btn btn-small" onClick={() => handlePay(invoice)}>
                            Mark paid
                          </button>
                        )}
                        <button className="btn btn-small" onClick={() => openEdit(invoice)}>
                          Edit
                        </button>
                        <button
                          className="btn btn-small btn-danger"
                          onClick={() => handleDelete(invoice)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {reminderFor && (
        <ReminderModal invoice={reminderFor} onClose={() => setReminderFor(null)} />
      )}
    </div>
  );
}

export default Invoices;