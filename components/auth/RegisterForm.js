'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Eye, EyeOff, Loader2, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';

export default function RegisterForm({ nextPath = '/account' }) {
  const router = useRouter();
  const { refresh } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, password, confirmPassword }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Unable to create the account.');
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
        <label htmlFor="register-name">Full name</label>
        <div className="auth-input-wrap">
          <UserRound size={16} aria-hidden="true" />
          <input
            id="register-name"
            name="fullName"
            type="text"
            autoComplete="name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            placeholder="Your name"
            maxLength={100}
            required
          />
        </div>
      </div>

      <div className="auth-field">
        <label htmlFor="register-email">Email address</label>
        <div className="auth-input-wrap">
          <Mail size={16} aria-hidden="true" />
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            maxLength={254}
            required
          />
        </div>
      </div>

      <div className="auth-field">
        <label htmlFor="register-password">Password</label>
        <div className="auth-input-wrap">
          <LockKeyhole size={16} aria-hidden="true" />
          <input
            id="register-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 8 characters"
            minLength={8}
            maxLength={72}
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

      <div className="auth-field">
        <label htmlFor="register-confirm">Confirm password</label>
        <div className="auth-input-wrap">
          <LockKeyhole size={16} aria-hidden="true" />
          <input
            id="register-confirm"
            name="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Repeat your password"
            minLength={8}
            maxLength={72}
            required
          />
        </div>
      </div>

      {error ? <p className="auth-error" role="alert">{error}</p> : null}

      <button className="sr-btn sr-btn-primary auth-submit" type="submit" disabled={loading}>
        {loading ? <Loader2 size={16} className="auth-spin" /> : null}
        {loading ? 'Creating account...' : 'Create account'}
        {loading ? null : <ArrowRight size={16} />}
      </button>

      <p className="auth-switch">
        Already registered? <Link href={`/login?next=${encodeURIComponent(nextPath)}`}>Sign in</Link>
      </p>
    </form>
  );
}
