import { api } from '../api';
import { amount, count, money } from '../format';
import { useList } from '../useList';

/** Excel runs cells that start with these as formulas, so they get a leading quote. */
const cell = (value) => {
  const text = String(value ?? '');
  return `"${(/^[=+\-@\t]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
};

async function download() {
  const sales = await api.get('sales/');
  const rows = [
    ['Sale', 'Date', 'Items', 'Payment', 'Customer', 'Total (KES)', 'Profit (KES)'],
    ...sales.map((s) => [
      s.id, new Date(s.date).toLocaleString('en-GB'), s.sale_items.map((l) => `${l.name} x ${l.quantity}`).join('; '),
      s.payment_type === 'CREDIT' ? 'Credit' : 'Cash', s.customer_name, s.total, s.total_profit,
    ]),
  ];
  const url = URL.createObjectURL(new Blob(['\ufeff', rows.map((row) => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
  Object.assign(document.createElement('a'), { href: url, download: 'sales.csv' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Reports() {
  const { data, error } = useList('reports/summary/', null);
  if (error) return <p className="error" role="alert">{error}</p>;
  if (!data) return <p className="empty">Adding things up…</p>;
  const top = Math.max(1, ...data.days.map((d) => Number(d.total)));
  const weekTotal = data.days.reduce((sum, d) => sum + Number(d.total), 0);
  const name = (day) => new Date(`${day}T12:00`).toLocaleDateString('en-GB', { weekday: 'short' });

  return (
    <>
      <div className="heading"><h1>Reports</h1><button onClick={download}>Download sales (CSV)</button></div>
      <div className="summary">
        <div className="panel today">
          <h2>Today</h2>
          <p className="big">{money(data.today.total)}</p>
          <p>{count(data.today.sales, 'sale')}, {money(data.today.profit)} profit</p>
        </div>
        <dl className="panel facts">
          <div><dt>Owed to you</dt><dd>{money(data.credit_outstanding)}</dd></div>
          <div><dt>Items running low</dt><dd>{data.low_stock} of {data.items}</dd></div>
          <div><dt>Customers</dt><dd>{data.customers}</dd></div>
        </dl>
      </div>
      <figure className="panel week">
        <figcaption><h2>Last seven days</h2><span>{money(weekTotal)}</span></figcaption>
        <ol>
          {data.days.map((d) => (
            <li key={d.day}>
              <span className="week-value">{amount(d.total)}</span>
              <span className="week-bar" style={{ height: `${(Number(d.total) / top) * 100}%` }} />
              <span className="week-day">{name(d.day)}</span>
            </li>
          ))}
        </ol>
      </figure>
    </>
  );
}
