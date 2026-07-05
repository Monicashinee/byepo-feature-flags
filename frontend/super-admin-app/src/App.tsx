import { useEffect, useState, type FormEvent } from 'react';
import { api } from './api';
import type { Organization } from './types';

function LoginForm({ onLogin }: { onLogin: (token: string) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { token } = await api.login(email, password);
      onLogin(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <h2 className="text-base font-semibold mb-4">Super Admin login</h2>
      {error && <div className="banner-error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <label className="label-text" htmlFor="email">Email</label>
        <input id="email" type="email" className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} required />

        <label className="label-text" htmlFor="password">Password</label>
        <input id="password" type="password" className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} required />

        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </div>
  );
}

function OrganizationsPanel({ token }: { token: string }) {
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadOrgs() {
    setLoading(true);
    try {
      const data = await api.listOrgs(token);
      setOrgs(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load organizations');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrgs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.createOrg(name, token);
      setSuccess(`Organization "${name}" created.`);
      setName('');
      loadOrgs();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create organization');
    }
  }

  return (
    <>
      <div className="card">
        <h2 className="text-base font-semibold mb-4">Create an organization</h2>
        {error && <div className="banner-error">{error}</div>}
        {success && <div className="banner-success">{success}</div>}
        <form onSubmit={handleCreate}>
          <label className="label-text" htmlFor="orgName">Organization name</label>
          <input id="orgName" type="text" className="input-field" value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Acme Corp" />
          <button type="submit" className="btn-primary">Create organization</button>
        </form>
      </div>

      <div className="card">
        <h2 className="text-base font-semibold mb-4">All organizations</h2>
        {loading ? (
          <p className="text-sm text-stone-500 text-center py-4">Loading…</p>
        ) : orgs.length === 0 ? (
          <p className="text-sm text-stone-500 text-center py-4">No organizations yet. Create the first one above.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="text-left text-xs uppercase tracking-wide text-stone-500 font-semibold border-b border-stone-200 pb-2">Name</th>
                <th className="text-left text-xs uppercase tracking-wide text-stone-500 font-semibold border-b border-stone-200 pb-2">Created</th>
              </tr>
            </thead>
            <tbody>
              {orgs.map((org) => (
                <tr key={org._id}>
                  <td className="py-2 border-b border-stone-100">{org.name}</td>
                  <td className="py-2 border-b border-stone-100">{new Date(org.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

export default function App() {
  const [token, setToken] = useState<string>(() => localStorage.getItem('superadmin_token') || '');

  function handleLogin(t: string) {
    localStorage.setItem('superadmin_token', t);
    setToken(t);
  }

  function handleLogout() {
    localStorage.removeItem('superadmin_token');
    setToken('');
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 pb-16 min-h-screen bg-stone-50">
      <div className="flex items-center justify-between pb-6 mb-8 border-b-[3px] border-brand">
        <h1 className="text-lg font-semibold tracking-tight">Byepo — Super Admin</h1>
        {token ? (
          <button className="text-sm text-stone-500 underline" onClick={handleLogout}>Log out</button>
        ) : (
          <span className="text-xs uppercase tracking-wide text-stone-500 bg-white border border-stone-200 rounded-full px-3 py-1">
            Feature Flag Platform
          </span>
        )}
      </div>

      {token ? <OrganizationsPanel token={token} /> : <LoginForm onLogin={handleLogin} />}
    </div>
  );
}
