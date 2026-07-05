import { useEffect, useState, type FormEvent } from 'react';
import { api } from './api';
import type { Organization, FeatureFlag } from './types';

type Mode = 'login' | 'signup';

function AuthPanel({ onLogin }: { onLogin: (token: string) => void }) {
  const [mode, setMode] = useState<Mode>('login');
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [organizationId, setOrganizationId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (mode === 'signup') {
      api.listPublicOrgs().then(setOrgs).catch((err) => setError(err.message));
    }
  }, [mode]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      if (mode === 'signup') {
        if (!organizationId) throw new Error('Please select your organization');
        await api.signup(email, password, organizationId);
        setSuccess('Account created — you can log in now.');
        setMode('login');
      } else {
        const { token } = await api.login(email, password);
        onLogin(token);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <h2 className="text-base font-semibold mb-4">
        Organization Admin — {mode === 'login' ? 'Log in' : 'Sign up'}
      </h2>
      {error && <div className="banner-error">{error}</div>}
      {success && <div className="banner-success">{success}</div>}
      <form onSubmit={handleSubmit}>
        <label className="label-text" htmlFor="email">Email</label>
        <input id="email" type="email" className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} required />

        <label className="label-text" htmlFor="password">Password</label>
        <input id="password" type="password" className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />

        {mode === 'signup' && (
          <>
            <label className="label-text" htmlFor="org">Organization</label>
            {orgs.length === 0 ? (
              <p className="text-sm text-stone-500 mb-4">
                No organizations exist yet — ask a Super Admin to create yours first.
              </p>
            ) : (
              <select
                id="org"
                className="input-field"
                value={organizationId}
                onChange={(e) => setOrganizationId(e.target.value)}
                required
              >
                <option value="">Select an organization…</option>
                {orgs.map((o) => (
                  <option key={o._id} value={o._id}>{o.name}</option>
                ))}
              </select>
            )}
          </>
        )}

        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Sign up'}
        </button>
      </form>

      <p className="text-sm mt-4">
        {mode === 'login' ? (
          <>
            Don't have an account?{' '}
            <button className="text-stone-500 underline" onClick={() => { setMode('signup'); setError(''); }}>
              Sign up
            </button>
          </>
        ) : (
          <>
            Already have an account?{' '}
            <button className="text-stone-500 underline" onClick={() => { setMode('login'); setError(''); }}>
              Log in
            </button>
          </>
        )}
      </p>
    </div>
  );
}

function FlagForm({ token, onCreated }: { token: string; onCreated: () => void }) {
  const [key, setKey] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.createFlag(key, enabled, token);
      setKey('');
      setEnabled(false);
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create flag');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <h2 className="text-base font-semibold mb-4">Create a feature flag</h2>
      {error && <div className="banner-error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <label className="label-text" htmlFor="key">Feature key</label>
        <input id="key" type="text" className="input-field" value={key} onChange={(e) => setKey(e.target.value)} required placeholder="e.g. dark_mode" />

        <label className="flex items-center gap-2 text-sm mb-4">
          <input type="checkbox" className="w-auto" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
          Enable immediately
        </label>

        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Creating…' : 'Create flag'}
        </button>
      </form>
    </div>
  );
}

function FlagsTable({ token, flags, onChanged }: { token: string; flags: FeatureFlag[]; onChanged: () => void }) {
  const [error, setError] = useState('');

  async function toggle(flag: FeatureFlag) {
    setError('');
    try {
      await api.updateFlag(flag._id, { enabled: !flag.enabled }, token);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update flag');
    }
  }

  async function remove(flag: FeatureFlag) {
    setError('');
    try {
      await api.deleteFlag(flag._id, token);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete flag');
    }
  }

  return (
    <div className="card">
      <h2 className="text-base font-semibold mb-4">Your feature flags</h2>
      {error && <div className="banner-error">{error}</div>}
      {flags.length === 0 ? (
        <p className="text-sm text-stone-500 text-center py-4">No flags yet. Create one above.</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="text-left text-xs uppercase tracking-wide text-stone-500 font-semibold border-b border-stone-200 pb-2">Key</th>
              <th className="text-left text-xs uppercase tracking-wide text-stone-500 font-semibold border-b border-stone-200 pb-2">Status</th>
              <th className="border-b border-stone-200 pb-2"></th>
            </tr>
          </thead>
          <tbody>
            {flags.map((flag) => (
              <tr key={flag._id}>
                <td className="py-2 border-b border-stone-100">{flag.key}</td>
                <td className="py-2 border-b border-stone-100">
                  <span className={`inline-flex text-xs font-semibold px-2 py-1 rounded-full ${flag.enabled ? 'bg-green-50 text-green-700' : 'bg-stone-100 text-stone-500'}`}>
                    {flag.enabled ? 'Enabled' : 'Disabled'}
                  </span>
                </td>
                <td className="py-2 border-b border-stone-100">
                  <div className="flex gap-2">
                    <button className="btn-secondary" onClick={() => toggle(flag)}>
                      {flag.enabled ? 'Disable' : 'Enable'}
                    </button>
                    <button className="btn-danger" onClick={() => remove(flag)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default function App() {
  const [token, setToken] = useState<string>(() => localStorage.getItem('orgadmin_token') || '');
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadFlags(t: string) {
    setLoading(true);
    setError('');
    try {
      const data = await api.listFlags(t);
      setFlags(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load flags');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) loadFlags(token);
    else setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  function handleLogin(t: string) {
    localStorage.setItem('orgadmin_token', t);
    setToken(t);
  }

  function handleLogout() {
    localStorage.removeItem('orgadmin_token');
    setToken('');
    setFlags([]);
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 pb-16 min-h-screen bg-stone-50">
      <div className="flex items-center justify-between pb-6 mb-8 border-b-[3px] border-brand">
        <h1 className="text-lg font-semibold tracking-tight">Byepo — Org Admin</h1>
        {token ? (
          <button className="text-sm text-stone-500 underline" onClick={handleLogout}>Log out</button>
        ) : (
          <span className="text-xs uppercase tracking-wide text-stone-500 bg-white border border-stone-200 rounded-full px-3 py-1">
            Feature Flag Platform
          </span>
        )}
      </div>

      {!token ? (
        <AuthPanel onLogin={handleLogin} />
      ) : (
        <>
          <FlagForm token={token} onCreated={() => loadFlags(token)} />
          {loading ? (
            <p className="text-sm text-stone-500 text-center py-4">Loading…</p>
          ) : (
            <>
              {error && <div className="banner-error">{error}</div>}
              <FlagsTable token={token} flags={flags} onChanged={() => loadFlags(token)} />
            </>
          )}
        </>
      )}
    </div>
  );
}
