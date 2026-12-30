import { useEffect, useState } from 'react';
import { getToken, signOut, whenSignedOut } from './api';
import { resetDemo } from './demo/server';
import Credits from './pages/Credits';
import Customers from './pages/Customers';
import Inventory from './pages/Inventory';
import Reports from './pages/Reports';
import Sales from './pages/Sales';
import SignIn from './pages/SignIn';

const PAGES = [
  ['sell', 'Sell', Sales],
  ['stock', 'Stock', Inventory],
  ['customers', 'Customers', Customers],
  ['credit', 'Credit', Credits],
  ['reports', 'Reports', Reports],
];
const fromHash = () => {
  const id = window.location.hash.replace('#', '');
  return PAGES.some(([page]) => page === id) ? id : 'sell';
};

export default function App() {
  const [signedIn, setSignedIn] = useState(__DEMO__ || Boolean(getToken()));
  const [page, setPage] = useState(fromHash);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    whenSignedOut(() => setSignedIn(false));
    const change = () => { setPage(fromHash()); window.scrollTo({ top: 0, behavior: 'instant' }); };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);

  if (!signedIn) return <SignIn onSignedIn={() => setSignedIn(true)} />;
  const Page = PAGES.find(([id]) => id === page)[2];

  return (
    <div className="shell">
      <header className="bar">
        <strong className="brand">My POS</strong>
        <nav aria-label="Main">
          {PAGES.map(([id, label]) => (
            <a key={id} href={`#${id}`} aria-current={page === id ? 'page' : undefined}>{label}</a>
          ))}
        </nav>
        {!__DEMO__ && <button className="plain" onClick={signOut}>Sign out</button>}
      </header>
      {__DEMO__ && (
        <p className="demo">
          Demo shop. Everything you do stays in this browser.
          <button className="plain" onClick={() => { resetDemo(); setVersion(version + 1); }}>Start over</button>
        </p>
      )}
      <main key={version}><Page /></main>
    </div>
  );
}
