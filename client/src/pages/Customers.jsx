import { useState } from 'react';
import { api } from '../api';
import { money } from '../format';
import { useList } from '../useList';

export default function Customers() {
  const customers = useList('customers/');
  const credits = useList('credits/');
  const [query, setQuery] = useState('');
  const [form, setForm] = useState({ name: '', phone: '' });
  const [error, setError] = useState('');
  const owed = (id) => credits.data.filter((c) => c.customer.id === id).reduce((sum, c) => sum + Number(c.balance), 0);
  const shown = customers.data.filter((c) => c.name.toLowerCase().includes(query.trim().toLowerCase()));

  async function add(event) {
    event.preventDefault();
    setError('');
    try {
      await api.post('customers/', form);
      setForm({ name: '', phone: '' });
      customers.reload();
    } catch (problem) {
      setError(problem.message);
    }
  }

  return (
    <>
      <div className="heading"><h1>Customers</h1></div>
      <form className="panel inline" onSubmit={add}>
        <label>Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={200} /></label>
        <label>Phone (optional)<input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} maxLength={50} /></label>
        <button>Add customer</button>
        {error && <p className="error" role="alert">{error}</p>}
      </form>
      <div className="filters"><input type="search" aria-label="Find a customer" placeholder="Find a customer" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
      {customers.error && <p className="error" role="alert">{customers.error}</p>}
      <ul className="rows">
        {shown.map((c) => (
          <li key={c.id}>
            <span><strong>{c.name}</strong><small>{c.phone || 'No phone number'}</small></span>
            <span className="figure">{owed(c.id) > 0 ? <mark>owes {money(owed(c.id))}</mark> : <small>nothing owed</small>}</span>
          </li>
        ))}
      </ul>
      {!customers.loading && !customers.error && shown.length === 0 && <p className="empty">{customers.data.length ? 'No one by that name.' : 'Add the people who buy from you on credit.'}</p>}
    </>
  );
}
