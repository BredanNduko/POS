import { useState } from 'react';
import { signIn } from '../api';

export default function SignIn({ onSignedIn }) {
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await signIn(form.username, form.password);
      onSignedIn();
    } catch (problem) {
      setError(problem.message);
      setBusy(false);
    }
  }

  return (
    <main className="signin">
      <form className="panel" onSubmit={submit}>
        <h1>My POS</h1>
        <label>Username<input value={form.username} onChange={set('username')} autoComplete="username" autoCapitalize="none" required /></label>
        <label>Password<input type="password" value={form.password} onChange={set('password')} autoComplete="current-password" required /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  );
}
