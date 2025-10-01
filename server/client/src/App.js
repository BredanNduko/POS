import React, {useState} from 'react';
import Inventory from './pages/Inventory';
import Sales from './pages/Sales';
import Customers from './pages/Customers';
import Credits from './pages/Credits';
import Reports from './pages/Reports';

function App(){
  const [route, setRoute] = useState('dashboard');
  function NavLink({id, icon, label}){
    return (<button className={'btn w-100 text-start mb-2 nav-link ' + (route===id? 'active':'' )} onClick={()=>setRoute(id)}><i className={'bi bi-'+icon +' me-2'}></i>{label}</button>);
  }
  return (<div className="app-shell">
    <aside className="sidebar">
      <h4 className="mb-4">My POS</h4>
      <NavLink id="dashboard" icon="speedometer2" label="Dashboard" />
      <NavLink id="sales" icon="cart" label="Sales" />
      <NavLink id="inventory" icon="boxes" label="Inventory" />
      <NavLink id="customers" icon="people" label="Customers" />
      <NavLink id="credits" icon="wallet2" label="Credits" />
      <NavLink id="reports" icon="bar-chart" label="Reports" />
      <div className="mt-4 small">Logged in as: <strong>admin</strong></div>
    </aside>
    <main className="main">
      <div className="container-fluid">
        {route==='dashboard' && <div><h2>Dashboard</h2><div className="row g-3 mt-3">
          <div className="col-md-3"><div className="p-3 card-stat" style={{background:'#0d6efd'}}>
            <div className="h6">Stock Items</div><div className="fs-4">—</div>
          </div></div>
          <div className="col-md-3"><div className="p-3 card-stat" style={{background:'#6610f2'}}>
            <div className="h6">Sales Today</div><div className="fs-4">—</div>
          </div></div>
          <div className="col-md-3"><div className="p-3 card-stat" style={{background:'#198754'}}>
            <div className="h6">Credit Outstanding</div><div className="fs-4">—</div>
          </div></div>
          <div className="col-md-3"><div className="p-3 card-stat" style={{background:'#fd7e14'}}>
            <div className="h6">Customers</div><div className="fs-4">—</div>
          </div></div>
        </div></div>}
        {route==='inventory' && <Inventory/>}
        {route==='sales' && <Sales/>}
        {route==='customers' && <Customers/>}
        {route==='credits' && <Credits/>}
        {route==='reports' && <Reports/>}
      </div>
    </main>
  </div>);
}

export default App;
