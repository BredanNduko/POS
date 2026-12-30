import { useState } from 'react';
import { api } from '../api';
import { amount, dateTime, money } from '../format';
import { useList } from '../useList';

function Debt({ credit, onPaid }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  async function pay(event) {
    event.preventDefault();
    setError('');
    try {
      await api.post(`credits/${credit.id}/pay/`, { amount: Number(value) });
      setValue('');
      onPaid();
    } catch (problem) {
      setError(problem.message);
    }
  }
  return (
    <li className="panel debt">
      <h2>{credit.customer.name}</h2>
      <p className="owes"><small>still owes</small>{money(credit.balance)}</p>
      <progress max={credit.amount_owed} value={credit.amount_paid} aria-label="Paid so far" />
      <p><small>{amount(credit.amount_paid)} of {amount(credit.amount_owed)} paid. Sale {credit.sale}, {dateTime(credit.date)}</small></p>
      <form onSubmit={pay}>
        <input type="number" min="1" max={credit.balance} step="0.01" placeholder="Amount paid" aria-label={`Amount ${credit.customer.name} paid`} value={value} onChange={(e) => setValue(e.target.value)} required />
        <button type="button" className="plain" onClick={() => setValue(String(credit.balance))}>All of it</button>
        <button>Record</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
    </li>
  );
}

export default function Credits() {
  const { data: credits, error, loading, reload } = useList('credits/');
  const open = credits.filter((c) => !c.cleared);
  const cleared = credits.filter((c) => c.cleared);
  return (
    <>
      <div className="heading"><h1>Credit</h1>{open.length > 0 && <p>{money(open.reduce((sum, c) => sum + Number(c.balance), 0))} owed to you</p>}</div>
      {error && <p className="error" role="alert">{error}</p>}
      <ul className="debts">{open.map((c) => <Debt key={c.id} credit={c} onPaid={reload} />)}</ul>
      {!loading && !error && open.length === 0 && <p className="empty">No one owes you anything.</p>}
      {cleared.length > 0 && (
        <>
          <h2>Paid off</h2>
          <ul className="rows">
            {cleared.map((c) => (
              <li key={c.id}><span><strong>{c.customer.name}</strong><small>Sale {c.sale}, {dateTime(c.date)}</small></span><span className="figure">{amount(c.amount_owed)}</span></li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
