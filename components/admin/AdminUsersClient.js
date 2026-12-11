'use client';

import { useState } from 'react';
import Link from 'next/link';
import { HeartPulse, Search, ShieldCheck } from 'lucide-react';
import RoleBadge from '@/components/auth/RoleBadge';

const ROLES = ['passenger', 'operator', 'admin'];

function formatDate(value) {
  if (!value) return '—';
  return String(value).slice(0, 10);
}

export default function AdminUsersClient({ initialUsers, initialTotal, actorId }) {
  const [users, setUsers] = useState(initialUsers || []);
  const [total, setTotal] = useState(initialTotal || 0);
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const search = async (event) => {
    event.preventDefault();
    setError('');
    const response = await fetch(`/api/admin/users?q=${encodeURIComponent(query)}`, { cache: 'no-store' });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || 'Unable to load users.');
      return;
    }
    setUsers(data.users || []);
    setTotal(data.total || 0);
  };

  const changeRole = async (userId, role) => {
    setError('');
    setBusyId(userId);
    try {
      const response = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Unable to update the role.');
        return;
      }
      setUsers((current) => current.map((user) => (user.userId === userId ? data.user : user)));
    } catch {
      setError('Network error while updating the role.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="admin-page">
      <header className="site-page-head">
        <span className="sr-label">Administration · role control</span>
        <h1>User directory</h1>
        <p>Assign one role per account. Every change is written to the audit log.</p>
      </header>

      <div className="admin-toolbar">
        <form onSubmit={search} className="admin-search">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name or email"
            aria-label="Search users"
          />
          <button type="submit" className="rail-btn-secondary text-xs">Search</button>
        </form>
        <Link className="sr-textbtn" href="/admin/audit">
          <ShieldCheck size={14} aria-hidden="true" /> Audit log
        </Link>
        <Link className="sr-textbtn" href="/admin/railcare">
          <HeartPulse size={14} aria-hidden="true" /> RailCare admin
        </Link>
      </div>

      {error ? <p className="auth-error" role="alert">{error}</p> : null}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Passenger</th>
              <th>Role</th>
              <th>Joined</th>
              <th>Assign role</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.userId}>
                <td data-label="Passenger">
                  <strong>{user.fullName}</strong>
                  <span>{user.email}</span>
                </td>
                <td data-label="Role"><RoleBadge role={user.role} /></td>
                <td data-label="Joined" className="admin-mono">{formatDate(user.createdAt)}</td>
                <td data-label="Assign role">
                  <select
                    className="admin-role-select"
                    value={user.role}
                    disabled={busyId === user.userId}
                    onChange={(event) => changeRole(user.userId, event.target.value)}
                    aria-label={`Role for ${user.fullName}`}
                  >
                    {ROLES.map((role) => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                  {user.userId === actorId ? <span className="admin-self">you</span> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="admin-total">Showing {users.length} of {total} accounts.</p>
    </div>
  );
}
