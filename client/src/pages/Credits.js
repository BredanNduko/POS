import React, { useEffect, useState } from 'react';
import axios from 'axios';

const FALLBACK_BASES = [
  '/api',
  'http://127.0.0.1:8000/api',
  'http://localhost:8000/api'
];

export default function Credits() {
  const [credits, setCredits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [payInputs, setPayInputs] = useState({});
  const [error, setError] = useState(null);
  const [basePrefix, setBasePrefix] = useState('/api');

  useEffect(() => {
    loadCredits();
  }, []);

  async function loadCredits() {
    setLoading(true);
    setError(null);
    for (let base of FALLBACK_BASES) {
      try {
        const instance = axios.create({ baseURL: base, timeout: 5000 });
        const res = await instance.get('/credits/');
        if (res && res.data) {
          setBasePrefix(base);
          setCredits(res.data);
          setLoading(false);
          return;
        }
      } catch (err) {}
    }
    setError('Failed to load credits. Check backend server.');
    setLoading(false);
  }

  function handleInputChange(id, value) {
    setPayInputs(prev => ({ ...prev, [id]: value }));
  }

  async function submitPayment(credit) {
    const raw = (payInputs[credit.id] ?? '').trim();
    const amount = parseFloat(raw);

    if (!raw || isNaN(amount) || amount <= 0) {
      alert('Enter a valid positive amount');
      return;
    }
    if (amount > credit.balance) {
      alert(`You cannot pay more than the balance: ${credit.balance.toFixed(2)}`);
      return;
    }

    try {
      const instance = axios.create({ baseURL: basePrefix, timeout: 5000 });
      await instance.post(`/credits/pay/${credit.id}/`, { amount });
      await loadCredits();
      setPayInputs(prev => ({ ...prev, [credit.id]: '' }));
    } catch (err) {
      console.error('Payment failed', err);
      alert('Payment failed. Check console.');
    }
  }

  if (loading) return <div style={{ padding: 20 }}>Loading credits...</div>;
  if (error) return <div style={{ padding: 20, color: 'red' }}>{error}</div>;

  const activeCredits = credits.filter(c => !c.cleared);
  const clearedCredits = credits.filter(c => c.cleared);

  const tableStyle = {
    width: '100%',
    borderCollapse: 'collapse',
    marginBottom: 30,
    boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
    borderRadius: 8,
    overflow: 'hidden'
  };

  const thStyle = {
    borderBottom: '2px solid #eee',
    background: '#f8f9fa',
    textAlign: 'left',
    padding: 10
  };

  const tdStyle = { padding: 10, borderBottom: '1px solid #f0f0f0' };

  return (
    <div style={{ padding: 20 }}>
      <h2 style={{ marginBottom: 20 }}>Credits</h2>

      {/* Active Credits */}
      <h3 style={{ color: '#d9534f' }}>Active Credits</h3>
      {activeCredits.length === 0 ? (
        <p style={{ color: '#28a745' }}>No active credits 🎉</p>
      ) : (
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={thStyle}>Customer</th>
              <th style={thStyle}>Sale</th>
              <th style={thStyle}>Owed</th>
              <th style={thStyle}>Paid</th>
              <th style={thStyle}>Balance</th>
              <th style={thStyle}>Action</th>
            </tr>
          </thead>
          <tbody>
            {activeCredits.map(c => (
              <tr key={c.id}>
                <td style={tdStyle}>{c.customer?.name ?? 'Customer'}</td>
                <td style={tdStyle}>{c.sale}</td>
                <td style={tdStyle}>{Number(c.amount_owed).toFixed(2)}</td>
                <td style={tdStyle}>{Number(c.amount_paid || 0).toFixed(2)}</td>
                <td style={{ ...tdStyle, fontWeight: 'bold', color: '#d9534f' }}>
                  {Number(c.balance).toFixed(2)}
                </td>
                <td style={tdStyle}>
                  <input
                    type="number"
                    min="0"
                    max={c.balance}
                    step="0.01"
                    placeholder="Amount"
                    value={payInputs[c.id] ?? ''}
                    onChange={e => handleInputChange(c.id, e.target.value)}
                    style={{ padding: 6, width: 100, marginRight: 8 }}
                  />
                  <button
                    onClick={() => submitPayment(c)}
                    disabled={!payInputs[c.id] || parseFloat(payInputs[c.id]) <= 0 || parseFloat(payInputs[c.id]) > c.balance}
                    style={{
                      padding: '6px 12px',
                      background: '#007bff',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 4,
                      cursor: 'pointer'
                    }}
                  >
                    Pay
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Cleared Credits */}
      <h3 style={{ color: '#28a745' }}>Cleared Credits</h3>
      {clearedCredits.length === 0 ? (
        <p style={{ color: '#888' }}>No cleared credits yet.</p>
      ) : (
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={thStyle}>Customer</th>
              <th style={thStyle}>Sale</th>
              <th style={thStyle}>Owed</th>
              <th style={thStyle}>Paid</th>
              <th style={thStyle}>Status</th>
            </tr>
          </thead>
          <tbody>
            {clearedCredits.map(c => (
              <tr key={c.id}>
                <td style={tdStyle}>{c.customer?.name ?? 'Customer'}</td>
                <td style={tdStyle}>{c.sale}</td>
                <td style={tdStyle}>{Number(c.amount_owed).toFixed(2)}</td>
                <td style={tdStyle}>{Number(c.amount_paid).toFixed(2)}</td>
                <td style={{ ...tdStyle, color: '#28a745', fontWeight: 'bold' }}>Cleared</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
