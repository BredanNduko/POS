import { useMemo, useState } from 'react';
import { api } from '../api';
import { amount, count, dateTime, money } from '../format';
import { useList } from '../useList';

export default function Sales() {
  const items = useList('items/');
  const customers = useList('customers/');
  const sales = useList('sales/');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [cart, setCart] = useState({});
  const [payment, setPayment] = useState('CASH');
  const [customer, setCustomer] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);

  const categories = useMemo(() => [...new Set(items.data.map((it) => it.category).filter(Boolean))].sort(), [items.data]);
  const shown = items.data.filter(
    (it) => (!category || it.category === category) && it.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const lines = items.data.filter((it) => cart[it.id]).map((it) => ({ ...it, inCart: cart[it.id] }));
  const total = lines.reduce((sum, line) => sum + line.price * line.inCart, 0);
  const pieces = lines.reduce((sum, line) => sum + line.inCart, 0);

  function setQuantity(item, quantity) {
    setDone(null);
    setError('');
    setCart({ ...cart, [item.id]: Math.max(0, Math.min(item.quantity, quantity || 0)) });
  }

  async function checkout() {
    setError('');
    setBusy(true);
    try {
      const sale = await api.post('sales/', {
        payment_type: payment,
        customer: customer ? Number(customer) : null,
        sale_items: lines.map((line) => ({ item: line.id, quantity: line.inCart })),
      });
      setDone(sale);
      setCart({});
      setPayment('CASH');
      setCustomer('');
      await Promise.all([items.reload(), sales.reload()]);
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="till">
      <section aria-label="Shelf">
        <h1 className="hidden">Sell</h1>
        <div className="filters">
          <input type="search" aria-label="Find an item" placeholder="Find an item" value={query} onChange={(e) => setQuery(e.target.value)} />
          <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Everything</option>
            {categories.map((name) => <option key={name}>{name}</option>)}
          </select>
        </div>
        {items.error && <p className="error" role="alert">{items.error}</p>}
        <ul className="shelf">
          {shown.map((item) => {
            const left = item.quantity - (cart[item.id] || 0);
            return (
              <li key={item.id}>
                <button className="label" disabled={left <= 0} onClick={() => setQuantity(item, (cart[item.id] || 0) + 1)}>
                  <span className="label-name">{item.name}</span>
                  <span className="label-price"><small>KES</small>{amount(item.price)}</span>
                  <span className={left <= item.low_stock_level ? 'label-left low' : 'label-left'}>{left > 0 ? `${left} left` : 'None left'}</span>
                  {cart[item.id] > 0 && <span className="label-count" aria-label={`${cart[item.id]} in this sale`}>{cart[item.id]}</span>}
                </button>
              </li>
            );
          })}
        </ul>
        {!items.loading && !items.error && shown.length === 0 && (
          <p className="empty">{items.data.length ? 'Nothing on the shelf matches that.' : 'The shelf is empty. Add your first items under Stock.'}</p>
        )}
      </section>

      <section className="receipt" id="sale" aria-label="This sale">
        <h2>This sale</h2>
        {done && (
          <div className="done" role="status">
            <strong>Sale {done.id} recorded</strong>
            <span>{money(done.total)}{done.payment_type === 'CREDIT' ? `, on credit to ${done.customer_name}` : ', paid in cash'}</span>
          </div>
        )}
        {lines.length === 0 && !done && <p className="empty">Tap an item to add it.</p>}
        <ul>
          {lines.map((line) => (
            <li key={line.id}>
              <span className="line-name">{line.name}</span>
              <span className="stepper">
                <button className="plain" aria-label={`One less ${line.name}`} onClick={() => setQuantity(line, line.inCart - 1)}>−</button>
                <input inputMode="numeric" aria-label={`Quantity of ${line.name}`} value={line.inCart} onChange={(e) => setQuantity(line, parseInt(e.target.value, 10))} />
                <button className="plain" aria-label={`One more ${line.name}`} disabled={line.inCart >= line.quantity} onClick={() => setQuantity(line, line.inCart + 1)}>+</button>
              </span>
              <span className="line-total">{amount(line.price * line.inCart)}</span>
            </li>
          ))}
        </ul>
        {lines.length > 0 && (
          <>
            <p className="total"><span>Total</span><strong>{money(total)}</strong></p>
            <fieldset className="payment">
              <legend className="hidden">Payment</legend>
              {[['CASH', 'Cash'], ['CREDIT', 'On credit']].map(([value, label]) => (
                <label key={value}><input type="radio" name="payment" checked={payment === value} onChange={() => setPayment(value)} /><span>{label}</span></label>
              ))}
            </fieldset>
            {payment === 'CREDIT' && (
              <label>
                Who is buying?
                <select value={customer} onChange={(e) => setCustomer(e.target.value)}>
                  <option value="">Choose a customer</option>
                  {customers.data.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
            )}
            {error && <p className="error" role="alert">{error}</p>}
            <button onClick={checkout} disabled={busy}>{busy ? 'Recording…' : payment === 'CREDIT' ? 'Record credit sale' : 'Record cash sale'}</button>
          </>
        )}
      </section>

      {pieces > 0 && (
        <button className="jump" onClick={() => document.getElementById('sale').scrollIntoView({ behavior: 'smooth' })}>
          <span>{count(pieces, 'item')}</span><strong>{money(total)}</strong>
        </button>
      )}

      <section className="recent" aria-label="Recent sales">
        <h2>Recent sales</h2>
        <ul className="rows">
          {sales.data.slice(0, 8).map((sale) => (
            <li key={sale.id}>
              <span><strong>{sale.sale_items.map((line) => `${line.name} × ${line.quantity}`).join(', ')}</strong><small>{dateTime(sale.date)}{sale.payment_type === 'CREDIT' ? `, credit to ${sale.customer_name}` : ''}</small></span>
              <span className="figure">{amount(sale.total)}</span>
            </li>
          ))}
        </ul>
        {!sales.loading && sales.data.length === 0 && <p className="empty">Sales will be listed here.</p>}
      </section>
    </div>
  );
}
