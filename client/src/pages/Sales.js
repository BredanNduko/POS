import React, {useEffect,useState} from 'react';
import { apiGet, apiPost } from '../api';

export default function Sales(){
  const [items, setItems] = useState([]);
  const [cart, setCart] = useState([]);
  const [payment, setPayment] = useState('CASH');
  const [customerId, setCustomerId] = useState('');
  const [customers, setCustomers] = useState([]);
  const [recentSales, setRecentSales] = useState([]);

  useEffect(()=>{ let mounted=true;
    apiGet('items/').then(d=>{ if(mounted) setItems(d); }).catch(()=>alert('Cannot fetch items - start backend'));
    apiGet('customers/').then(d=>{ if(mounted) setCustomers(d); }).catch(()=>{});
    apiGet('sales/').then(d=>{ if(mounted) setRecentSales(d.slice(0,10)); }).catch(()=>{});
    return ()=>{ mounted=false; };
  },[]);

  function addToCart(item){
    const existing = cart.find(c=>c.item===item.id);
    if(existing){ setCart(cart.map(c=>c.item===item.id?{...c,quantity:c.quantity+1}:c)); }
    else setCart([...cart, {item:item.id, price:item.price, quantity:1, name: item.name}]);
  }
  function changeQty(i,q){ setCart(cart.map((c,idx)=>idx===i?{...c,quantity:q}:c)); }
  async function checkout(){
    if(cart.length===0) return alert('Cart empty');
    const total = cart.reduce((s,c)=>s + c.quantity*c.price,0);
    const payload = {total, payment_type:payment, customer: customerId || null, sale_items: cart.map(c=>({item:c.item,quantity:c.quantity,price:c.price}))};
    try{ 
      await apiPost('sales/', payload); 
      alert('Sale recorded'); 
      setCart([]); 
      const data = await apiGet('items/'); setItems(data); 
      const s = await apiGet('sales/'); setRecentSales(s.slice(0,10)); 
      if(payment==='CREDIT'){ await apiGet('credits/').catch(()=>{}); }
    }catch(e){ alert('Failed to record sale: '+e.message); }
  }

  return (<div>
    <h2>Sales</h2>
    <div className="row">
      <div className="col-md-7">
        <div className="card p-3 mb-3">
          <h5>Items</h5>
          <div className="list-group list-group-flush">
            {items.map(it=>(<div key={it.id} className="list-group-item d-flex justify-content-between align-items-center"><div><strong>{it.name}</strong><div className="small text-muted">KES {it.price} — Qty {it.quantity}</div></div><div><button className="btn btn-sm btn-outline-primary" onClick={()=>addToCart(it)}>Add</button></div></div>))}
          </div>
        </div>
      </div>
      <div className="col-md-5">
        <div className="card p-3 mb-3">
          <h5>Cart</h5>
          {cart.length===0 && <div className="text-muted">No items in cart</div>}
          {cart.map((c,i)=>(<div key={i} className="d-flex justify-content-between align-items-center mb-2"><div>{c.name}</div><div><input className="form-control form-control-sm d-inline-block" style={{width:80}} type="number" value={c.quantity} onChange={e=>changeQty(i,parseInt(e.target.value)||1)} /></div></div>))}
          <hr/>
          <div className="mb-2"><label className="form-label">Payment</label><select className="form-select" value={payment} onChange={e=>setPayment(e.target.value)}><option value="CASH">Cash</option><option value="CREDIT">Credit</option></select></div>
          <div className="mb-2"><label className="form-label">Customer (for credit)</label><select className="form-select" value={customerId} onChange={e=>setCustomerId(e.target.value)}><option value="">-- none --</option>{customers.map(c=>(<option key={c.id} value={c.id}>{c.name}</option>))}</select></div>
          <button className="btn btn-success w-100" onClick={checkout}>Checkout</button>
        </div>
      </div>
    </div>

    <hr/>
    <h5>Recent Sales</h5>
    <div className='list-group'>
      {recentSales.map(s=>(<div key={s.id} className='list-group-item'><div><strong>Sale #{s.id}</strong> — KES {s.total} — {new Date(s.date).toLocaleString()}</div>{s.payment_type==='CREDIT' && <div className='text-warning'>On credit</div>}</div>))}
    </div>
  </div>);
}
