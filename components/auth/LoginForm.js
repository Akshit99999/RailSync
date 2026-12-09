'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Eye, EyeOff, Loader2, Mail, LockKeyhole } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';

export default function LoginForm({ nextPath = '/account' }) {
  const router = useRouter();
  const { refresh } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Unable to sign in.');
        return;
      }
      await refresh();
      router.push(nextPath);
      router.refresh();
    } catch {
      setError('Network error. Check the connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <div className="auth-field">
        <label htmlFor="login-email">Email address</label>
        <div className="auth-input-wrap">
          <Mail size={16} aria-hidden="true" />
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            required
          />
        </div>
      </div>

      <div className="auth-field">
        <label htmlFor="login-password">Password</label>
        <div className="auth-input-wrap">
          <LockKeyhole size={16} aria-hidden="true" />
          <input
            id="login-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            required
          />
          <button
            type="button"
            className="auth-peek"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      {error ? <p className="auth-error" role="alert">{error}</p> : null}

      <button className="sr-btn sr-btn-primary auth-submit" type="submit" disabled={loading}>
        {loading ? <Loader2 size={16} className="auth-spin" /> : null}
        {loading ? 'Signing in...' : 'Sign in'}
        {loading ? null : <ArrowRight size={16} />}
      </button>

      <p className="auth-switch">
        New to RailSync? <Link href={`/register?next=${encodeURIComponent(nextPath)}`}>Create an account</Link>
      </p>
    </form>
  );
}
