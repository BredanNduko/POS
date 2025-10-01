const API_ROOT = process.env.REACT_APP_API || 'http://127.0.0.1:8000/api/';
function join(path){ return API_ROOT + (path.startsWith('/')? path.slice(1): path); }
export async function apiGet(path){ const r = await fetch(join(path)); if(!r.ok) throw new Error('Network response not ok'); return r.json(); }
export async function apiPost(path, data){ const r = await fetch(join(path), {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)}); if(r.status===204) return {}; if(!r.ok){ const txt = await r.text(); throw new Error(txt || 'Network response not ok'); } return r.json(); }
export async function apiPut(path, data){ const r = await fetch(join(path), {method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)}); if(!r.ok) throw new Error('Network response not ok'); return r.json(); }
export async function apiDelete(path){ const r = await fetch(join(path), {method:'DELETE'}); return r.status; }
