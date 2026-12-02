import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Button, Field, Input } from '../components/ui';
import { AuthShell } from './Login';

/** Landing page for the Supabase password-recovery email link. */
export default function ResetPassword() {
  const { updatePassword } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);

  async function submit(e) {
    e.preventDefault();
    if (password.length < 10) return setError('Use at least 10 characters.');
    const { error } = await updatePassword(password);
    if (error) return setError(error.message);
    navigate('/');
  }

  return (
    <AuthShell>
      <form onSubmit={submit} className="space-y-4">
        <Field label="New password">
          <Input type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error && <p className="text-sm text-red-700">{error}</p>}
        <Button type="submit" className="w-full">
          Set password
        </Button>
      </form>
    </AuthShell>
  );
}
