import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getDashboard } from '../services/dashboardService';
import { getErrorMessage } from '../services/api';
import { formatMoney } from '../utils/format';

const CARDS = [
  { key: 'pending', label: 'Pending', status: 'pending' },
  { key: 'overdue', label: 'Overdue', status: 'overdue' },
  { key: 'collected', label: 'Collected', status: 'paid' },
];

function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getDashboard()
      .then(setData)
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1>Dashboard</h1>
      </div>

      {error && <p className="error">{error}</p>}
      {!data && !error && <p className="muted">Loading...</p>}

      {data && (
        <div className="cards">
          {CARDS.map(({ key, label, status }) => (
            <Link key={key} to={`/invoices?status=${status}`} className={`card card-${key}`}>
              <div className="card-label">{label}</div>
              <div className="card-total">{formatMoney(data[key].total)}</div>
              <div className="card-count">
                {data[key].count} {data[key].count === 1 ? 'invoice' : 'invoices'}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default Dashboard;