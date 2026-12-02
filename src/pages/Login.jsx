import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Button, Field, Input } from '../components/ui';

export default function Login() {
  const { signIn, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const { error } = await signIn(email, password);
    if (error) setMsg({ error: true, text: error.message });
    setBusy(false);
  }

  async function forgot() {
    if (!email) return setMsg({ error: true, text: 'Enter your email address first.' });
    const { error } = await resetPassword(email);
    setMsg(error ? { error: true, text: error.message } : { text: 'Check your inbox for a password reset link.' });
  }

  return (
    <AuthShell>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email">
          <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password">
          <Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {msg && <p className={`text-sm ${msg.error ? 'text-red-700' : 'text-teal-700'}`}>{msg.text}</p>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </Button>
        <button type="button" onClick={forgot} className="block w-full text-center text-sm text-stone-500 hover:text-navy">
          Forgot password?
        </button>
      </form>
    </AuthShell>
  );
}

export function AuthShell({ children }) {
  return (
    <div className="grid min-h-screen place-items-center bg-navy p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-soft">
        <div className="mb-6 text-center">
          <img src="/logo.jpg" alt="" className="mx-auto h-16 w-16 rounded-full object-cover" />
          <h1 className="display mt-3 text-2xl font-semibold text-navy">Practice admin</h1>
          <p className="text-sm text-stone-500">Mpho Lefophane Occupational Therapy</p>
        </div>
        {children}
      </div>
    </div>
  );
}
