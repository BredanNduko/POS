import React, { useState, useEffect } from 'react';
import { apiGet, apiPost, apiPut, apiDelete } from '../api';

export default function Inventory() {
  const [items, setItems] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [query, setQuery] = useState('');
  const [form, setForm] = useState({ name: '', price: 0, cost_price: 0, quantity: 0 });

  // Fetch all items from backend
  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const data = await apiGet('items/');
      setItems(data);
    } catch (err) {
      console.error(err);
    }
  };

  // Add new or update existing
  const submitItem = async (e) => {
    e.preventDefault();
    try {
      if (selectedId) {
        // Update existing
        await apiPut(`items/${selectedId}/`, form);
      } else {
        // Add new item
        await apiPost('items/', form);
      }
      // Reset form and selection
      setForm({ name: '', price: 0, cost_price: 0, quantity: 0 });
      setSelectedId('');
      fetchItems();
    } catch (err) {
      alert('Failed to save item: ' + (err.message || err));
    }
  };

  // Delete an item
  const del = async (id) => {
    if (!window.confirm('Delete item?')) return;
    await apiDelete(`items/${id}/`);
    fetchItems();
  };

  return (
    <div>
      <h2>Inventory</h2>

      {/* Search box */}
      <input
        className="form-control mb-3"
        placeholder="Search items..."
        value={query}
        onChange={e => setQuery(e.target.value)}
      />

      {/* Form */}
      <div className="card p-3 my-3">
        <form className="row g-2" onSubmit={submitItem}>

          {/* Select existing or new */}
          <div className="col-md-5">
            <select
              className="form-select"
              value={selectedId}
              onChange={e => {
                const id = e.target.value;
                setSelectedId(id);
                if (id) {
                  const it = items.find(x => x.id === parseInt(id));
                  if (it) setForm({
                    name: it.name,
                    price: it.price,
                    cost_price: it.cost_price || 0,
                    quantity: it.quantity
                  });
                } else {
                  setForm({ name: '', price: 0, cost_price: 0, quantity: 0 });
                }
              }}
            >
              <option value=''>-- Add new item --</option>
              {items
                .filter(it => it.name.toLowerCase().includes(query.toLowerCase()))
                .map(it => (
                  <option key={it.id} value={it.id}>
                    {it.name} (Qty {it.quantity})
                  </option>
              ))}
            </select>
          </div>

          {/* Name input */}
          <div className="col-md-5">
            <input
              className="form-control"
              placeholder="Item Name"
              type="text"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              required
              disabled={selectedId !== ''} // optional: prevent changing name on update
            />
          </div>

          {/* Price */}
          <div className="col-md-2">
            <input
              className="form-control"
              placeholder="Price"
              type="number"
              value={form.price}
              onChange={e => setForm({ ...form, price: parseFloat(e.target.value) || 0 })}
              required
            />
          </div>

          {/* Cost */}
          <div className="col-md-2">
            <input
              className="form-control"
              placeholder="Cost"
              type="number"
              value={form.cost_price}
              onChange={e => setForm({ ...form, cost_price: parseFloat(e.target.value) || 0 })}
            />
          </div>

          {/* Quantity */}
          <div className="col-md-2">
            <input
              className="form-control"
              placeholder="Qty"
              type="number"
              value={form.quantity}
              onChange={e => setForm({ ...form, quantity: parseInt(e.target.value) || 0 })}
              required
            />
          </div>

          {/* Submit button */}
          <div className="col-md-1 text-end">
            <button className="btn btn-primary">{selectedId ? 'Update' : 'Add'}</button>
          </div>
        </form>
      </div>

      {/* Inventory table */}
      <div className="card p-3">
        <table className="table table-striped mb-0">
          <thead>
            <tr>
              <th>Name</th>
              <th>Price</th>
              <th>Cost</th>
              <th>Qty</th>
              <th>Low Stock</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items
              .filter(it => it.name.toLowerCase().includes(query.toLowerCase()))
              .map(it => (
                <tr key={it.id}>
                  <td>{it.name}</td>
                  <td>{it.price}</td>
                  <td>{it.cost_price ?? '-'}</td>
                  <td>{it.quantity}</td>
                  <td>
                    {it.quantity <= it.low_stock_level
                      ? <span className="badge bg-danger">Low</span>
                      : <span className="badge bg-success">OK</span>}
                  </td>
                  <td>
                    <button className="btn btn-sm btn-danger" onClick={() => del(it.id)}>Delete</button>
                  </td>
                </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
