import React, { useEffect, useState } from 'react';
import axios from 'axios';

/*
  New Credits page
  - Attempts to fetch /api/credits/ (relative). If that fails, retries with http://127.0.0.1:8000/api/credits/
  - Shows list of credits with payments history
  - Allows partial payments: posts to /api/credits/pay/{id}/ (relative) with { amount }
  - Provides clear error messages and optimistic refresh
*/

const FALLBACK_BASES = [
  '/api',
  'http://127.0.0.1:8000/api',
  'http://localhost:8000/api'
];

export default function Credits() {
  const [credits, setCredits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [payInputs, setPayInputs] = useState({}); // {creditId: amountString}
  const [error, setError] = useState(null);
  const [basePrefix, setBasePrefix] = useState('/api'); // chosen working base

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
      } catch (err) {
        // continue to next base
      }
    }
    try {
      const res = await axios.get('/api/credits/');
      setBasePrefix('/api');
      setCredits(res.data);
      setLoading(false);
      return;
    } catch (err) {
      console.error('All attempts failed to fetch credits', err);
      setError('Failed to load credits. Check backend server and CORS. See console for details.');
      setLoading(false);
    }
  }

  function handleInputChange(id, value) {
    setPayInputs(prev => ({ ...prev, [id]: value }));
  }

  async function submitPayment(credit) {
    const raw = (payInputs[credit.id] ?? '').toString().trim();
    if (raw.length === 0) {
      alert('Enter an amount to pay');
      return;
    }
    const amount = parseFloat(raw);
    if (isNaN(amount) || amount <= 0) {
      alert('Enter a valid positive number');
      return;
    }
    if (amount > (parseFloat(credit.balance) + 0.0001)) {
      if (!window.confirm(`This will overpay the balance by ${(amount - credit.balance).toFixed(2)}. Continue?`)) {
        return;
      }
    }
    try {
      const instance = axios.create({ baseURL: basePrefix, timeout: 5000 });
      const res = await instance.post(`/credits/pay/${credit.id}/`, { amount });
      if (res && (res.status === 200 || res.status === 201)) {
        await loadCredits();
        setPayInputs(prev => ({ ...prev, [credit.id]: '' }));
        return;
      }
      await loadCredits();
    } catch (err) {
      console.error('Payment failed', err);
      if (basePrefix !== 'http://127.0.0.1:8000/api') {
        try {
          const fallback = axios.create({ baseURL: 'http://127.0.0.1:8000/api', timeout: 5000 });
          await fallback.post(`/credits/pay/${credit.id}/`, { amount });
          await loadCredits();
          setPayInputs(prev => ({ ...prev, [credit.id]: '' }));
          return;
        } catch (e2) {
          console.error('Fallback payment also failed', e2);
        }
      }
      alert('Payment failed. See console for details.');
    }
  }

  if (loading) return <div style={{padding:20}}>Loading credits...</div>;
  if (error) return <div style={{padding:20,color:'red'}}>{error}</div>;

  return (
    <div style={{padding:20}}>
      <h2>Credits</h2>
      <p style={{color:'#666'}}>Connected base: {basePrefix}</p>
      <table style={{width:'100%',borderCollapse:'collapse'}}>
        <thead>
          <tr>
            <th style={{borderBottom:'1px solid #ddd',textAlign:'left',padding:8}}>Customer</th>
            <th style={{borderBottom:'1px solid #ddd',textAlign:'left',padding:8}}>Sale</th>
            <th style={{borderBottom:'1px solid #ddd',textAlign:'right',padding:8}}>Owed</th>
            <th style={{borderBottom:'1px solid #ddd',textAlign:'right',padding:8}}>Paid</th>
            <th style={{borderBottom:'1px solid #ddd',textAlign:'right',padding:8}}>Balance</th>
            <th style={{borderBottom:'1px solid #ddd',textAlign:'center',padding:8}}>Actions</th>
            <th style={{borderBottom:'1px solid #ddd',textAlign:'left',padding:8}}>Payments</th>
          </tr>
        </thead>
        <tbody>
          {credits.map(c => (
            <tr key={c.id}>
              <td style={{padding:8}}>{c.customer?.name ?? (c.customer ?? 'Customer')}</td>
              <td style={{padding:8}}>{c.sale}</td>
              <td style={{padding:8,textAlign:'right'}}>{Number(c.amount_owed).toFixed(2)}</td>
              <td style={{padding:8,textAlign:'right'}}>{Number(c.amount_paid ?? 0).toFixed(2)}</td>
              <td style={{padding:8,textAlign:'right'}}>{Number(c.balance ?? (c.amount_owed - (c.amount_paid||0))).toFixed(2)}</td>
              <td style={{padding:8,textAlign:'center'}}>
                {c.cleared ? <span style={{color:'green'}}>Cleared</span> :
                  <div style={{display:'flex',gap:8,alignItems:'center',justifyContent:'center'}}>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Amount"
                      value={payInputs[c.id] ?? ''}
                      onChange={(e) => handleInputChange(c.id, e.target.value)}
                      style={{padding:6,width:120}}
                    />
                    <button onClick={() => submitPayment(c)} style={{padding:'6px 10px'}}>Pay</button>
                  </div>
                }
              </td>
              <td style={{padding:8}}>
                {Array.isArray(c.payments) && c.payments.length > 0 ? (
                  <ul style={{margin:0,paddingLeft:14}}>
                    {c.payments.map(p => (
                      <li key={p.id}>{Number(p.amount).toFixed(2)} — {new Date(p.date).toLocaleString()}</li>
                    ))}
                  </ul>
                ) : (
                  <span style={{color:'#888'}}>No payments</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
