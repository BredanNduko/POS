import { useRef, useState } from 'react';
import { api } from '../api';
import { amount } from '../format';
import { useList } from '../useList';

const BLANK = { name: '', category: '', price: '', cost_price: '', quantity: '', low_stock_level: 5 };

export default function Inventory() {
  const { data: items, error: loadError, loading, reload } = useList('items/');
  const [query, setQuery] = useState('');
  const [onlyLow, setOnlyLow] = useState(false);
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const dialog = useRef(null);

  const open = (item) => { setError(''); setForm(item); dialog.current.showModal(); };
  const close = () => dialog.current.close();
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const isLow = (item) => item.quantity <= item.low_stock_level;
  const shown = items.filter((it) => it.name.toLowerCase().includes(query.trim().toLowerCase()) && (!onlyLow || isLow(it)));

  async function run(action) {
    setError('');
    try {
      await action();
      close();
      reload();
    } catch (problem) {
      setError(problem.message);
    }
  }
  function submit(event) {
    event.preventDefault();
    const data = { ...form, cost_price: form.cost_price || 0, quantity: form.quantity || 0, low_stock_level: form.low_stock_level || 0 };
    run(() => (form.id ? api.put(`items/${form.id}/`, data) : api.post('items/', data)));
  }

  return (
    <>
      <div className="heading"><h1>Stock</h1><button onClick={() => open(BLANK)}>Add an item</button></div>
      <div className="filters">
        <input type="search" aria-label="Find an item" placeholder="Find an item" value={query} onChange={(e) => setQuery(e.target.value)} />
        <label className="check"><input type="checkbox" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} />Running low ({items.filter(isLow).length})</label>
      </div>
      {loadError && <p className="error" role="alert">{loadError}</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Item</th><th className="figure">Left</th><th className="figure">Price</th><th className="figure wide">Cost</th><th className="figure wide">Profit each</th><th><span className="hidden">Edit</span></th></tr></thead>
          <tbody>
            {shown.map((item) => (
              <tr key={item.id}>
                <td><strong>{item.name}</strong><small>{item.category}</small></td>
                <td className="figure">{isLow(item) ? <mark>{item.quantity}</mark> : item.quantity}</td>
                <td className="figure">{amount(item.price)}</td>
                <td className="figure wide">{amount(item.cost_price)}</td>
                <td className="figure wide">{amount(item.price - item.cost_price)}</td>
                <td><button className="plain" aria-label={`Edit ${item.name}`} onClick={() => open(item)}>Edit</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && !loadError && shown.length === 0 && <p className="empty">{items.length ? 'Nothing matches that.' : 'Nothing in stock yet. Add your first item.'}</p>}
      </div>

      <dialog ref={dialog} aria-label={form?.id ? 'Edit item' : 'Add an item'}>
        {form && (
          <form onSubmit={submit}>
            <h2>{form.id ? 'Edit item' : 'Add an item'}</h2>
            <label>Name<input value={form.name} onChange={set('name')} required maxLength={200} /></label>
            <label>Category<input value={form.category || ''} onChange={set('category')} maxLength={100} /></label>
            <div className="pair">
              <label>Price (KES)<input type="number" min="0" step="0.01" value={form.price} onChange={set('price')} required /></label>
              <label>What it costs you<input type="number" min="0" step="0.01" value={form.cost_price} onChange={set('cost_price')} /></label>
            </div>
            <div className="pair">
              <label>How many you have<input type="number" min="0" step="1" value={form.quantity} onChange={set('quantity')} required /></label>
              <label>Warn me at<input type="number" min="0" step="1" value={form.low_stock_level} onChange={set('low_stock_level')} /></label>
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            <div className="actions">
              <button>{form.id ? 'Save changes' : 'Add item'}</button>
              <button type="button" className="plain" onClick={close}>Cancel</button>
              {form.id && <button type="button" className="plain danger" onClick={() => window.confirm(`Delete ${form.name}?`) && run(() => api.remove(`items/${form.id}/`))}>Delete</button>}
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
