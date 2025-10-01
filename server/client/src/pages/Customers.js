import React, {useEffect,useState} from 'react';
import { apiGet, apiPost } from '../api';
export default function Customers(){
  const [customers,setCustomers]=useState([]);
  const [q, setQ] = useState('');
  const [name, setName]=useState('');
  useEffect(()=>{ let mounted = true; apiGet('customers/').then(d=>{ if(mounted) setCustomers(d); }).catch(()=>{}); return ()=>{ mounted=false; }; },[]);
  async function add(){ try{ await apiPost('customers/', {name}); setName(''); setCustomers(await apiGet('customers/')); }catch(e){ alert('Failed to add customer'); } }
  return (<div>
    <h2>Customers</h2>
    <div className="card p-3 mb-3">
      <div className="row g-2">
        <div className="col-md-8"><input className="form-control" placeholder="Customer name" value={name} onChange={e=>setName(e.target.value)} /></div>
        <div className="col-md-4"><button className="btn btn-primary w-100" onClick={add}>Add Customer</button></div>
      </div>
    </div>
    <div className="mb-3"><input className="form-control" placeholder="Search customers..." value={q} onChange={e=>setQ(e.target.value)} /></div>
    <div className="card p-3">
      <ul className="list-group list-group-flush">
        {customers.filter(c=> c.name.toLowerCase().includes(q.toLowerCase())).map(c=>(<li key={c.id} className="list-group-item d-flex justify-content-between align-items-center">{c.name}<span className="text-muted small">{c.phone||''}</span></li>))}
      </ul>
    </div>
  </div>);
}
