import { useCallback, useEffect, useState } from 'react';
import ClientForm from '../components/ClientForm';
import {
  getClients,
  createClient,
  updateClient,
  deleteClient,
} from '../services/clientService';
import { getErrorMessage } from '../services/api';

function Clients() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const loadClients = useCallback(async () => {
    try {
      setClients(await getClients());
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(loadClients, 0);
    return () => clearTimeout(timer);
  }, [loadClients]);

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (client) => {
    setEditing(client);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  // If this throws, ClientForm catches it and shows the message
  const handleSave = async (data) => {
    if (editing) {
      await updateClient(editing._id, data);
    } else {
      await createClient(data);
    }
    closeForm();
    await loadClients();
  };

  const handleDelete = async (client) => {
    if (!window.confirm(`Delete ${client.name}?`)) return;
    try {
      await deleteClient(client._id);
      await loadClients();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Clients</h1>
        {!formOpen && (
          <button className="btn btn-primary" onClick={openAdd}>
            Add client
          </button>
        )}
      </div>

      {error && <p className="error">{error}</p>}

      {formOpen && (
        <ClientForm
          key={editing?._id ?? 'new'}
          initial={editing}
          onSubmit={handleSave}
          onCancel={closeForm}
        />
      )}

      {loading ? (
        <p className="muted">Loading...</p>
      ) : (
        <div className="table-wrap">
          {clients.length === 0 ? (
            <p className="empty">No clients yet. Add your first client to get started.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((client) => (
                  <tr key={client._id}>
                    <td>{client.name}</td>
                    <td>{client.email}</td>
                    <td>{client.phone || '-'}</td>
                    <td>
                      <div className="actions">
                        <button className="btn btn-small" onClick={() => openEdit(client)}>
                          Edit
                        </button>
                        <button
                          className="btn btn-small btn-danger"
                          onClick={() => handleDelete(client)}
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
    </div>
  );
}

export default Clients;